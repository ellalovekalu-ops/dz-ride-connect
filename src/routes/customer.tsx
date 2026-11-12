import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { ArrowRight, Briefcase, Home as HomeIcon, MapPin, Plus, Route as RouteIcon, Star, Wallet } from "lucide-react";
import { DashboardShell, StatCard } from "@/components/dz/DashboardShell";
import { MapPreview } from "@/components/dz/MapPreview";
import { VEHICLE_IMAGE } from "@/components/dz/vehicle-images";
import { Button } from "@/components/ui/button";
import { CUSTOMER, CUSTOMER_TRIPS } from "@/lib/demo-data";
import { FARE_RULES, VEHICLE_LABEL, formatNaira, type VehicleType } from "@/lib/fare";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/customer")({
  head: () => ({
    meta: [
      { title: "Rider dashboard — DZ Transportations" },
      { name: "description", content: "Your trips, wallet and saved places on DZ Transportations." },
      { property: "og:title", content: "Rider dashboard — DZ Transportations" },
      { property: "og:description", content: "Book rides, track your driver and see your trip history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CustomerDashboard,
});

function CustomerDashboard() {
  const spent = CUSTOMER_TRIPS.filter((t) => t.status === "completed").reduce((s, t) => s + t.fare, 0);
  return (
    <DashboardShell
      title={`Hello, ${CUSTOMER.firstName} 👋`}
      subtitle="Where are we going today?"
      user={CUSTOMER.name}
      actions={<Button asChild variant="hero" size="lg"><Link to="/book"><Plus /> New ride</Link></Button>}
    >
      <div className="grid gap-5 lg:grid-cols-3">
        {/* wallet */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-navy p-6 text-navy-foreground shadow-elevated lg:col-span-2">
          <div className="absolute -right-16 -top-16 size-56 rounded-full bg-orange/25 blur-2xl" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="flex items-center gap-2 text-sm opacity-75"><Wallet className="size-4" /> DZ Wallet</p>
              <p className="mt-2 font-display text-4xl font-bold sm:text-5xl">{formatNaira(CUSTOMER.wallet)}</p>
              <p className="mt-1 text-sm opacity-70">Pay for rides instantly — or use cash anytime.</p>
            </div>
            <div className="flex gap-2">
              <Button variant="hero" onClick={() => toast.success("Top up started", { description: "Online top-ups are simulated in this preview." })}>Top up</Button>
              <Button variant="glass" onClick={() => toast("Transfer details copied")}>Transfer</Button>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-5 lg:grid-cols-1">
          <StatCard label="Trips this month" value="23" hint="+4 vs last month" icon={RouteIcon} />
          <StatCard label="Your rating" value={`${CUSTOMER.rating}`} hint="Top 5% of riders" icon={Star} />
        </div>
      </div>

      {/* quick book */}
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
        {/* trips */}
        <section className="rounded-3xl border bg-card p-5 shadow-soft lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-navy">Recent trips</h2>
            <span className="text-sm text-muted-foreground">{formatNaira(spent)} spent</span>
          </div>
          <ul className="mt-4 divide-y">
            {CUSTOMER_TRIPS.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-3.5">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary">
                  <img src={VEHICLE_IMAGE[t.type]} alt="" width={1024} height={768} className="h-8 w-10 object-contain" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-navy">{t.from} → {t.to}</p>
                  <p className="text-xs text-muted-foreground">{t.date} · {t.payment}</p>
                </div>
                <div className="text-right">
                  <p className={cn("font-bold", t.status === "cancelled" ? "text-muted-foreground line-through" : "text-navy")}>{formatNaira(t.fare)}</p>
                  <span className={cn("text-[0.7rem] font-semibold capitalize", t.status === "cancelled" ? "text-destructive" : "text-success")}>{t.status}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-5 lg:col-span-2">
          <section className="rounded-3xl border bg-card p-5 shadow-soft">
            <h2 className="text-xl font-bold text-navy">Saved places</h2>
            <ul className="mt-3 space-y-2">
              {[
                { icon: HomeIcon, t: "Home", d: "12 Adeola Odeku St, Victoria Island" },
                { icon: Briefcase, t: "Work", d: "Herbert Macaulay Way, Yaba" },
                { icon: MapPin, t: "Mum's place", d: "Independence Layout, Enugu" },
              ].map(({ icon: Icon, t, d }) => (
                <li key={t}>
                  <Link to="/book" search={{ to: d }} className="flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-secondary">
                    <span className="grid size-10 place-items-center rounded-xl bg-orange-soft text-orange"><Icon className="size-4" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-navy">{t}</p>
                      <p className="truncate text-xs text-muted-foreground">{d}</p>
                    </div>
                    <ArrowRight className="size-4 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section className="overflow-hidden rounded-3xl border bg-card shadow-soft">
            <MapPreview className="h-40 rounded-none" />
            <div className="p-5">
              <p className="font-bold text-navy">Share your trip</p>
              <p className="text-sm text-muted-foreground">Let family follow your ride live, for peace of mind.</p>
            </div>
          </section>
        </div>
      </div>
    </DashboardShell>
  );
}
