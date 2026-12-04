import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Loader2, Phone, XCircle } from "lucide-react";
import { SiteHeader } from "@/components/dz/SiteHeader";
import { TripMap } from "@/components/dz/TripMap";
import { useAuth } from "@/hooks/use-auth";
import { canViewDriverLocation, isFreshLocation } from "@/lib/geo/tracking";
import { VehiclePhoto } from "@/components/dz/VehiclePhoto";
import { ErrorNote, PageLoader } from "@/components/dz/RoleGate";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { VEHICLE_LABEL, formatNaira } from "@/lib/fare";
import { ACTIVE_STATUSES, STATUS_LABEL, fromDbVehicleType, type BookingStatus } from "@/lib/trips";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/ride/$rideId")({
  head: () => ({
    meta: [
      { title: "Your ride — DZ Transportations" },
      { name: "description", content: "Follow the status of your DZ Transportations ride." },
      { property: "og:title", content: "Your ride — DZ Transportations" },
      { property: "og:description", content: "Follow the status of your DZ Transportations ride." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RidePage,
});

function RidePage() {
  const { rideId } = Route.useParams();
  const qc = useQueryClient();
  const ride = useQuery({
    queryKey: ["bookings", "ride", rideId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("*, driver:profiles!bookings_driver_id_fkey(full_name, phone), vehicle:vehicles(make, model, plate_number, color, vehicle_type, image_url)")
        .eq("id", rideId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    refetchInterval: (q) => (q.state.data && ACTIVE_STATUSES.includes(q.state.data.status as BookingStatus) ? 5000 : false),
  });

  const cancel = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("cancel_booking", { _booking_id: rideId });
      if (error) throw error;
    },
    onSuccess: () => { toast("Ride cancelled"); void qc.invalidateQueries({ queryKey: ["bookings"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not cancel"),
  });

  return (
    <div className="min-h-screen bg-muted/50">
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10">
        {ride.isLoading ? (
          <PageLoader label="Loading your ride…" />
        ) : ride.error ? (
          <ErrorNote error={ride.error} onRetry={() => ride.refetch()} />
        ) : !ride.data ? (
          <div className="rounded-3xl border bg-card p-8 text-center shadow-soft">
            <p className="text-xl font-bold text-navy">Ride not found</p>
            <p className="mt-2 text-muted-foreground">It may belong to another account.</p>
            <Button asChild variant="hero" className="mt-4"><Link to="/customer">My rides</Link></Button>
          </div>
        ) : (
          <RideView ride={ride.data} onCancel={() => cancel.mutate()} cancelling={cancel.isPending} />
        )}
      </div>
    </div>
  );
}

type Ride = NonNullable<Awaited<ReturnType<typeof fetchRideShape>>>;
// Type helper only — never called.
async function fetchRideShape() {
  const { data } = await supabase
    .from("bookings")
    .select("*, driver:profiles!bookings_driver_id_fkey(full_name, phone), vehicle:vehicles(make, model, plate_number, color, vehicle_type, image_url)")
    .maybeSingle();
  return data;
}

function RideView({ ride, onCancel, cancelling }: { ride: Ride; onCancel: () => void; cancelling: boolean }) {
  const status = ride.status as BookingStatus;
  const type = fromDbVehicleType(ride.vehicle_type);
  const canCancel = status === "pending" || status === "accepted";
  const { user } = useAuth();
  const mayTrack = !!user && canViewDriverLocation(user.id, ride);
  const location = useQuery({
    queryKey: ["driver-gps", ride.id, ride.driver_id], enabled: mayTrack,
    refetchInterval: mayTrack ? 10000 : false,
    queryFn: async () => {
      if (!ride.driver_id) return null;
      const { data, error } = await supabase.from("driver_locations").select("latitude, longitude, is_online, updated_at, accuracy_m").eq("driver_id", ride.driver_id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const live = mayTrack && location.data && isFreshLocation(location.data) ? location.data : null;
  return (
    <div className="space-y-5 animate-rise">
      <TripMap trip={ride} driver={live ? { lat: live.latitude, lng: live.longitude } : null} className="h-64 shadow-soft sm:h-80" />
      {mayTrack && <p className="text-sm text-muted-foreground">{live ? `Driver GPS live · accuracy ${Math.round(live.accuracy_m)} m` : location.error ? "Driver location couldn't be loaded." : "Waiting for your driver's live GPS. No location is shown until a fresh signal arrives."}</p>}

      {status === "pending" && (
        <div className="flex items-center gap-4 rounded-3xl border bg-card p-5 shadow-soft">
          <div className="relative grid size-14 shrink-0 place-items-center">
            <span className="absolute inset-0 animate-pulse-ring rounded-full bg-orange/40" />
            <span className="relative grid size-12 place-items-center rounded-full bg-gradient-orange text-orange-foreground shadow-glow"><Loader2 className="size-6 animate-spin" /></span>
          </div>
          <div>
            <p className="font-bold text-navy">Finding a {VEHICLE_LABEL[type].toLowerCase()} driver…</p>
            <p className="text-sm text-muted-foreground">Verified drivers with a {VEHICLE_LABEL[type].toLowerCase()} can see your request. This page updates by itself.</p>
          </div>
        </div>
      )}
      {(status === "accepted" || status === "ongoing" || status === "completed") && (
        <div className={cn("flex items-center gap-3 rounded-3xl p-4", status === "completed" ? "bg-secondary text-navy" : "bg-success/10 text-success")}>
          <span className="grid size-10 place-items-center rounded-full bg-success text-success-foreground"><Check className="size-5" /></span>
          <div>
            <p className="font-bold">{STATUS_LABEL[status]}</p>
            <p className="text-sm opacity-80">{status === "accepted" ? "Your driver is heading to your pickup." : status === "ongoing" ? "Enjoy your ride." : "Thanks for riding with DZ."}</p>
          </div>
        </div>
      )}
      {status === "cancelled" && (
        <div className="flex items-center gap-3 rounded-3xl bg-destructive/10 p-4 text-destructive">
          <XCircle className="size-6" />
          <p className="font-bold">This ride was cancelled</p>
        </div>
      )}

      {ride.driver && (
        <section className="rounded-3xl border bg-card p-5 shadow-soft">
          <div className="flex items-center gap-4">
            <span className="grid size-14 place-items-center rounded-2xl bg-gradient-navy font-display text-lg font-bold text-navy-foreground">
              {(ride.driver.full_name || "D").split(" ").map((p) => p[0]).slice(0, 2).join("")}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-xl font-bold text-navy">{ride.driver.full_name || "Your driver"}</p>
              <p className="text-sm text-muted-foreground">{ride.driver.phone ?? ""}</p>
            </div>
            {ride.vehicle && <VehiclePhoto path={ride.vehicle.image_url} type={ride.vehicle.vehicle_type} className="h-14 w-20 rounded-xl" />}
          </div>
          {ride.vehicle && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-secondary px-4 py-3">
              <span className="truncate text-sm text-muted-foreground">{[ride.vehicle.color, ride.vehicle.make, ride.vehicle.model].filter(Boolean).join(" ") || VEHICLE_LABEL[type]}</span>
              <span className="shrink-0 rounded-lg bg-navy px-2.5 py-1 font-mono text-sm font-bold tracking-wider text-navy-foreground">{ride.vehicle.plate_number}</span>
            </div>
          )}
          {ride.driver.phone && status !== "completed" && status !== "cancelled" && (
            <Button asChild variant="soft" size="lg" className="mt-4 w-full"><a href={`tel:${ride.driver.phone}`}><Phone /> Call driver</a></Button>
          )}
        </section>
      )}

      <section className="rounded-3xl border bg-card p-5 shadow-soft">
        <h2 className="text-lg font-bold text-navy">Trip summary</h2>
        <div className="mt-3 space-y-3 text-sm">
          <div className="flex gap-3"><span className="mt-1 size-2.5 shrink-0 rounded-full bg-navy" /><span className="font-semibold text-navy">{ride.pickup_location}</span></div>
          <div className="flex gap-3"><span className="mt-1 size-2.5 shrink-0 rounded-sm bg-orange" /><span className="font-semibold text-navy">{ride.destination}</span></div>
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-2 border-t pt-4 text-center">
          <div><dt className="text-xs text-muted-foreground">Distance</dt><dd className="font-bold text-navy">{ride.distance_km ?? "—"} km</dd></div>
          <div><dt className="text-xs text-muted-foreground">Payment</dt><dd className="font-bold capitalize text-navy">{ride.payment_method}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Fare</dt><dd className="font-bold text-orange">{ride.fare != null ? formatNaira(Number(ride.fare)) : "—"}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-muted-foreground">Requested {new Date(ride.created_at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}</p>
      </section>

      <div className="grid grid-cols-2 gap-3">
        {canCancel ? (
          <Button variant="outline" size="lg" onClick={onCancel} disabled={cancelling}>{cancelling && <Loader2 className="animate-spin" />} Cancel ride</Button>
        ) : (
          <Button asChild variant="outline" size="lg"><Link to="/book">Book again</Link></Button>
        )}
        <Button asChild variant="navy" size="lg"><Link to="/customer">My rides</Link></Button>
      </div>
    </div>
  );
}
