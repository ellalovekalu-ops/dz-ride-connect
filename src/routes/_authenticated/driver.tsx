import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { AlertCircle, CarFront, Check, Loader2, Navigation, Phone, Play, Route as RouteIcon, Wallet, X } from "lucide-react";
import { DashboardShell, StatCard } from "@/components/dz/DashboardShell";
import { TripMap } from "@/components/dz/TripMap";
import { useDriverGps } from "@/hooks/use-driver-gps";
import { ProfileCard } from "@/components/dz/ProfileCard";
import { ErrorNote, PageLoader, RoleGate, type Profile } from "@/components/dz/RoleGate";
import { VehiclePhoto } from "@/components/dz/VehiclePhoto";
import { VerificationBadge } from "@/components/dz/VerificationBadge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { VEHICLE_LABEL, formatNaira } from "@/lib/fare";
import { completedTotal, fromDbVehicleType, isToday, last7Days } from "@/lib/trips";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/driver")({
  head: () => ({
    meta: [
      { title: "Driver dashboard — DZ Transportations" },
      { name: "description", content: "Accept ride requests for your vehicle and track your earnings with DZ Transportations." },
      { property: "og:title", content: "Driver dashboard — DZ Transportations" },
      { property: "og:description", content: "Accept trips and watch your daily and weekly earnings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <RoleGate role="driver">{(p) => <DriverDashboard profile={p} />}</RoleGate>,
});

const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

function DriverDashboard({ profile }: { profile: Profile }) {
  const qc = useQueryClient();
  const [online, setOnline] = useState(false);
  const [skipped, setSkipped] = useState<string[]>([]);

  const assignments = useQuery({
    queryKey: ["driver", "assignments", profile.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("driver_assignments")
        .select("id, vehicle:vehicles(id, make, model, plate_number, color, vehicle_type, is_active, verification_status, image_url, owner:profiles!vehicles_owner_id_fkey(full_name, phone))")
        .eq("driver_id", profile.id);
      if (error) throw error;
      return data;
    },
  });

  const current = useQuery({
    queryKey: ["bookings", "driver-current", profile.id],
    refetchInterval: 5000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("*, customer:profiles!bookings_customer_id_fkey(full_name, phone)")
        .eq("driver_id", profile.id)
        .in("status", ["accepted", "ongoing"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const previousRide = useRef<string | null>(null);
  useEffect(() => {
    if (!current.isSuccess) return;
    if (previousRide.current && !current.data) setOnline(false);
    previousRide.current = current.data?.id ?? null;
  }, [current.data, current.isSuccess]);

  const vehicles = (assignments.data ?? []).map((a) => a.vehicle).filter((v): v is NonNullable<typeof v> => !!v);
  const readyVehicles = vehicles.filter((v) => v.is_active && v.verification_status === "verified");
  const verified = profile.verification_status === "verified";
  const eligible = verified && readyVehicles.length > 0;
  const gps = useDriverGps(profile.id, online && eligible);

  const requests = useQuery({
    queryKey: ["bookings", "driver-requests", profile.id],
    enabled: online && eligible && gps.sharing,
    refetchInterval: 8000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("id, pickup_location, destination, vehicle_type, fare, distance_km, payment_method, created_at")
        .eq("status", "pending")
        .is("driver_id", null)
        .order("created_at", { ascending: true })
        .limit(20);
      if (error) throw error;
      return data;
    },
  });

  const history = useQuery({
    queryKey: ["bookings", "driver-history", profile.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("id, fare, status, payment_method, created_at, pickup_location, destination")
        .eq("driver_id", profile.id)
        .eq("status", "completed")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data;
    },
  });

  const refresh = () => void qc.invalidateQueries({ queryKey: ["bookings"] });

  const accept = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("accept_booking", { _booking_id: id });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Trip accepted — head to the pickup"); refresh(); },
    onError: (e) => { toast.error(errMsg(e)); refresh(); },
  });
  const start = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("start_booking", { _booking_id: id });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Trip started"); refresh(); },
    onError: (e) => toast.error(errMsg(e)),
  });
  const complete = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("complete_booking", { _booking_id: id });
      if (error) throw error;
    },
    onSuccess: () => { setOnline(false); toast.success("Trip completed"); refresh(); },
    onError: (e) => toast.error(errMsg(e)),
  });

  const done = history.data ?? [];
  const todayTrips = done.filter((t) => isToday(t.created_at));
  const week = last7Days(done);
  const weekTotal = week.reduce((s, d) => s + d.earnings, 0);
  const weekStart = new Date(); weekStart.setHours(0, 0, 0, 0); weekStart.setDate(weekStart.getDate() - 6);
  const weekTrips = done.filter((t) => new Date(t.created_at) >= weekStart);
  const cash = completedTotal(weekTrips.filter((t) => t.payment_method === "cash"));
  const onlinePaid = completedTotal(weekTrips.filter((t) => t.payment_method !== "cash"));
  const shownRequests = (requests.data ?? []).filter((r) => !skipped.includes(r.id));
  const firstName = (profile.full_name || "").split(" ")[0] || "driver";
  const ride = current.data;

  return (
    <DashboardShell
      title={`Welcome back, ${firstName}`}
      subtitle={readyVehicles[0] ? `${[readyVehicles[0].make, readyVehicles[0].model].filter(Boolean).join(" ") || VEHICLE_LABEL[fromDbVehicleType(readyVehicles[0].vehicle_type)]} · ${readyVehicles[0].plate_number}` : "Driver account"}
      actions={
        <label className={cn("flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-soft", gps.sharing ? "border-success/30 bg-success/10" : "bg-card")}>
          <span className="relative flex size-2.5">
            {gps.sharing && <span className="absolute inline-flex size-full animate-pulse-ring rounded-full bg-success" />}
            <span className={cn("relative inline-flex size-2.5 rounded-full", gps.sharing ? "bg-success" : "bg-muted-foreground")} />
          </span>
          <span className="font-semibold text-navy">{gps.sharing ? "Online · GPS sharing" : gps.error ? "GPS unavailable" : online ? "Connecting GPS…" : "Offline"}</span>
          <Switch checked={online} onCheckedChange={setOnline} disabled={!eligible} aria-label="Receive requests" />
        </label>
      }
    >
      <p className="mb-4 text-xs text-muted-foreground">Location is shared only while this page stays open. Background tracking isn't supported in this browser.</p>
      {gps.error && <p role="alert" className="mb-4 text-sm text-destructive">{gps.error}</p>}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard tone="orange" label="Today's earnings" value={history.isLoading ? "…" : formatNaira(completedTotal(todayTrips))} hint="Completed trips today" icon={Wallet} />
        <StatCard label="Trips today" value={history.isLoading ? "…" : `${todayTrips.length}`} icon={RouteIcon} />
        <StatCard label="Total trips" value={history.isLoading ? "…" : `${done.length}`} hint="All completed trips" icon={Check} />
        <StatCard label="Vehicles ready" value={assignments.isLoading ? "…" : `${readyVehicles.length} / ${vehicles.length}`} hint="Switched on & verified" icon={CarFront} />
      </div>

      {!assignments.isLoading && !eligible && (
        <div className="mt-6 flex gap-3 rounded-3xl border border-orange/40 bg-orange-soft/50 p-5">
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-orange" />
          <div className="text-sm text-navy">
            <p className="font-bold">You can't receive ride requests yet</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted-foreground">
              {!verified && <li>Your driver account is {profile.verification_status === "rejected" ? "rejected — please contact DZ support" : "waiting for verification"}{!profile.driver_license_number && " — add your licence number below"}.</li>}
              {vehicles.length === 0 && <li>No vehicle assigned. Ask a vehicle owner to add you with your phone number <strong className="text-navy">{profile.phone ?? "(add it below)"}</strong>.</li>}
              {vehicles.length > 0 && readyVehicles.length === 0 && <li>Your assigned vehicle must be switched on by its owner and verified.</li>}
            </ul>
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          {current.error && <ErrorNote error={current.error} onRetry={() => current.refetch()} />}
          {ride && (
            <section className="overflow-hidden rounded-3xl border-2 border-orange bg-card shadow-elevated animate-rise">
              <TripMap trip={ride} driver={gps.point} className="h-52 rounded-none" />
              <div className="space-y-4 p-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-orange">{ride.status === "accepted" ? "Head to pickup" : "On trip"}</p>
                  <p className="font-display text-xl font-bold text-navy">{ride.customer?.full_name || "Rider"}</p>
                  <p className="text-sm text-navy">{ride.pickup_location} → {ride.destination}</p>
                  <p className="text-sm capitalize text-muted-foreground">{ride.distance_km ?? "—"} km · {ride.payment_method} · {ride.fare != null ? formatNaira(Number(ride.fare)) : "—"}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="soft" size="lg"><a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ride.status === "accepted" ? (ride.pickup_lat != null && ride.pickup_lng != null ? `${ride.pickup_lat},${ride.pickup_lng}` : ride.pickup_location) : (ride.destination_lat != null && ride.destination_lng != null ? `${ride.destination_lat},${ride.destination_lng}` : ride.destination))}&travelmode=driving`} target="_blank" rel="noopener noreferrer"><Navigation /> Navigate to {ride.status === "accepted" ? "pickup" : "destination"}</a></Button>
                  {ride.customer?.phone && <Button asChild variant="soft" size="lg"><a href={`tel:${ride.customer.phone}`}><Phone /> Call rider</a></Button>}
                  {ride.status === "accepted" ? (
                    <Button variant="hero" size="lg" disabled={start.isPending} onClick={() => start.mutate(ride.id)}>{start.isPending ? <Loader2 className="animate-spin" /> : <Play />} Start trip</Button>
                  ) : (
                    <Button variant="hero" size="lg" disabled={complete.isPending} onClick={() => complete.mutate(ride.id)}>{complete.isPending ? <Loader2 className="animate-spin" /> : <Check />} Complete trip</Button>
                  )}
                </div>
                {ride.payment_method === "cash" && ride.status === "ongoing" && <p className="text-xs text-muted-foreground">Collect {ride.fare != null ? formatNaira(Number(ride.fare)) : "the fare"} in cash from the rider.</p>}
              </div>
            </section>
          )}

          <section className="rounded-3xl border bg-card p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-navy">Ride requests</h2>
              <span className="rounded-full bg-orange-soft px-3 py-1 text-xs font-bold text-accent-foreground">{gps.sharing ? shownRequests.length : 0} waiting</span>
            </div>
            {!eligible ? (
              <div className="py-10 text-center">
                <Navigation className="mx-auto size-10 text-muted-foreground" />
                <p className="mt-3 font-semibold text-navy">Requests appear once you and your vehicle are verified</p>
              </div>
            ) : !online || !gps.sharing ? (
              <div className="py-10 text-center">
                <Navigation className="mx-auto size-10 text-muted-foreground" />
                <p className="mt-3 font-semibold text-navy">{online ? "A fresh GPS signal is needed to receive requests" : "Switch on to receive requests"}</p>
              </div>
            ) : requests.isLoading ? (
              <PageLoader label="Looking for requests…" />
            ) : requests.error ? (
              <div className="mt-4"><ErrorNote error={requests.error} onRetry={() => requests.refetch()} /></div>
            ) : shownRequests.length === 0 ? (
              <div className="py-10 text-center">
                <p className="font-semibold text-navy">No requests right now</p>
                <p className="text-sm text-muted-foreground">New {readyVehicles.map((v) => VEHICLE_LABEL[fromDbVehicleType(v.vehicle_type)].toLowerCase()).filter((x, i, a) => a.indexOf(x) === i).join(" / ")} trips show up here automatically.</p>
                {skipped.length > 0 && <Button variant="soft" className="mt-4" onClick={() => setSkipped([])}>Show skipped requests</Button>}
              </div>
            ) : (
              <ul className="mt-4 space-y-3">
                {shownRequests.map((r) => (
                  <li key={r.id} className="rounded-2xl border bg-background p-4 animate-rise">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-muted-foreground">{VEHICLE_LABEL[fromDbVehicleType(r.vehicle_type)]} · {new Date(r.created_at).toLocaleTimeString("en-NG", { timeStyle: "short" })}</p>
                        <p className="mt-2 flex items-center gap-2 text-sm text-navy"><span className="size-2 shrink-0 rounded-full bg-navy" /><span className="truncate">{r.pickup_location}</span></p>
                        <p className="mt-1 flex items-center gap-2 text-sm text-navy"><span className="size-2 shrink-0 rounded-sm bg-orange" /><span className="truncate">{r.destination}</span></p>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-xl font-bold text-navy">{r.fare != null ? formatNaira(Number(r.fare)) : "—"}</p>
                        <p className="text-xs capitalize text-muted-foreground">{r.distance_km ?? "—"} km · {r.payment_method}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex justify-end gap-2 border-t pt-3">
                      <Button variant="outline" size="sm" onClick={() => setSkipped((s) => [...s, r.id])}><X /> Skip</Button>
                      <Button variant="hero" size="sm" disabled={!gps.sharing || !!ride || accept.isPending} onClick={() => accept.mutate(r.id)}>
                        {accept.isPending && accept.variables === r.id ? <Loader2 className="animate-spin" /> : <Check />} Accept
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-3xl border bg-card p-5 shadow-soft">
            <h2 className="text-xl font-bold text-navy">Your vehicles</h2>
            {assignments.isLoading ? <PageLoader /> : assignments.error ? <div className="mt-4"><ErrorNote error={assignments.error} onRetry={() => assignments.refetch()} /></div> : vehicles.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No vehicle assigned yet.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {vehicles.map((v) => (
                  <li key={v.id} className="flex items-center gap-3 rounded-2xl border bg-background p-3">
                    <VehiclePhoto path={v.image_url} type={v.vehicle_type} className="h-12 w-16 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-navy">{[v.color, v.make, v.model].filter(Boolean).join(" ") || VEHICLE_LABEL[fromDbVehicleType(v.vehicle_type)]}</p>
                      <p className="truncate text-xs text-muted-foreground">{v.plate_number} · Owner: {v.owner?.full_name || "—"} · {v.is_active ? "Switched on" : "Switched off"}</p>
                    </div>
                    <VerificationBadge status={v.verification_status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-5 lg:col-span-2">
          <section className="rounded-3xl border bg-card p-5 shadow-soft">
            <h2 className="text-xl font-bold text-navy">Last 7 days</h2>
            <p className="font-display text-3xl font-bold text-orange">{formatNaira(weekTotal)}</p>
            {history.error ? <div className="mt-4"><ErrorNote error={history.error} onRetry={() => history.refetch()} /></div> : (
              <div className="mt-4 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={week}>
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
                    <Tooltip cursor={{ fill: "var(--secondary)" }} formatter={(v: number) => formatNaira(v)} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)" }} />
                    <Bar dataKey="earnings" fill="var(--navy)" radius={[8, 8, 8, 8]} activeBar={{ fill: "var(--orange)" }} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="mt-4 space-y-2 border-t pt-4 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Cash collected</span><span className="font-semibold text-navy">{formatNaira(cash)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Card & transfer</span><span className="font-semibold text-navy">{formatNaira(onlinePaid)}</span></div>
            </div>
          </section>

          <section className="rounded-3xl border bg-card p-5 shadow-soft">
            <h2 className="text-xl font-bold text-navy">Completed trips</h2>
            {done.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">{history.isLoading ? "Loading…" : "Your completed trips will appear here."}</p>
            ) : (
              <ul className="mt-3 divide-y">
                {done.slice(0, 8).map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-navy">{t.pickup_location} → {t.destination}</p>
                      <p className="text-xs capitalize text-muted-foreground">{new Date(t.created_at).toLocaleDateString("en-NG", { dateStyle: "medium" })} · {t.payment_method}</p>
                    </div>
                    <span className="font-bold text-navy">{t.fare != null ? formatNaira(Number(t.fare)) : "—"}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <ProfileCard profile={profile} showLicence />
        </div>
      </div>
    </DashboardShell>
  );
}
