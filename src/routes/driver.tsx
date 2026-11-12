import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { Check, Clock, Navigation, Route as RouteIcon, Star, Wallet, X } from "lucide-react";
import { DashboardShell, StatCard } from "@/components/dz/DashboardShell";
import { MapPreview } from "@/components/dz/MapPreview";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { DRIVER, DRIVER_REQUESTS, DRIVER_WEEK, type RideRequest } from "@/lib/demo-data";
import { formatNaira } from "@/lib/fare";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/driver")({
  head: () => ({
    meta: [
      { title: "Driver dashboard — DZ Transportations" },
      { name: "description", content: "Go online, accept ride requests and track your earnings with DZ Transportations." },
      { property: "og:title", content: "Driver dashboard — DZ Transportations" },
      { property: "og:description", content: "Accept trips and watch your daily and weekly earnings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DriverDashboard,
});

function DriverDashboard() {
  const [online, setOnline] = useState(true);
  const [requests, setRequests] = useState<RideRequest[]>(DRIVER_REQUESTS);
  const [current, setCurrent] = useState<RideRequest | null>(null);
  const [today, setToday] = useState({ earnings: 14350, trips: 7 });

  const accept = (r: RideRequest) => {
    setCurrent(r);
    setRequests((rs) => rs.filter((x) => x.id !== r.id));
    toast.success(`Trip accepted — head to ${r.from}`);
  };
  const decline = (r: RideRequest) => setRequests((rs) => rs.filter((x) => x.id !== r.id));
  const complete = () => {
    if (!current) return;
    setToday((t) => ({ earnings: t.earnings + current.fare, trips: t.trips + 1 }));
    toast.success(`Trip completed · ${formatNaira(current.fare)} earned`, { description: current.payment === "Cash" ? "Collect cash from the rider." : "Paid online to your wallet." });
    setCurrent(null);
  };

  return (
    <DashboardShell
      title={`Welcome back, ${DRIVER.firstName}`}
      subtitle={DRIVER.vehicle}
      user={DRIVER.name}
      actions={
        <label className={cn("flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-soft", online ? "border-success/30 bg-success/10" : "bg-card")}>
          <span className="relative flex size-2.5">
            {online && <span className="absolute inline-flex size-full animate-pulse-ring rounded-full bg-success" />}
            <span className={cn("relative inline-flex size-2.5 rounded-full", online ? "bg-success" : "bg-muted-foreground")} />
          </span>
          <span className="font-semibold text-navy">{online ? "You're online" : "You're offline"}</span>
          <Switch checked={online} onCheckedChange={setOnline} aria-label="Go online" />
        </label>
      }
    >
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard tone="orange" label="Today's earnings" value={formatNaira(today.earnings)} hint="Paid out every evening" icon={Wallet} />
        <StatCard label="Trips today" value={`${today.trips}`} hint="Goal: 12 trips" icon={RouteIcon} />
        <StatCard label="Rating" value={`${DRIVER.rating}`} hint={`${DRIVER.trips.toLocaleString()} total trips`} icon={Star} />
        <StatCard label="Online time" value="5h 20m" hint="Peak hours bonus active" icon={Clock} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          {current && (
            <section className="overflow-hidden rounded-3xl border-2 border-orange bg-card shadow-elevated animate-rise">
              <MapPreview from={current.from} to={current.to} className="h-52 rounded-none" />
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-orange">Current trip</p>
                  <p className="font-display text-xl font-bold text-navy">{current.rider}</p>
                  <p className="text-sm text-muted-foreground">{current.distanceKm} km · {current.payment} · {formatNaira(current.fare)}</p>
                </div>
                <Button variant="hero" size="lg" onClick={complete}><Check /> Complete trip</Button>
              </div>
            </section>
          )}

          <section className="rounded-3xl border bg-card p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-navy">Ride requests</h2>
              <span className="rounded-full bg-orange-soft px-3 py-1 text-xs font-bold text-accent-foreground">{online ? requests.length : 0} nearby</span>
            </div>
            {!online ? (
              <div className="py-10 text-center">
                <Navigation className="mx-auto size-10 text-muted-foreground" />
                <p className="mt-3 font-semibold text-navy">Go online to receive requests</p>
              </div>
            ) : requests.length === 0 ? (
              <div className="py-10 text-center">
                <p className="font-semibold text-navy">No requests right now</p>
                <p className="text-sm text-muted-foreground">New trips will show up here.</p>
                <Button variant="soft" className="mt-4" onClick={() => setRequests(DRIVER_REQUESTS)}>Refresh</Button>
              </div>
            ) : (
              <ul className="mt-4 space-y-3">
                {requests.map((r) => (
                  <li key={r.id} className="rounded-2xl border bg-background p-4 animate-rise">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-navy">{r.rider} <span className="text-xs font-medium text-muted-foreground">★ {r.rating}</span></p>
                        <p className="mt-2 flex items-center gap-2 text-sm text-navy"><span className="size-2 rounded-full bg-navy" /><span className="truncate">{r.from}</span></p>
                        <p className="mt-1 flex items-center gap-2 text-sm text-navy"><span className="size-2 rounded-sm bg-orange" /><span className="truncate">{r.to}</span></p>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-xl font-bold text-navy">{formatNaira(r.fare)}</p>
                        <p className="text-xs text-muted-foreground">{r.distanceKm} km · {r.payment}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3 border-t pt-3">
                      <span className="text-xs font-semibold text-muted-foreground">{r.pickupMins} min to pickup</span>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => decline(r)} aria-label="Decline"><X /> Decline</Button>
                        <Button variant="hero" size="sm" disabled={!!current} onClick={() => accept(r)}><Check /> Accept</Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="rounded-3xl border bg-card p-5 shadow-soft lg:col-span-2">
          <h2 className="text-xl font-bold text-navy">This week</h2>
          <p className="font-display text-3xl font-bold text-orange">{formatNaira(DRIVER_WEEK.reduce((s, d) => s + d.earnings, 0))}</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DRIVER_WEEK}>
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
                <Tooltip cursor={{ fill: "var(--secondary)" }} formatter={(v: number) => formatNaira(v)} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)" }} />
                <Bar dataKey="earnings" fill="var(--navy)" radius={[8, 8, 8, 8]} activeBar={{ fill: "var(--orange)" }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Cash collected</span><span className="font-semibold text-navy">{formatNaira(68400)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Online payments</span><span className="font-semibold text-navy">{formatNaira(87100)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Owner share (20%)</span><span className="font-semibold text-destructive">−{formatNaira(31100)}</span></div>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
