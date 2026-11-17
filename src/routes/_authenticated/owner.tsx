import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { CarFront, ImagePlus, Loader2, Pencil, Phone, Plus, Search, ShieldCheck, Trash2, UserMinus, UserPlus, Users, Wallet } from "lucide-react";
import { DashboardShell, StatCard } from "@/components/dz/DashboardShell";
import { ProfileCard } from "@/components/dz/ProfileCard";
import { ErrorNote, PageLoader, RoleGate, type Profile } from "@/components/dz/RoleGate";
import { VehiclePhoto, VEHICLE_PHOTO_BUCKET } from "@/components/dz/VehiclePhoto";
import { VerificationBadge } from "@/components/dz/VerificationBadge";
import { VEHICLE_IMAGE } from "@/components/dz/vehicle-images";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { VEHICLE_LABEL, formatNaira, type VehicleType } from "@/lib/fare";
import { STATUS_LABEL, completedByVehicle, completedTotal, fromDbVehicleType, isThisMonth, isValidPhone, lastMonths, toDbVehicleType, type BookingStatus } from "@/lib/trips";
import { normalizePlate, photoError, photoPath, validateVehicle } from "@/lib/vehicles";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/owner")({
  head: () => ({
    meta: [
      { title: "Vehicle owner dashboard — DZ Transportations" },
      { name: "description", content: "Register your cars, keke and motorcycles, assign drivers and track trips and earnings." },
      { property: "og:title", content: "Vehicle owner dashboard — DZ Transportations" },
      { property: "og:description", content: "Your fleet, drivers and earnings in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <RoleGate role="owner">{(p) => <OwnerDashboard profile={p} />}</RoleGate>,
});

type DbError = { code?: string; message?: string };
const errMsg = (e: unknown) => (e instanceof Error ? e.message : (e as DbError)?.message ?? "Something went wrong");

type AssignedDriver = { id: string; full_name: string | null; phone: string | null; verification_status: string };
type FleetVehicle = Tables<"vehicles"> & { driver_assignments: { id: string; driver: AssignedDriver | null }[] };

type Filter = "all" | VehicleType;

const STATUS_STYLE: Record<BookingStatus, string> = {
  pending: "bg-orange-soft text-accent-foreground",
  accepted: "bg-navy/10 text-navy",
  ongoing: "bg-navy/10 text-navy",
  completed: "bg-success/10 text-success",
  cancelled: "bg-destructive/10 text-destructive",
};

const vehicleName = (v: Pick<Tables<"vehicles">, "make" | "model" | "year" | "vehicle_type">) =>
  [v.make, v.model, v.year].filter(Boolean).join(" ") || VEHICLE_LABEL[fromDbVehicleType(v.vehicle_type)];

function OwnerDashboard({ profile }: { profile: Profile }) {
  const [filter, setFilter] = useState<Filter>("all");

  const vehicles = useQuery({
    queryKey: ["owner", "vehicles", profile.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vehicles")
        .select("*, driver_assignments(id, driver:profiles!driver_assignments_driver_id_fkey(id, full_name, phone, verification_status))")
        .eq("owner_id", profile.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as FleetVehicle[];
    },
  });

  const ids = (vehicles.data ?? []).map((v) => v.id);
  const bookings = useQuery({
    queryKey: ["bookings", "owner", profile.id, ids],
    enabled: vehicles.isSuccess,
    refetchInterval: 30000,
    queryFn: async () => {
      if (ids.length === 0) return [];
      const { data, error } = await supabase
        .from("bookings")
        .select("id, vehicle_id, vehicle_type, pickup_location, destination, fare, distance_km, payment_method, status, created_at, driver:profiles!bookings_driver_id_fkey(full_name)")
        .in("vehicle_id", ids)
        .order("created_at", { ascending: false })
        .limit(1000);
      if (error) throw error;
      return data;
    },
  });

  const fleet = vehicles.data ?? [];
  const trips = bookings.data ?? [];
  const monthTrips = trips.filter((t) => isThisMonth(t.created_at));
  const perVehicleMonth = completedByVehicle(monthTrips);
  const perVehicleAll = completedByVehicle(trips);
  const revenueMonth = completedTotal(monthTrips);
  const revenueAll = completedTotal(trips);
  const months = lastMonths(trips, 6);
  const driverIds = new Set(fleet.flatMap((v) => v.driver_assignments.map((a) => a.driver?.id).filter(Boolean)));
  const activeCount = fleet.filter((v) => v.is_active).length;
  const awaiting = fleet.filter((v) => v.verification_status !== "verified").length;
  const shown = filter === "all" ? fleet : fleet.filter((v) => fromDbVehicleType(v.vehicle_type) === filter);
  const loadingStat = vehicles.isLoading || bookings.isLoading;

  return (
    <DashboardShell
      title="Your fleet"
      subtitle={profile.full_name || "Vehicle owner"}
      actions={<VehicleDialog ownerId={profile.id} trigger={<Button variant="hero" size="lg"><Plus /> Add vehicle</Button>} />}
    >
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard tone="navy" label="Earnings this month" value={loadingStat ? "…" : formatNaira(revenueMonth)} hint="Fares from completed trips" icon={Wallet} />
        <StatCard label="Vehicles" value={vehicles.isLoading ? "…" : `${fleet.length}`} hint={`${activeCount} switched on`} icon={CarFront} />
        <StatCard label="Drivers" value={vehicles.isLoading ? "…" : `${driverIds.size}`} hint="Assigned to your vehicles" icon={Users} />
        <StatCard label="Awaiting verification" value={vehicles.isLoading ? "…" : `${awaiting}`} hint="Vehicles not yet verified" icon={ShieldCheck} />
      </div>

      {vehicles.error ? (
        <div className="mt-6"><ErrorNote error={vehicles.error} onRetry={() => vehicles.refetch()} /></div>
      ) : vehicles.isLoading ? (
        <PageLoader label="Loading your vehicles…" />
      ) : (
        <>
          <div className="mt-6 grid gap-5 lg:grid-cols-3">
            <section className="rounded-3xl border bg-card p-5 shadow-soft lg:col-span-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xl font-bold text-navy">Earnings</h2>
                <span className="text-sm text-muted-foreground">All time: <strong className="text-navy">{formatNaira(revenueAll)}</strong></span>
              </div>
              {bookings.error ? (
                <div className="mt-4"><ErrorNote error={bookings.error} onRetry={() => bookings.refetch()} /></div>
              ) : (
                <div className="mt-4 h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={months}>
                      <defs>
                        <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--orange)" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="var(--orange)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
                      <Tooltip formatter={(v: number) => formatNaira(v)} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)" }} />
                      <Area type="monotone" dataKey="revenue" name="Earnings" stroke="var(--orange)" strokeWidth={3} fill="url(#rev)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
              {!bookings.isLoading && revenueAll === 0 && <p className="text-center text-sm text-muted-foreground">Earnings appear here once your drivers complete trips.</p>}
            </section>

            <section className="rounded-3xl border bg-card p-5 shadow-soft">
              <h2 className="text-xl font-bold text-navy">By vehicle type</h2>
              <p className="text-xs text-muted-foreground">Completed trips, all time</p>
              <div className="mt-4 space-y-4">
                {(["car", "keke", "bike"] as VehicleType[]).map((t) => {
                  const sum = completedTotal(trips.filter((b) => fromDbVehicleType(b.vehicle_type) === t));
                  const pct = revenueAll ? Math.round((sum / revenueAll) * 100) : 0;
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
            {fleet.length === 0 ? (
              <div className="py-12 text-center">
                <CarFront className="mx-auto size-10 text-muted-foreground" />
                <p className="mt-3 font-semibold text-navy">No vehicles yet</p>
                <p className="text-sm text-muted-foreground">Register your first car, keke or motorcycle to start earning.</p>
                <VehicleDialog ownerId={profile.id} trigger={<Button variant="hero" size="lg" className="mt-4"><Plus /> Add vehicle</Button>} />
              </div>
            ) : shown.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No {VEHICLE_LABEL[filter as VehicleType].toLowerCase()} vehicles yet.</p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {shown.map((v) => (
                  <VehicleCard key={v.id} vehicle={v} ownerId={profile.id} month={perVehicleMonth[v.id]} all={perVehicleAll[v.id]} />
                ))}
              </div>
            )}
          </section>

          <div className="mt-6 grid gap-5 lg:grid-cols-3">
            <section className="rounded-3xl border bg-card p-5 shadow-soft lg:col-span-2">
              <h2 className="text-xl font-bold text-navy">Recent trips</h2>
              {bookings.isLoading ? <PageLoader /> : bookings.error ? null : trips.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Trips taken in your vehicles will appear here.</p>
              ) : (
                <ul className="mt-3 divide-y">
                  {trips.slice(0, 10).map((t) => {
                    const v = fleet.find((x) => x.id === t.vehicle_id);
                    const status = t.status as BookingStatus;
                    return (
                      <li key={t.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-navy">{t.pickup_location} → {t.destination}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {new Date(t.created_at).toLocaleDateString("en-NG", { dateStyle: "medium" })} · {v?.plate_number ?? "—"} · {t.driver?.full_name || "Driver"} · <span className="capitalize">{t.payment_method}</span>
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-bold text-navy">{t.fare != null ? formatNaira(Number(t.fare)) : "—"}</p>
                          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", STATUS_STYLE[status] ?? "bg-secondary")}>{STATUS_LABEL[status] ?? t.status}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
            <ProfileCard profile={profile} />
          </div>
        </>
      )}
    </DashboardShell>
  );
}

function VehicleCard({ vehicle: v, ownerId, month, all }: { vehicle: FleetVehicle; ownerId: string; month?: { total: number; trips: number } | undefined; all?: { total: number; trips: number } | undefined }) {
  const qc = useQueryClient();
  const drivers = v.driver_assignments.map((a) => a.driver).filter((d): d is AssignedDriver => !!d);

  const toggle = useMutation({
    mutationFn: async (on: boolean) => {
      const { error } = await supabase.from("vehicles").update({ is_active: on }).eq("id", v.id);
      if (error) throw error;
      return on;
    },
    onSuccess: (on) => toast.success(on ? `${v.plate_number} switched on` : `${v.plate_number} switched off`),
    onError: (e) => toast.error(errMsg(e)),
    onSettled: () => void qc.invalidateQueries({ queryKey: ["owner", "vehicles"] }),
  });

  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("vehicles").delete().eq("id", v.id);
      if (error) {
        if ((error as DbError).code === "23503") throw new Error("This vehicle has trips on record, so it can't be deleted. Switch it off instead.");
        throw error;
      }
      if (v.image_url) await supabase.storage.from(VEHICLE_PHOTO_BUCKET).remove([v.image_url]);
    },
    onSuccess: () => toast.success(`${v.plate_number} removed`),
    onError: (e) => toast.error(errMsg(e)),
    onSettled: () => void qc.invalidateQueries({ queryKey: ["owner", "vehicles"] }),
  });

  return (
    <article className="flex flex-col rounded-2xl border bg-background p-4 transition-shadow hover:shadow-soft">
      <div className="flex items-start justify-between gap-2">
        <VerificationBadge status={v.verification_status} />
        <span className="rounded-md bg-navy px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-navy-foreground">{v.plate_number}</span>
      </div>
      <VehiclePhoto path={v.image_url} type={v.vehicle_type} alt={vehicleName(v)} className="mx-auto my-3 h-28 w-full rounded-xl" />
      <p className="font-bold text-navy">{vehicleName(v)}</p>
      <p className="text-sm text-muted-foreground">{[v.color, VEHICLE_LABEL[fromDbVehicleType(v.vehicle_type)]].filter(Boolean).join(" · ")}</p>
      <p className="mt-1 truncate text-sm text-muted-foreground">
        {drivers.length ? `Driver${drivers.length > 1 ? "s" : ""}: ${drivers.map((d) => d.full_name || d.phone).join(", ")}` : "No driver assigned"}
      </p>

      <label className="mt-3 flex items-center justify-between rounded-xl bg-secondary px-3 py-2 text-sm">
        <span className="font-semibold text-navy">{v.is_active ? "Switched on" : "Switched off"}</span>
        <Switch checked={v.is_active} disabled={toggle.isPending} onCheckedChange={(on) => toggle.mutate(on)} aria-label={`Switch ${v.plate_number} on or off`} />
      </label>
      {v.verification_status !== "verified" && (
        <p className="mt-2 text-xs text-muted-foreground">{v.verification_status === "rejected" ? "Verification was rejected — check the details and contact DZ support." : "Drivers can take trips in this vehicle once DZ verifies it."}</p>
      )}

      <div className="mt-3 flex justify-between border-t pt-3 text-sm">
        <span className="text-muted-foreground">This month: {month?.trips ?? 0} trips</span>
        <span className="font-bold text-navy">{formatNaira(month?.total ?? 0)}</span>
      </div>
      <p className="text-xs text-muted-foreground">All time: {all?.trips ?? 0} trips · {formatNaira(all?.total ?? 0)}</p>

      <div className="mt-auto flex flex-wrap gap-2 pt-3">
        <DriversDialog vehicle={v} drivers={drivers} />
        <VehicleDialog ownerId={ownerId} vehicle={v} trigger={<Button variant="outline" size="sm"><Pencil /> Edit</Button>} />
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-destructive" aria-label={`Delete ${v.plate_number}`}><Trash2 /></Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="rounded-3xl">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {v.plate_number}?</AlertDialogTitle>
              <AlertDialogDescription>This removes the vehicle and its driver assignments. Vehicles with trips on record can't be deleted — switch them off instead.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => remove.mutate()}>Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </article>
  );
}

function VehicleDialog({ ownerId, vehicle, trigger }: { ownerId: string; vehicle?: FleetVehicle | undefined; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-navy">{vehicle ? "Edit vehicle" : "Add a vehicle"}</DialogTitle>
          <DialogDescription>{vehicle ? "Changing the plate number or vehicle type sends it back for verification." : "New vehicles are checked by DZ before drivers can take trips in them."}</DialogDescription>
        </DialogHeader>
        {open && <VehicleForm ownerId={ownerId} vehicle={vehicle} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function VehicleForm({ ownerId, vehicle, onDone }: { ownerId: string; vehicle?: FleetVehicle | undefined; onDone: () => void }) {
  const qc = useQueryClient();
  const [type, setType] = useState<VehicleType>(vehicle ? fromDbVehicleType(vehicle.vehicle_type) : "car");
  const [make, setMake] = useState(vehicle?.make ?? "");
  const [model, setModel] = useState(vehicle?.model ?? "");
  const [year, setYear] = useState(vehicle?.year ? String(vehicle.year) : "");
  const [color, setColor] = useState(vehicle?.color ?? "");
  const [plate, setPlate] = useState(vehicle?.plate_number ?? "");
  const [description, setDescription] = useState(vehicle?.description ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file) { setPreview(null); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const save = useMutation({
    mutationFn: async () => {
      const problem = validateVehicle({ type, make, model, year, color, plate, description });
      if (problem) throw new Error(problem);
      if (file) { const pe = photoError(file); if (pe) throw new Error(pe); }
      const row = {
        vehicle_type: toDbVehicleType(type),
        make: make.trim(),
        model: model.trim(),
        year: year.trim() ? Number(year) : null,
        color: color.trim() || null,
        plate_number: normalizePlate(plate),
        description: description.trim() || null,
      };
      let id = vehicle?.id;
      if (vehicle) {
        const { error } = await supabase.from("vehicles").update(row).eq("id", vehicle.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("vehicles").insert({ ...row, owner_id: ownerId }).select("id").single();
        if (error) throw error;
        id = data.id;
      }
      if (file && id) {
        const path = photoPath(ownerId, id, file.type);
        const up = await supabase.storage.from(VEHICLE_PHOTO_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
        if (up.error) throw new Error(`Vehicle saved, but the photo didn't upload: ${up.error.message}`);
        const { error } = await supabase.from("vehicles").update({ image_url: path }).eq("id", id);
        if (error) throw new Error(`Vehicle saved, but the photo couldn't be attached: ${error.message}`);
        if (vehicle?.image_url) await supabase.storage.from(VEHICLE_PHOTO_BUCKET).remove([vehicle.image_url]);
      }
    },
    onSuccess: () => {
      toast.success(vehicle ? "Vehicle updated" : `${normalizePlate(plate)} added to your fleet`);
      onDone();
    },
    onError: (e) => {
      const code = (e as DbError)?.code;
      toast.error(code === "23505" ? "This plate number is already registered on DZ" : errMsg(e));
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ["owner", "vehicles"] });
      void qc.invalidateQueries({ queryKey: ["vehicle-photo"] });
    },
  });

  const submit = (e: FormEvent) => { e.preventDefault(); save.mutate(); };

  return (
    <form className="space-y-4" onSubmit={submit}>
      <div className="grid grid-cols-3 gap-2">
        {(["car", "keke", "bike"] as VehicleType[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setType(t)}
            aria-pressed={type === t}
            className={cn("rounded-2xl border-2 p-2 text-center text-sm font-semibold", type === t ? "border-orange bg-orange-soft/60 text-navy" : "border-transparent bg-secondary text-muted-foreground")}
          >
            <img src={VEHICLE_IMAGE[t]} alt="" width={1024} height={768} className="mx-auto h-10 w-auto object-contain" />
            {VEHICLE_LABEL[t]}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5"><Label htmlFor="v-make">Make</Label><Input id="v-make" value={make} onChange={(e) => setMake(e.target.value)} placeholder="e.g. Toyota" className="h-11 rounded-xl" /></div>
        <div className="space-y-1.5"><Label htmlFor="v-model">Model</Label><Input id="v-model" value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g. Camry" className="h-11 rounded-xl" /></div>
        <div className="space-y-1.5"><Label htmlFor="v-year">Year</Label><Input id="v-year" inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="e.g. 2018" className="h-11 rounded-xl" /></div>
        <div className="space-y-1.5"><Label htmlFor="v-color">Colour</Label><Input id="v-color" value={color} onChange={(e) => setColor(e.target.value)} placeholder="e.g. Silver" className="h-11 rounded-xl" /></div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="v-plate">Plate number</Label>
        <Input id="v-plate" value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="e.g. LSD 123 AB" className="h-11 rounded-xl uppercase" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="v-desc">Notes (optional)</Label>
        <Textarea id="v-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Air-conditioned, 4 seats" className="rounded-xl" rows={2} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="v-photo">Photo (optional)</Label>
        <label htmlFor="v-photo" className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed p-3 transition-colors hover:border-orange">
          {preview ? (
            <img src={preview} alt="Selected vehicle" className="h-16 w-20 rounded-lg object-cover" />
          ) : vehicle ? (
            <VehiclePhoto path={vehicle.image_url} type={vehicle.vehicle_type} className="h-16 w-20 rounded-lg" />
          ) : (
            <span className="grid h-16 w-20 place-items-center rounded-lg bg-secondary"><ImagePlus className="size-6 text-muted-foreground" /></span>
          )}
          <span className="text-sm">
            <span className="font-semibold text-navy">{file ? file.name : vehicle?.image_url ? "Change photo" : "Choose a photo"}</span>
            <span className="block text-xs text-muted-foreground">JPG, PNG or WebP, up to 5 MB</span>
          </span>
        </label>
        <input
          id="v-photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            if (f) { const pe = photoError(f); if (pe) { toast.error(pe); e.target.value = ""; return; } }
            setFile(f);
          }}
        />
      </div>
      <Button type="submit" variant="hero" size="lg" className="w-full" disabled={save.isPending}>
        {save.isPending && <Loader2 className="animate-spin" />} {vehicle ? "Save changes" : "Add to fleet"}
      </Button>
    </form>
  );
}

function DriversDialog({ vehicle, drivers }: { vehicle: FleetVehicle; drivers: AssignedDriver[] }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [found, setFound] = useState<{ id: string; full_name: string } | null>(null);
  const [notFound, setNotFound] = useState(false);

  const reset = () => { setPhone(""); setFound(null); setNotFound(false); };
  const refresh = () => void qc.invalidateQueries({ queryKey: ["owner", "vehicles"] });

  const find = useMutation({
    mutationFn: async () => {
      if (!isValidPhone(phone)) throw new Error("Please enter the driver's Nigerian phone number, e.g. 0803 123 4567");
      const { data, error } = await supabase.rpc("find_driver_by_phone", { _phone: phone });
      if (error) throw error;
      return data?.[0] ?? null;
    },
    onSuccess: (d) => { setFound(d); setNotFound(!d); },
    onError: (e) => toast.error(errMsg(e)),
  });

  const assign = useMutation({
    mutationFn: async (driverId: string) => {
      const { error } = await supabase.from("driver_assignments").insert({ vehicle_id: vehicle.id, driver_id: driverId });
      if (error) {
        if ((error as DbError).code === "23505") throw new Error("This driver is already assigned to this vehicle");
        throw error;
      }
    },
    onSuccess: () => { toast.success(`${found?.full_name || "Driver"} assigned to ${vehicle.plate_number}`); reset(); },
    onError: (e) => toast.error(errMsg(e)),
    onSettled: refresh,
  });

  const unassign = useMutation({
    mutationFn: async (assignmentId: string) => {
      const { error } = await supabase.from("driver_assignments").delete().eq("id", assignmentId);
      if (error) throw error;
    },
    onSuccess: () => toast.success("Driver removed from this vehicle"),
    onError: (e) => toast.error(errMsg(e)),
    onSettled: refresh,
  });

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
      <DialogTrigger asChild>
        <Button variant="soft" size="sm"><Users /> Drivers ({drivers.length})</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-navy">Drivers for {vehicle.plate_number}</DialogTitle>
          <DialogDescription>Drivers must first sign up on DZ as a driver. Find them by the phone number on their account.</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {vehicle.driver_assignments.length === 0 ? (
            <p className="rounded-2xl bg-secondary p-4 text-center text-sm text-muted-foreground">No drivers assigned yet.</p>
          ) : (
            vehicle.driver_assignments.map((a) => (
              <div key={a.id} className="flex items-center gap-3 rounded-2xl border p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-navy">{a.driver?.full_name || "Driver"}</p>
                  {a.driver?.phone && <a href={`tel:${a.driver.phone}`} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-navy"><Phone className="size-3" /> {a.driver.phone}</a>}
                </div>
                {a.driver && <VerificationBadge status={a.driver.verification_status} />}
                <Button variant="ghost" size="sm" className="text-destructive" disabled={unassign.isPending} onClick={() => unassign.mutate(a.id)} aria-label="Remove driver"><UserMinus /></Button>
              </div>
            ))
          )}
        </div>

        <form className="space-y-3 border-t pt-4" onSubmit={(e) => { e.preventDefault(); find.mutate(); }}>
          <Label htmlFor={`find-${vehicle.id}`}>Add a driver by phone number</Label>
          <div className="flex gap-2">
            <Input id={`find-${vehicle.id}`} type="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setFound(null); setNotFound(false); }} placeholder="0803 123 4567" className="h-11 rounded-xl" />
            <Button type="submit" variant="outline" size="lg" disabled={find.isPending}>{find.isPending ? <Loader2 className="animate-spin" /> : <Search />} Find</Button>
          </div>
          {notFound && <p className="text-sm text-muted-foreground">No driver account uses that number. Ask the driver to sign up as a driver with this phone number first.</p>}
          {found && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-orange bg-orange-soft/40 p-3">
              <p className="font-semibold text-navy">{found.full_name || "Driver"}</p>
              <Button type="button" variant="hero" size="sm" disabled={assign.isPending} onClick={() => assign.mutate(found.id)}>
                {assign.isPending ? <Loader2 className="animate-spin" /> : <UserPlus />} Assign
              </Button>
            </div>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
