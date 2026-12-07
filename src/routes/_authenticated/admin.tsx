import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { History, Loader2, Route as RouteIcon, Users, Wallet } from "lucide-react";
import { DashboardShell, StatCard } from "@/components/dz/DashboardShell";
import { ErrorNote, PageLoader, RoleGate } from "@/components/dz/RoleGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { saveFareRates } from "@/lib/admin.functions";
import { VEHICLE_LABEL, formatNaira, isValidFareRate, type VehicleType } from "@/lib/fare";
import { fareRatesQuery } from "@/lib/fare-rates";
import { completedTotal } from "@/lib/trips";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin dashboard — DZ Transportations" },
      { name: "description", content: "Manage fares and see platform activity on DZ Transportations." },
      { property: "og:title", content: "Admin dashboard — DZ Transportations" },
      { property: "og:description", content: "Fare controls and platform overview for DZ administrators." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <RoleGate role="admin">{() => <AdminDashboard />}</RoleGate>,
});

const TYPES: VehicleType[] = ["car", "keke", "bike"];

function AdminDashboard() {
  const qc = useQueryClient();
  const rates = useQuery(fareRatesQuery);
  const [draft, setDraft] = useState<Record<VehicleType, string>>({ car: "", keke: "", bike: "" });
  useEffect(() => {
    if (rates.data) setDraft({ car: String(rates.data.car), keke: String(rates.data.keke), bike: String(rates.data.bike) });
  }, [rates.data]);

  const stats = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      const [users, bookings] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("bookings").select("status, fare, created_at").limit(1000),
      ]);
      if (users.error) throw users.error;
      if (bookings.error) throw bookings.error;
      return { users: users.count ?? 0, bookings: bookings.data.length, revenue: completedTotal(bookings.data) };
    },
  });

  const history = useQuery({
    queryKey: ["admin", "fare-history"],
    queryFn: async () => {
      const { data, error } = await supabase.from("fare_change_history").select("id, vehicle_type, previous_per_km, new_per_km, created_at").order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
  });

  const save = useServerFn(saveFareRates);
  const mutation = useMutation({
    mutationFn: (input: Record<VehicleType, number>) => save({ data: input }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["fare-rates"] });
      void qc.invalidateQueries({ queryKey: ["admin", "fare-history"] });
      toast.success("Fares updated. New bookings use these rates.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save fares"),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = { car: Number(draft.car), keke: Number(draft.keke), bike: Number(draft.bike) };
    if (!TYPES.every((t) => draft[t].trim() !== "" && isValidFareRate(parsed[t]))) {
      toast.error("Each rate must be more than ₦0, with at most two decimal places.");
      return;
    }
    mutation.mutate(parsed);
  };

  return (
    <DashboardShell title="Admin dashboard" subtitle="Fares and platform overview">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard label="Accounts" value={stats.isLoading ? "…" : `${stats.data?.users ?? "—"}`} hint="Registered users" icon={Users} />
        <StatCard label="Bookings" value={stats.isLoading ? "…" : `${stats.data?.bookings ?? "—"}`} hint="All ride requests" icon={RouteIcon} />
        <StatCard label="Completed fares" value={stats.isLoading ? "…" : stats.data ? formatNaira(stats.data.revenue) : "—"} hint="Completed rides only" icon={Wallet} />
      </div>
      {stats.error && <div className="mt-4"><ErrorNote error={stats.error} onRetry={() => stats.refetch()} /></div>}

      <div className="mt-8 grid gap-5 lg:grid-cols-5">
        <section className="rounded-3xl border bg-card p-5 shadow-soft lg:col-span-3">
          <h2 className="text-xl font-bold text-navy">Fare per kilometre</h2>
          <p className="mt-1 text-sm text-muted-foreground">Fares are distance × rate, with no starting charge or minimum. Changes apply to new bookings only.</p>
          {rates.isLoading ? <PageLoader label="Loading fares…" /> : rates.error ? (
            <div className="mt-4"><ErrorNote error={rates.error} onRetry={() => rates.refetch()} /></div>
          ) : (
            <form onSubmit={submit} className="mt-5 space-y-4">
              {TYPES.map((t) => (
                <div key={t}>
                  <Label htmlFor={`rate-${t}`}>{VEHICLE_LABEL[t]} (₦ per km)</Label>
                  <Input id={`rate-${t}`} inputMode="decimal" type="number" min="0.01" step="0.01" value={draft[t]} onChange={(e) => setDraft((d) => ({ ...d, [t]: e.target.value }))} className="mt-1.5 h-12 rounded-xl" />
                </div>
              ))}
              <Button type="submit" variant="hero" size="lg" className="w-full sm:w-auto" disabled={mutation.isPending}>
                {mutation.isPending && <Loader2 className="animate-spin" />} Save fares
              </Button>
            </form>
          )}
        </section>

        <section className="rounded-3xl border bg-card p-5 shadow-soft lg:col-span-2">
          <h2 className="flex items-center gap-2 text-xl font-bold text-navy"><History className="size-5 text-orange" /> Fare changes</h2>
          {history.isLoading ? <PageLoader label="Loading history…" /> : history.error ? (
            <div className="mt-4"><ErrorNote error={history.error} onRetry={() => history.refetch()} /></div>
          ) : history.data.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No fare changes yet.</p>
          ) : (
            <ul className="mt-4 divide-y">
              {history.data.map((h) => (
                <li key={h.id} className="py-3 text-sm">
                  <p className="font-semibold text-navy">{VEHICLE_LABEL[h.vehicle_type as VehicleType]}: {formatNaira(Number(h.previous_per_km))} → {formatNaira(Number(h.new_per_km))}/km</p>
                  <p className="text-xs text-muted-foreground">{new Date(h.created_at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}