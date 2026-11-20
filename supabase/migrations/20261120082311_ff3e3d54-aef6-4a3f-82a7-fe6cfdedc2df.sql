create or replace function public.reset_verification_on_change()
returns trigger
language plpgsql
set search_path to ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_table_name = 'vehicles' then
      if new.plate_number is distinct from old.plate_number or new.vehicle_type is distinct from old.vehicle_type then
        new.verification_status := 'pending';
      end if;
    elsif tg_table_name = 'profiles' then
      if new.driver_license_number is distinct from old.driver_license_number then
        new.verification_status := 'pending';
      end if;
    end if;
  end if;
  return new;
end;
$$;