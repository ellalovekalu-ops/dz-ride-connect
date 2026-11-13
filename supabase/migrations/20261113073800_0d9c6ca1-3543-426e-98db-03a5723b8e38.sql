-- 1. Sign-up: save name, phone and chosen account type (customer/driver/owner only, never admin)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_role text := coalesce(new.raw_user_meta_data ->> 'role', 'customer');
begin
  if v_role not in ('customer', 'driver', 'owner') then
    v_role := 'customer';
  end if;
  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), ''),
    v_role
  );
  return new;
end;
$$;

-- Helper functions (security definer to avoid recursive RLS checks)
create or replace function public.normalize_phone(_phone text)
returns text language sql immutable set search_path to '' as $$
  select case
    when d like '234%' then '0' || substr(d, 4)
    when length(d) = 10 and d not like '0%' then '0' || d
    else d end
  from (select regexp_replace(coalesce(_phone, ''), '\D', '', 'g') as d) s
$$;

create or replace function public.has_profile_role(_user_id uuid, _role text)
returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.profiles where id = _user_id and role = _role)
$$;

create or replace function public.is_assigned_driver(_vehicle_id uuid, _user_id uuid)
returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.driver_assignments where vehicle_id = _vehicle_id and driver_id = _user_id)
$$;

create or replace function public.is_booking_customer_of_vehicle(_vehicle_id uuid, _user_id uuid)
returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.bookings where vehicle_id = _vehicle_id and customer_id = _user_id)
$$;

create or replace function public.driver_has_vehicle_type(_user_id uuid, _type text)
returns boolean language sql stable security definer set search_path to '' as $$
  select exists (
    select 1 from public.driver_assignments a
    join public.vehicles v on v.id = a.vehicle_id
    where a.driver_id = _user_id and v.vehicle_type = _type and v.is_active
  )
$$;

create or replace function public.can_view_profile(_viewer uuid, _target uuid)
returns boolean language sql stable security definer set search_path to '' as $$
  select _viewer = _target
    or exists (
      select 1 from public.bookings b
      where (b.customer_id = _viewer and b.driver_id = _target)
         or (b.driver_id = _viewer and b.customer_id = _target)
    )
    or exists (
      select 1 from public.driver_assignments a
      join public.vehicles v on v.id = a.vehicle_id
      where (v.owner_id = _viewer and a.driver_id = _target)
         or (a.driver_id = _viewer and v.owner_id = _target)
    )
$$;

-- 2. Profiles: view related people, edit own name/phone only
create policy "Users can view related profiles" on public.profiles
  for select to authenticated
  using (public.can_view_profile((select auth.uid()), id));

create policy "Users can update their own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
grant all on public.profiles to service_role;

-- 3. Bookings: ride type, payment method, distance
alter table public.bookings
  add column vehicle_type text not null,
  add column payment_method text not null default 'cash',
  add column distance_km numeric;

alter table public.bookings
  add constraint bookings_vehicle_type_check check (vehicle_type in ('car', 'keke', 'motorcycle')),
  add constraint bookings_payment_method_check check (payment_method in ('cash', 'card', 'transfer')),
  add constraint bookings_distance_km_check check (distance_km is null or distance_km >= 0);

-- Customers may only create fresh, unassigned requests
drop policy "Customers can create their own bookings" on public.bookings;
create policy "Customers can create their own bookings" on public.bookings
  for insert to authenticated
  with check (
    customer_id = (select auth.uid())
    and status = 'pending'
    and driver_id is null
    and vehicle_id is null
    and public.has_profile_role((select auth.uid()), 'customer')
  );

-- 4. Drivers see waiting requests for the vehicle type they are assigned (active vehicle)
create policy "Drivers can view waiting requests for their vehicle type" on public.bookings
  for select to authenticated
  using (
    status = 'pending'
    and driver_id is null
    and public.driver_has_vehicle_type((select auth.uid()), vehicle_type)
  );

create or replace function public.accept_booking(_booking_id uuid)
returns public.bookings language plpgsql security definer set search_path to '' as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings;
  v_vehicle uuid;
begin
  if v_uid is null then raise exception 'Please sign in first'; end if;
  if not public.has_profile_role(v_uid, 'driver') then raise exception 'Only drivers can accept rides'; end if;
  if exists (select 1 from public.bookings where driver_id = v_uid and status in ('accepted', 'ongoing')) then
    raise exception 'Finish your current ride first';
  end if;
  select * into v_booking from public.bookings where id = _booking_id for update;
  if not found or v_booking.status <> 'pending' or v_booking.driver_id is not null then
    raise exception 'This ride is no longer available';
  end if;
  select v.id into v_vehicle
  from public.driver_assignments a
  join public.vehicles v on v.id = a.vehicle_id
  where a.driver_id = v_uid and v.vehicle_type = v_booking.vehicle_type and v.is_active
  order by v.created_at
  limit 1;
  if v_vehicle is null then raise exception 'You have no active vehicle for this ride type'; end if;
  update public.bookings
    set driver_id = v_uid, vehicle_id = v_vehicle, status = 'accepted'
    where id = _booking_id
    returning * into v_booking;
  return v_booking;
