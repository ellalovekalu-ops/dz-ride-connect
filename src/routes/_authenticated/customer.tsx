import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, MapPin, Plus, Route as RouteIcon, Wallet } from "lucide-react";
import { DashboardShell, StatCard } from "@/components/dz/DashboardShell";
import { ProfileCard } from "@/components/dz/ProfileCard";
import { ErrorNote, PageLoader, RoleGate, type Profile } from "@/components/dz/RoleGate";
import { VEHICLE_IMAGE } from "@/components/dz/vehicle-images";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { FARE_RULES, VEHICLE_LABEL, formatNaira, type VehicleType } from "@/lib/fare";
import { ACTIVE_STATUSES, STATUS_LABEL, completedTotal, fromDbVehicleType, isThisMonth, type BookingStatus } from "@/lib/trips";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/customer")({
  head: () => ({
    meta: [
      { title: "Rider dashboard — DZ Transportations" },
      { name: "description", content: "Your rides, booking status and account on DZ Transportations." },
      { property: "og:title", content: "Rider dashboard — DZ Transportations" },
      { property: "og:description", content: "Book rides, follow your driver and see your trip history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <RoleGate role="customer">{(p) => <CustomerDashboard profile={p} />}</RoleGate>,
});

const STATUS_TONE: Record<BookingStatus, string> = {
  pending: "text-accent-foreground",
  accepted: "text-success",
  ongoing: "text-success",
  completed: "text-success",
  cancelled: "text-destructive",
};

function CustomerDashboard({ profile }: { profile: Profile }) {
  const trips = useQuery({
    queryKey: ["bookings", "customer", profile.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("id, pickup_location, destination, vehicle_type, fare, status, payment_method, created_at")
        .eq("customer_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
    refetchInterval: 15000,
  });

  const list = trips.data ?? [];
  const active = list.find((t) => ACTIVE_STATUSES.includes(t.status as BookingStatus));
  const monthTrips = list.filter((t) => t.status === "completed" && isThisMonth(t.created_at)).length;
  const firstName = (profile.full_name || "").split(" ")[0] || "there";

  return (
    <DashboardShell
      title={`Hello, ${firstName} 👋`}
      subtitle="Where are we going today?"
      actions={<Button asChild variant="hero" size="lg"><Link to="/book"><Plus /> New ride</Link></Button>}
    >
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-navy p-6 text-navy-foreground shadow-elevated lg:col-span-2">
          <div className="absolute -right-16 -top-16 size-48 rounded-full bg-orange/30 blur-3xl" />
          {active ? (
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm opacity-75"><MapPin className="size-4" /> Current ride · {STATUS_LABEL[active.status as BookingStatus]}</p>
                <p className="mt-2 truncate font-display text-2xl font-bold sm:text-3xl">{active.pickup_location} → {active.destination}</p>
                <p className="mt-1 text-sm opacity-70">{VEHICLE_LABEL[fromDbVehicleType(active.vehicle_type)]} · {active.fare != null ? formatNaira(Number(active.fare)) : "—"} · {active.payment_method}</p>
              </div>
              <Button asChild variant="hero"><Link to="/ride/$rideId" params={{ rideId: active.id }}>View ride <ArrowRight /></Link></Button>
            </div>
          ) : (
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="flex items-center gap-2 text-sm opacity-75"><MapPin className="size-4" /> No active ride</p>
                <p className="mt-2 font-display text-3xl font-bold sm:text-4xl">Where to next?</p>
                <p className="mt-1 text-sm opacity-70">Car, keke or motorcycle — priced by distance, pay cash or online.</p>
              </div>
              <Button asChild variant="hero"><Link to="/book">Book a ride</Link></Button>
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-5 lg:grid-cols-1">
          <StatCard label="Trips this month" value={trips.isLoading ? "…" : `${monthTrips}`} hint="Completed rides" icon={RouteIcon} />
          <StatCard label="Total spent" value={trips.isLoading ? "…" : formatNaira(completedTotal(list))} hint="Completed rides only" icon={Wallet} />
        </div>
      </div>

      <h2 className="mt-8 text-xl font-bold text-navy">Quick book</h2>
      <div className="mt-3 grid grid-cols-3 gap-3">
        {(["car", "keke", "bike"] as VehicleType[]).map((t) => (
          <Link key={t} to="/book" search={{ type: t }} className="group rounded-2xl border bg-card p-3 text-center shadow-soft transition-all hover:-translate-y-0.5 hover:border-orange sm:p-4">
            <img src={VEHICLE_IMAGE[t]} alt="" width={1024} height={768} className="mx-auto h-14 w-auto object-contain transition-transform group-hover:scale-105 sm:h-20" />
            <p className="mt-2 font-bold text-navy">{VEHICLE_LABEL[t]}</p>
            <p className="text-xs text-muted-foreground">from {formatNaira(FARE_RULES[t].minimum)}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-5">
        <section className="rounded-3xl border bg-card p-5 shadow-soft lg:col-span-3">
          <h2 className="text-xl font-bold text-navy">Your trips</h2>
          {trips.isLoading ? (
            <PageLoader label="Loading your trips…" />
          ) : trips.error ? (
            <div className="mt-4"><ErrorNote error={trips.error} onRetry={() => trips.refetch()} /></div>
          ) : list.length === 0 ? (
            <div className="py-10 text-center">
              <RouteIcon className="mx-auto size-10 text-muted-foreground" />
              <p className="mt-3 font-semibold text-navy">No trips yet</p>
              <p className="text-sm text-muted-foreground">Your bookings will appear here.</p>
              <Button asChild variant="soft" className="mt-4"><Link to="/book">Book your first ride</Link></Button>
            </div>
          ) : (
            <ul className="mt-4 divide-y">
              {list.map((t) => {
                const status = t.status as BookingStatus;
                const type = fromDbVehicleType(t.vehicle_type);
                return (
                  <li key={t.id}>
                    <Link to="/ride/$rideId" params={{ rideId: t.id }} className="flex items-center gap-3 py-3.5 transition-colors hover:bg-secondary/50">
                      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary">
                        <img src={VEHICLE_IMAGE[type]} alt="" width={1024} height={768} className="h-8 w-10 object-contain" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-navy">{t.pickup_location} → {t.destination}</p>
                        <p className="text-xs capitalize text-muted-foreground">
                          {new Date(t.created_at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })} · {t.payment_method}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={cn("font-bold", status === "cancelled" ? "text-muted-foreground line-through" : "text-navy")}>{t.fare != null ? formatNaira(Number(t.fare)) : "—"}</p>
                        <span className={cn("text-[0.7rem] font-semibold", STATUS_TONE[status])}>{STATUS_LABEL[status]}</span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="space-y-5 lg:col-span-2">
          <ProfileCard profile={profile} />
        </div>
      </div>
    </DashboardShell>
  );
}
