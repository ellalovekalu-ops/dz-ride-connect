ALTER TABLE public.bookings ADD COLUMN pickup_lat double precision CHECK (pickup_lat BETWEEN -90 AND 90), ADD COLUMN pickup_lng double precision CHECK (pickup_lng BETWEEN -180 AND 180), ADD COLUMN destination_lat double precision CHECK (destination_lat BETWEEN -90 AND 90), ADD COLUMN destination_lng double precision CHECK (destination_lng BETWEEN -180 AND 180);
CREATE TABLE public.driver_locations (
 driver_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 latitude double precision NOT NULL CHECK(latitude BETWEEN -90 AND 90),
 longitude double precision NOT NULL CHECK(longitude BETWEEN -180 AND 180),
 accuracy_m double precision NOT NULL CHECK(accuracy_m >= 0),
 is_online boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.driver_locations TO authenticated;
GRANT ALL ON public.driver_locations TO service_role;
ALTER TABLE public.driver_locations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Drivers read own GPS" ON public.driver_locations FOR SELECT TO authenticated USING (driver_id = (SELECT auth.uid()));
CREATE POLICY "Assigned riders read fresh online GPS" ON public.driver_locations FOR SELECT TO authenticated USING (is_online AND updated_at > now() - interval '45 seconds' AND EXISTS (SELECT 1 FROM public.bookings b WHERE b.driver_id = driver_locations.driver_id AND b.customer_id = (SELECT auth.uid()) AND b.status IN ('accepted','ongoing')));
CREATE POLICY "Eligible drivers create GPS" ON public.driver_locations FOR INSERT TO authenticated WITH CHECK(driver_id = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.verification_status = 'verified') AND EXISTS (SELECT 1 FROM public.driver_assignments a JOIN public.vehicles v ON v.id=a.vehicle_id WHERE a.driver_id=(SELECT auth.uid()) AND v.is_active AND v.verification_status='verified'));
CREATE POLICY "Drivers update own GPS" ON public.driver_locations FOR UPDATE TO authenticated USING(driver_id = (SELECT auth.uid())) WITH CHECK(driver_id = (SELECT auth.uid()) AND (NOT is_online OR (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.verification_status='verified') AND EXISTS (SELECT 1 FROM public.driver_assignments a JOIN public.vehicles v ON v.id=a.vehicle_id WHERE a.driver_id=(SELECT auth.uid()) AND v.is_active AND v.verification_status='verified'))));
CREATE POLICY "Drivers remove own GPS" ON public.driver_locations FOR DELETE TO authenticated USING(driver_id = (SELECT auth.uid()));
CREATE FUNCTION public.stamp_driver_location() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN IF TG_OP = 'INSERT' THEN NEW.created_at := now(); ELSE NEW.created_at := OLD.created_at; END IF; NEW.updated_at := now(); RETURN NEW; END; $$;
CREATE TRIGGER stamp_driver_location BEFORE INSERT OR UPDATE ON public.driver_locations FOR EACH ROW EXECUTE FUNCTION public.stamp_driver_location();
CREATE INDEX bookings_active_driver_gps ON public.bookings(driver_id, customer_id) WHERE status IN ('accepted','ongoing');