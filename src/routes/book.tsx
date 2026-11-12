import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeftRight,
  Banknote,
  Check,
  Clock,
  CreditCard,
  Landmark,
  Loader2,
  MessageCircle,
  Phone,
  Route as RouteIcon,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import { SiteHeader } from "@/components/dz/SiteHeader";
import { MapPreview } from "@/components/dz/MapPreview";
import { VEHICLE_IMAGE } from "@/components/dz/vehicle-images";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  FARE_RULES,
  VEHICLE_LABEL,
  calculateFare,
  estimateDistanceKm,
  estimateMinutes,
  formatNaira,
  type VehicleType,
} from "@/lib/fare";
import { NIGERIA_STATES, placesFor, type NigeriaState } from "@/lib/nigeria";
import { cn } from "@/lib/utils";

type BookSearch = { state?: NigeriaState | undefined; from?: string | undefined; to?: string | undefined; type?: VehicleType | undefined };

export const Route = createFileRoute("/book")({
  validateSearch: (s: Record<string, unknown>): BookSearch => ({
    state: NIGERIA_STATES.includes(s["state"] as NigeriaState) ? (s["state"] as NigeriaState) : undefined,
    from: typeof s["from"] === "string" ? s["from"] : undefined,
    to: typeof s["to"] === "string" ? s["to"] : undefined,
    type: s["type"] === "car" || s["type"] === "keke" || s["type"] === "bike" ? s["type"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Book a ride — DZ Transportations" },
      { name: "description", content: "Book a car, keke or motorcycle anywhere in Nigeria. See your price by distance and pay cash or online." },
      { property: "og:title", content: "Book a car, keke or motorcycle — DZ Transportations" },
      { property: "og:description", content: "Instant prices by distance across all 36 states and the FCT." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BookPage,
});

type Payment = "cash" | "card" | "transfer";
const PAYMENTS: { id: Payment; label: string; icon: typeof Banknote }[] = [
  { id: "cash", label: "Cash", icon: Banknote },
  { id: "card", label: "Card", icon: CreditCard },
  { id: "transfer", label: "Transfer", icon: Landmark },
];

const DRIVERS: Record<VehicleType, { name: string; vehicle: string; plate: string; rating: number; trips: number }> = {
  car: { name: "Emeka Nwosu", vehicle: "White Toyota Corolla", plate: "LSD 482 KJ", rating: 4.92, trips: 1284 },
  keke: { name: "Chinedu Eze", vehicle: "Navy TVS King Keke", plate: "ENU 213 AB", rating: 4.88, trips: 2310 },
  bike: { name: "Kunle Ade", vehicle: "Qlink Motorcycle", plate: "LSR 128 MN", rating: 4.85, trips: 1876 },
};

function BookPage() {
  const search = Route.useSearch();
  const [state, setState] = useState<NigeriaState>(search.state ?? "Lagos");
  const [from, setFrom] = useState(search.from ?? "");
  const [to, setTo] = useState(search.to ?? "");
  const [type, setType] = useState<VehicleType>(search.type ?? "car");
  const [payment, setPayment] = useState<Payment>("cash");
  const [step, setStep] = useState<"plan" | "searching" | "confirmed">("plan");

  const distance = useMemo(() => estimateDistanceKm(from, to), [from, to]);
  const ready = distance > 0;
  const places = placesFor(state);
  const fare = calculateFare(type, distance);

  useEffect(() => {
    if (step !== "searching") return;
    const t = setTimeout(() => setStep("confirmed"), 2200);
    return () => clearTimeout(t);
  }, [step]);

  return (
    <div className="min-h-screen bg-muted/50">
      <SiteHeader />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:py-10">
        {/* map — top on mobile, right on desktop */}
        <div className="min-w-0 lg:order-2">
          <div className="lg:sticky lg:top-24">
            <MapPreview
              from={from || undefined}
              to={to || undefined}
              animate={step !== "plan"}
              className="h-56 shadow-soft sm:h-72 lg:h-[calc(100vh-8rem)]"
            />
          </div>
        </div>

        <div className="min-w-0 lg:order-1">
          {step === "plan" && (
            <div className="space-y-5 animate-rise">
              <div>
                <h1 className="text-3xl font-bold text-navy sm:text-4xl">Book a ride</h1>
                <p className="mt-1 text-muted-foreground">Prices are worked out by distance — no haggling.</p>
              </div>

              <section className="rounded-3xl border bg-card p-5 shadow-soft">
                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">State</label>
                <Select value={state} onValueChange={(v) => setState(v as NigeriaState)}>
                  <SelectTrigger className="mt-2 h-12 rounded-xl" aria-label="State"><SelectValue /></SelectTrigger>
                  <SelectContent className="max-h-72">
                    {NIGERIA_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>

                <div className="relative mt-4 space-y-3">
                  <div className="absolute bottom-6 left-[1.05rem] top-6 w-px border-l-2 border-dashed border-border" />
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 size-3 -translate-y-1/2 rounded-full border-[3px] border-navy bg-card" />
                    <Input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Pickup location" aria-label="Pickup location" className="h-12 rounded-xl pl-10" />
                  </div>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 size-3 -translate-y-1/2 rounded-sm bg-orange" />
                    <Input value={to} onChange={(e) => setTo(e.target.value)} placeholder="Where to?" aria-label="Destination" className="h-12 rounded-xl pl-10 pr-12" />
                    <button
                      type="button"
                      onClick={() => { setFrom(to); setTo(from); }}
                      className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg bg-secondary text-navy"
                      aria-label="Swap pickup and destination"
                    >
                      <ArrowLeftRight className="size-4" />
                    </button>
                  </div>
                </div>

                <p className="mt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">Popular in {state}</p>
                <div className="mt-2 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
                  {places.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => (!from ? setFrom(p) : setTo(p))}
                      className="shrink-0 rounded-full border bg-background px-3 py-1.5 text-sm font-medium text-navy transition-colors hover:border-orange hover:text-orange"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </section>

              <section className="rounded-3xl border bg-card p-5 shadow-soft">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-navy">Choose your ride</h2>
                  {ready && (
                    <span className="flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-navy">
                      <RouteIcon className="size-3.5" /> {distance} km
                    </span>
                  )}
                </div>
                <div className="mt-4 space-y-3" role="radiogroup" aria-label="Vehicle type">
                  {(["car", "keke", "bike"] as VehicleType[]).map((t) => {
                    const active = t === type;
                    return (
                      <button
                        key={t}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setType(t)}
                        className={cn(
                          "flex w-full items-center gap-4 rounded-2xl border-2 p-3 text-left transition-all",
                          active ? "border-orange bg-orange-soft/60" : "border-transparent bg-secondary/60 hover:bg-secondary",
                        )}
                      >
                        <img src={VEHICLE_IMAGE[t]} alt="" width={1024} height={768} className="h-14 w-20 shrink-0 object-contain" />
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-navy">{VEHICLE_LABEL[t]}</p>
                          <p className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1"><Users className="size-3" />{FARE_RULES[t].seats}</span>
                            {ready && <span className="flex items-center gap-1"><Clock className="size-3" />{estimateMinutes(t, distance)} min trip</span>}
                          </p>
                        </div>
                        <p className="font-display text-lg font-bold text-navy">
                          {ready ? formatNaira(calculateFare(t, distance)) : `from ${formatNaira(FARE_RULES[t].minimum)}`}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-3xl border bg-card p-5 shadow-soft">
                <h2 className="text-lg font-bold text-navy">Payment</h2>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {PAYMENTS.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPayment(id)}
                      aria-pressed={payment === id}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-2xl border-2 py-3 text-sm font-semibold transition-all",
                        payment === id ? "border-orange bg-orange-soft/60 text-navy" : "border-transparent bg-secondary/60 text-muted-foreground",
                      )}
                    >
                      <Icon className={cn("size-5", payment === id && "text-orange")} />
                      {label}
                    </button>
                  ))}
                </div>
                {payment !== "cash" && (
                  <p className="mt-3 rounded-xl bg-secondary px-3 py-2 text-xs text-muted-foreground">
                    Online payment is simulated in this preview — no money will be taken.
                  </p>
                )}
              </section>

              <div className="sticky bottom-3 z-10 rounded-3xl bg-gradient-navy p-4 shadow-elevated sm:p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="text-navy-foreground">
                    <p className="text-xs opacity-70">{ready ? `${VEHICLE_LABEL[type]} · ${estimateMinutes(type, distance)} min` : "Enter pickup and destination"}</p>
                    <p className="font-display text-2xl font-bold">{ready ? formatNaira(fare) : "—"}</p>
                  </div>
                  <Button variant="hero" size="xl" disabled={!ready} onClick={() => setStep("searching")}>
                    Book {VEHICLE_LABEL[type]}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {step === "searching" && (
            <div className="grid min-h-[50vh] place-items-center rounded-3xl border bg-card p-8 text-center shadow-soft animate-rise">
              <div>
                <div className="relative mx-auto grid size-24 place-items-center">
                  <span className="absolute inset-0 animate-pulse-ring rounded-full bg-orange/40" />
                  <span className="relative grid size-20 place-items-center rounded-full bg-gradient-orange text-orange-foreground shadow-glow">
                    <Loader2 className="size-8 animate-spin" />
                  </span>
                </div>
                <h2 className="mt-6 text-2xl font-bold text-navy">Finding a {VEHICLE_LABEL[type].toLowerCase()} near you…</h2>
                <p className="mt-2 text-muted-foreground">Matching you with the closest verified driver in {state}.</p>
                <Button variant="ghost" className="mt-6" onClick={() => setStep("plan")}>Cancel</Button>
              </div>
            </div>
          )}

          {step === "confirmed" && (
            <Confirmed
              type={type}
              from={from}
              to={to}
              fare={fare}
              distance={distance}
              payment={payment}
              onCancel={() => { setStep("plan"); toast("Ride cancelled", { description: "No charge was made." }); }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function Confirmed({
  type, from, to, fare, distance, payment, onCancel,
}: {
  type: VehicleType; from: string; to: string; fare: number; distance: number; payment: Payment; onCancel: () => void;
}) {
  const d = DRIVERS[type];
  const [eta, setEta] = useState(4);
  useEffect(() => {
    const i = setInterval(() => setEta((e) => Math.max(1, e - 1)), 6000);
    return () => clearInterval(i);
  }, []);
  return (
    <div className="space-y-5 animate-rise">
      <div className="flex items-center gap-3 rounded-3xl bg-success/10 p-4 text-success">
        <span className="grid size-10 place-items-center rounded-full bg-success text-success-foreground"><Check className="size-5" /></span>
        <div>
          <p className="font-bold">Driver on the way</p>
          <p className="text-sm opacity-80">Arriving in about {eta} min</p>
        </div>
      </div>

      <section className="rounded-3xl border bg-card p-5 shadow-soft">
        <div className="flex items-center gap-4">
          <span className="grid size-14 place-items-center rounded-2xl bg-gradient-navy font-display text-lg font-bold text-navy-foreground">
            {d.name.split(" ").map((p) => p[0]).join("")}
          </span>
          <div className="flex-1">
            <p className="font-display text-xl font-bold text-navy">{d.name}</p>
            <p className="flex items-center gap-1 text-sm text-muted-foreground">
              <Star className="size-4 fill-orange text-orange" /> {d.rating} · {d.trips.toLocaleString()} trips
            </p>
          </div>
          <img src={VEHICLE_IMAGE[type]} alt="" width={1024} height={768} className="h-14 w-20 object-contain" />
        </div>
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-secondary px-4 py-3">
          <span className="text-sm text-muted-foreground">{d.vehicle}</span>
          <span className="rounded-lg bg-navy px-2.5 py-1 font-mono text-sm font-bold tracking-wider text-navy-foreground">{d.plate}</span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button variant="soft" size="lg" onClick={() => toast("Calling driver…", { description: "Calls are simulated in this preview." })}><Phone /> Call</Button>
          <Button variant="soft" size="lg" onClick={() => toast("Chat opened", { description: "Messaging is simulated in this preview." })}><MessageCircle /> Message</Button>
        </div>
      </section>

      <section className="rounded-3xl border bg-card p-5 shadow-soft">
        <h2 className="text-lg font-bold text-navy">Trip summary</h2>
        <div className="mt-3 space-y-3 text-sm">
          <div className="flex gap-3"><span className="mt-1 size-2.5 rounded-full bg-navy" /><span className="font-semibold text-navy">{from}</span></div>
          <div className="flex gap-3"><span className="mt-1 size-2.5 rounded-sm bg-orange" /><span className="font-semibold text-navy">{to}</span></div>
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-2 border-t pt-4 text-center">
          <div><dt className="text-xs text-muted-foreground">Distance</dt><dd className="font-bold text-navy">{distance} km</dd></div>
          <div><dt className="text-xs text-muted-foreground">Payment</dt><dd className="font-bold capitalize text-navy">{payment}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Fare</dt><dd className="font-bold text-orange">{formatNaira(fare)}</dd></div>
        </dl>
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-secondary px-3 py-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 text-success" /> Share your trip with family from the rider dashboard.
        </p>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" size="lg" onClick={onCancel}>Cancel ride</Button>
        <Button asChild variant="navy" size="lg"><Link to="/customer">My dashboard</Link></Button>
      </div>
    </div>
  );
}
