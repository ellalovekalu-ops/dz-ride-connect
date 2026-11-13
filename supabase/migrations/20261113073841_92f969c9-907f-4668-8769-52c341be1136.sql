create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

alter function public.normalize_phone(text) set schema private;
alter function public.has_profile_role(uuid, text) set schema private;
alter function public.is_assigned_driver(uuid, uuid) set schema private;
alter function public.is_booking_customer_of_vehicle(uuid, uuid) set schema private;
alter function public.driver_has_vehicle_type(uuid, text) set schema private;
alter function public.can_view_profile(uuid, uuid) set schema private;

create or replace function public.accept_booking(_booking_id uuid)
returns public.bookings language plpgsql security definer set search_path to '' as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings;
  v_vehicle uuid;
begin
  if v_uid is null then raise exception 'Please sign in first'; end if;
  if not private.has_profile_role(v_uid, 'driver') then raise exception 'Only drivers can accept rides'; end if;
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

create or replace function public.find_driver_by_phone(_phone text)
returns table (id uuid, full_name text) language sql stable security definer set search_path to '' as $$
  select p.id, p.full_name
  from public.profiles p
  where private.has_profile_role(auth.uid(), 'owner')
    and p.role = 'driver'
    and length(private.normalize_phone(_phone)) >= 10
    and private.normalize_phone(p.phone) = private.normalize_phone(_phone)
  limit 1
$$;