import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { CarFront, Plus, TrendingUp, Users, Wallet, Wrench } from "lucide-react";
import { DashboardShell, StatCard } from "@/components/dz/DashboardShell";
import { VEHICLE_IMAGE } from "@/components/dz/vehicle-images";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FLEET, OWNER, OWNER_MONTHS, type FleetVehicle } from "@/lib/demo-data";
import { VEHICLE_LABEL, formatNaira, type VehicleType } from "@/lib/fare";
import { NIGERIA_STATES } from "@/lib/nigeria";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/owner")({
  head: () => ({
    meta: [
      { title: "Vehicle owner dashboard — DZ Transportations" },
      { name: "description", content: "Manage your cars, keke and motorcycles, assign drivers and track revenue." },
      { property: "og:title", content: "Vehicle owner dashboard — DZ Transportations" },
      { property: "og:description", content: "Your fleet, drivers and earnings in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OwnerDashboard,
});

const STATUS_STYLE: Record<FleetVehicle["status"], string> = {
  active: "bg-success/10 text-success",
  idle: "bg-orange-soft text-accent-foreground",
  maintenance: "bg-destructive/10 text-destructive",
};

type Filter = "all" | VehicleType;

function OwnerDashboard() {
  const [fleet, setFleet] = useState<FleetVehicle[]>(FLEET);
  const [filter, setFilter] = useState<Filter>("all");
  const shown = filter === "all" ? fleet : fleet.filter((v) => v.type === filter);
  const revenue = fleet.reduce((s, v) => s + v.monthEarnings, 0);
  const active = fleet.filter((v) => v.status === "active").length;
  const drivers = fleet.filter((v) => v.driver).length;

  return (
    <DashboardShell
      title="Your fleet"
      subtitle={OWNER.name}
      user={OWNER.name}
      actions={<AddVehicle onAdd={(v) => setFleet((f) => [v, ...f])} />}
    >
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard tone="navy" label="Revenue this month" value={formatNaira(revenue)} hint="+8.2% vs October" icon={Wallet} />
        <StatCard label="Vehicles" value={`${fleet.length}`} hint={`${active} on the road now`} icon={CarFront} />
        <StatCard label="Drivers" value={`${drivers}`} hint="All verified" icon={Users} />
        <StatCard label="In maintenance" value={`${fleet.filter((v) => v.status === "maintenance").length}`} hint="Back in 2 days" icon={Wrench} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <section className="rounded-3xl border bg-card p-5 shadow-soft lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-navy">Revenue</h2>
            <span className="flex items-center gap-1 text-sm font-semibold text-success"><TrendingUp className="size-4" /> Growing</span>
          </div>
          <div className="mt-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={OWNER_MONTHS}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--orange)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--orange)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
                <Tooltip formatter={(v: number) => formatNaira(v)} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)" }} />
                <Area type="monotone" dataKey="revenue" stroke="var(--orange)" strokeWidth={3} fill="url(#rev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-3xl border bg-card p-5 shadow-soft">
          <h2 className="text-xl font-bold text-navy">By vehicle type</h2>
          <div className="mt-4 space-y-4">
            {(["car", "keke", "bike"] as VehicleType[]).map((t) => {
              const sum = fleet.filter((v) => v.type === t).reduce((s, v) => s + v.monthEarnings, 0);
              const pct = revenue ? Math.round((sum / revenue) * 100) : 0;
              return (
                <div key={t}>
                  <div className="flex items-center gap-3">
                    <img src={VEHICLE_IMAGE[t]} alt="" width={1024} height={768} className="h-9 w-12 object-contain" />
                    <span className="flex-1 font-semibold text-navy">{VEHICLE_LABEL[t]}</span>
                    <span className="text-sm font-bold text-navy">{formatNaira(sum)}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-gradient-orange" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="mt-6 rounded-3xl border bg-card p-5 shadow-soft">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-xl font-bold text-navy">Vehicles</h2>
          <div className="flex gap-1 overflow-x-auto rounded-xl bg-secondary p-1">
            {(["all", "car", "keke", "bike"] as Filter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn("shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors", filter === f ? "bg-card text-navy shadow-soft" : "text-muted-foreground")}
              >
                {f === "all" ? "All" : VEHICLE_LABEL[f]}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((v) => (
            <article key={v.id} className="rounded-2xl border bg-background p-4 transition-shadow hover:shadow-soft">
              <div className="flex items-start justify-between">
                <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold capitalize", STATUS_STYLE[v.status])}>{v.status}</span>
                <span className="rounded-md bg-navy px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-navy-foreground">{v.plate}</span>
              </div>
              <img src={VEHICLE_IMAGE[v.type]} alt={v.name} width={1024} height={768} loading="lazy" className="mx-auto my-3 h-24 w-auto object-contain" />
              <p className="font-bold text-navy">{v.name}</p>
              <p className="text-sm text-muted-foreground">{v.state} · {v.driver ?? "No driver assigned"}</p>
              <div className="mt-3 flex justify-between border-t pt-3 text-sm">
                <span className="text-muted-foreground">{v.trips} trips</span>
                <span className="font-bold text-navy">{formatNaira(v.monthEarnings)}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </DashboardShell>
  );
}

function AddVehicle({ onAdd }: { onAdd: (v: FleetVehicle) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [plate, setPlate] = useState("");
  const [type, setType] = useState<VehicleType>("car");
  const [state, setState] = useState<string>("Lagos");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="hero" size="lg"><Plus /> Add vehicle</Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-navy">Add a vehicle</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || !plate.trim()) return;
            onAdd({ id: crypto.randomUUID(), name: name.trim(), plate: plate.trim().toUpperCase(), type, state, driver: null, status: "idle", monthEarnings: 0, trips: 0 });
            toast.success(`${name} added to your fleet`);
            setOpen(false);
            setName("");
            setPlate("");
          }}
        >
          <div className="grid grid-cols-3 gap-2">
            {(["car", "keke", "bike"] as VehicleType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={cn("rounded-2xl border-2 p-2 text-center text-sm font-semibold", type === t ? "border-orange bg-orange-soft/60 text-navy" : "border-transparent bg-secondary text-muted-foreground")}
              >
                <img src={VEHICLE_IMAGE[t]} alt="" width={1024} height={768} className="mx-auto h-10 w-auto object-contain" />
                {VEHICLE_LABEL[t]}
              </button>
            ))}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="vname">Vehicle name</Label>
            <Input id="vname" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Toyota Camry 2018" className="h-11 rounded-xl" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="vplate">Plate number</Label>
            <Input id="vplate" value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="e.g. LSD 123 AB" className="h-11 rounded-xl" required />
          </div>
          <div className="space-y-1.5">
            <Label>State</Label>
            <Select value={state} onValueChange={setState}>
              <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-72">
                {NIGERIA_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="submit" variant="hero" size="lg" className="w-full">Add to fleet</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
