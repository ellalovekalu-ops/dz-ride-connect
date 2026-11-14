-- A. Driver verification on profiles
alter table public.profiles
  add column driver_license_number text,
  add column verification_status text not null default 'pending';
alter table public.profiles
  add constraint profiles_verification_status_check check (verification_status in ('pending', 'verified', 'rejected'));

-- B. Vehicle colour, year, verification
alter table public.vehicles
  add column color text,
  add column year integer,
  add column verification_status text not null default 'pending';
alter table public.vehicles
  add constraint vehicles_verification_status_check check (verification_status in ('pending', 'verified', 'rejected')),
  add constraint vehicles_year_check check (year is null or year between 1970 and 2100);

-- Users may edit only safe columns; verification is set by the business only
revoke update on public.profiles from authenticated;
grant update (full_name, phone, driver_license_number) on public.profiles to authenticated;

revoke update on public.vehicles from authenticated;
grant update (vehicle_type, make, model, plate_number, description, image_url, is_active, color, year) on public.vehicles to authenticated;

-- Changing identity details sends the record back for re-verification
create or replace function public.reset_verification_on_change()
returns trigger language plpgsql set search_path to '' as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_table_name = 'vehicles' and (new.plate_number is distinct from old.plate_number or new.vehicle_type is distinct from old.vehicle_type) then
      new.verification_status := 'pending';
    elsif tg_table_name = 'profiles' and new.driver_license_number is distinct from old.driver_license_number then
      new.verification_status := 'pending';
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function public.reset_verification_on_change() from public, anon, authenticated;

create trigger vehicles_reset_verification before update on public.vehicles
  for each row execute function public.reset_verification_on_change();
create trigger profiles_reset_verification before update on public.profiles
  for each row execute function public.reset_verification_on_change();

-- Block rides until both driver and vehicle are verified
create or replace function private.driver_has_vehicle_type(_user_id uuid, _type text)
returns boolean language sql stable security definer set search_path to '' as $$
  select exists (
    select 1 from public.driver_assignments a
    join public.vehicles v on v.id = a.vehicle_id
    join public.profiles p on p.id = a.driver_id
    where a.driver_id = _user_id and v.vehicle_type = _type and v.is_active
      and v.verification_status = 'verified' and p.verification_status = 'verified'
  )
$$;

create or replace function public.accept_booking(_booking_id uuid)
returns public.bookings language plpgsql security definer set search_path to '' as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings;
  v_vehicle uuid;
begin
  if v_uid is null then raise exception 'Please sign in first'; end if;
  if not private.has_profile_role(v_uid, 'driver') then raise exception 'Only drivers can accept rides'; end if;
  if not exists (select 1 from public.profiles where id = v_uid and verification_status = 'verified') then
    raise exception 'Your driver account must be verified before you can accept rides';
  end if;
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
  where a.driver_id = v_uid and v.vehicle_type = v_booking.vehicle_type
    and v.is_active and v.verification_status = 'verified'
  order by v.created_at
  limit 1;
  if v_vehicle is null then raise exception 'You have no active, verified vehicle for this ride type'; end if;
  update public.bookings
    set driver_id = v_uid, vehicle_id = v_vehicle, status = 'accepted'
    where id = _booking_id
    returning * into v_booking;
  return v_booking;
end;
$$;

-- C. Vehicle photos (private bucket "vehicle-photos"): owners write to their own folder, signed-in users can view
create policy "Signed-in users can view vehicle photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'vehicle-photos');

create policy "Owners can upload their vehicle photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'vehicle-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Owners can update their vehicle photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'vehicle-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'vehicle-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Owners can delete their vehicle photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'vehicle-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);