end;
$$;

create or replace function public.start_booking(_booking_id uuid)
returns public.bookings language plpgsql security definer set search_path to '' as $$
declare v_booking public.bookings;
begin
  update public.bookings set status = 'ongoing'
    where id = _booking_id and driver_id = auth.uid() and status = 'accepted'
    returning * into v_booking;
  if not found then raise exception 'This ride cannot be started'; end if;
  return v_booking;
end;
$$;

create or replace function public.complete_booking(_booking_id uuid)
returns public.bookings language plpgsql security definer set search_path to '' as $$
declare v_booking public.bookings;
begin
  update public.bookings set status = 'completed'
    where id = _booking_id and driver_id = auth.uid() and status = 'ongoing'
    returning * into v_booking;
  if not found then raise exception 'This ride cannot be completed'; end if;
  return v_booking;
end;
$$;

create or replace function public.cancel_booking(_booking_id uuid)
returns public.bookings language plpgsql security definer set search_path to '' as $$
declare v_booking public.bookings;
begin
  update public.bookings set status = 'cancelled'
    where id = _booking_id and customer_id = auth.uid() and status in ('pending', 'accepted')
    returning * into v_booking;
  if not found then raise exception 'This ride can no longer be cancelled'; end if;
  return v_booking;
end;
$$;

-- 6. Vehicles & driver assignments
create policy "Assigned drivers and their riders can view vehicles" on public.vehicles
  for select to authenticated
  using (
    public.is_assigned_driver(id, (select auth.uid()))
    or public.is_booking_customer_of_vehicle(id, (select auth.uid()))
  );

drop policy "Owners can register vehicles" on public.vehicles;
create policy "Owners can register vehicles" on public.vehicles
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and public.has_profile_role((select auth.uid()), 'owner'));

drop policy "Owners can assign drivers" on public.driver_assignments;
create policy "Owners can assign drivers" on public.driver_assignments
  for insert to authenticated
  with check (
    exists (select 1 from public.vehicles v where v.id = driver_assignments.vehicle_id and v.owner_id = (select auth.uid()))
    and public.has_profile_role(driver_id, 'driver')
  );

create policy "Owners can remove drivers" on public.driver_assignments
  for delete to authenticated
  using (exists (select 1 from public.vehicles v where v.id = driver_assignments.vehicle_id and v.owner_id = (select auth.uid())));

create or replace function public.find_driver_by_phone(_phone text)
returns table (id uuid, full_name text) language sql stable security definer set search_path to '' as $$
  select p.id, p.full_name
  from public.profiles p
  where public.has_profile_role(auth.uid(), 'owner')
    and p.role = 'driver'
    and length(public.normalize_phone(_phone)) >= 10
    and public.normalize_phone(p.phone) = public.normalize_phone(_phone)
  limit 1
$$;

-- 7. Remove signed-out visitor access; keep signed-in + service access
revoke all on public.vehicles, public.bookings, public.driver_assignments from anon;
grant select, insert, update, delete on public.vehicles, public.bookings, public.driver_assignments to authenticated;
grant all on public.vehicles, public.bookings, public.driver_assignments to service_role;

-- Function access: signed-in users only
revoke execute on function
  public.normalize_phone(text),
  public.has_profile_role(uuid, text),
  public.is_assigned_driver(uuid, uuid),
  public.is_booking_customer_of_vehicle(uuid, uuid),
  public.driver_has_vehicle_type(uuid, text),
  public.can_view_profile(uuid, uuid),
  public.accept_booking(uuid),
  public.start_booking(uuid),
  public.complete_booking(uuid),
  public.cancel_booking(uuid),
  public.find_driver_by_phone(text)
from public, anon;

grant execute on function
  public.normalize_phone(text),
  public.has_profile_role(uuid, text),
  public.is_assigned_driver(uuid, uuid),
  public.is_booking_customer_of_vehicle(uuid, uuid),
  public.driver_has_vehicle_type(uuid, text),
  public.can_view_profile(uuid, uuid),
  public.accept_booking(uuid),
  public.start_booking(uuid),
  public.complete_booking(uuid),
  public.cancel_booking(uuid),
  public.find_driver_by_phone(text)
to authenticated, service_role;