import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  Banknote,
  Building2,
  CreditCard,
  Landmark,
  MapPin,
  Navigation,
  ShieldCheck,
  Star,
  UserRound,
  Users,
  Zap,
} from "lucide-react";
import hero from "@/assets/hero-street.jpg";
import { SiteHeader } from "@/components/dz/SiteHeader";
import { SiteFooter } from "@/components/dz/SiteFooter";
import { VEHICLE_IMAGE } from "@/components/dz/vehicle-images";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FARE_RULES, VEHICLE_LABEL, formatNaira, type VehicleType } from "@/lib/fare";
import { NIGERIA_STATES, type NigeriaState } from "@/lib/nigeria";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DZ Transportations — Book cars, keke & motorcycles in Nigeria" },
      { name: "description", content: "Book a car, keke or motorcycle in minutes across all 36 states and the FCT. Pay cash or online." },
      { property: "og:title", content: "DZ Transportations — Ride across Naija" },
      { property: "og:description", content: "Cars, keke and motorcycles on demand in every Nigerian state. Fair prices by distance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const VEHICLES: { type: VehicleType; blurb: string }[] = [
  { type: "car", blurb: "Air-conditioned comfort for work, airport runs and family trips." },
  { type: "keke", blurb: "Affordable everyday rides through busy streets and short routes." },
  { type: "bike", blurb: "Beat the go-slow. Fastest way to get across town, helmet included." },
];

function Index() {
  const navigate = useNavigate();
  const [state, setState] = useState<NigeriaState>("Lagos");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  return (
    <div className="min-h-screen bg-background">
      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-navy-deep">
        <img src={hero} alt="Car, keke and motorcycle on a Lagos road at sunset" width={1600} height={1008} className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-hero-overlay" />
        <SiteHeader overlay />
        <div className="mx-auto grid max-w-7xl items-end gap-10 px-4 pb-14 pt-32 sm:px-6 md:pt-40 lg:grid-cols-[1.15fr_1fr] lg:pb-24">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-navy-foreground/20 bg-navy-foreground/10 px-3 py-1.5 text-xs font-semibold text-navy-foreground backdrop-blur">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-pulse-ring rounded-full bg-orange" />
                <span className="relative inline-flex size-2 rounded-full bg-orange" />
              </span>
              Now riding in all 36 states + FCT
            </span>
            <h1 className="mt-5 text-5xl font-extrabold leading-[0.95] text-navy-foreground sm:text-6xl lg:text-7xl">
              Move across Naija, <span className="text-orange">your way.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-navy-foreground/80">
              Book a car, keke or okada in seconds. Clear prices by distance, verified drivers, and pay with cash or online.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-5 text-sm font-semibold text-navy-foreground/85">
              <span className="flex items-center gap-1.5"><Star className="size-4 fill-orange text-orange" /> 4.9 rider rating</span>
              <span className="flex items-center gap-1.5"><ShieldCheck className="size-4 text-orange" /> Verified drivers</span>
              <span className="flex items-center gap-1.5"><Zap className="size-4 text-orange" /> Pickup in ~5 mins</span>
            </div>
          </div>

          {/* quick booking card */}
          <form
            className="rounded-3xl bg-card p-5 shadow-elevated sm:p-6 animate-rise [animation-delay:120ms]"
            onSubmit={(e) => {
              e.preventDefault();
              navigate({ to: "/book", search: { state, from: from || undefined, to: to || undefined } });
            }}
          >
            <h2 className="text-xl font-bold text-navy">Where are you going?</h2>
            <div className="mt-4 space-y-3">
              <Select value={state} onValueChange={(v) => setState(v as NigeriaState)}>
                <SelectTrigger className="h-12 rounded-xl" aria-label="State">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {NIGERIA_STATES.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="relative">
                <span className="absolute left-4 top-1/2 size-2.5 -translate-y-1/2 rounded-full bg-navy" />
                <Input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Pickup location" className="h-12 rounded-xl pl-10" />
              </div>
              <div className="relative">
                <span className="absolute left-4 top-1/2 size-2.5 -translate-y-1/2 rounded-full bg-orange" />
                <Input value={to} onChange={(e) => setTo(e.target.value)} placeholder="Where to?" className="h-12 rounded-xl pl-10" />
              </div>
            </div>
            <Button type="submit" variant="hero" size="xl" className="mt-4 w-full">
              See prices <ArrowRight />
            </Button>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {(["car", "keke", "bike"] as VehicleType[]).map((t) => (
                <div key={t} className="rounded-xl bg-secondary px-2 py-2 text-center">
                  <img src={VEHICLE_IMAGE[t]} alt="" width={1024} height={768} className="mx-auto h-9 w-auto object-contain" />
                  <p className="mt-1 text-xs font-bold text-navy">{VEHICLE_LABEL[t]}</p>
                  <p className="text-[0.7rem] text-muted-foreground">from {formatNaira(FARE_RULES[t].minimum)}</p>
                </div>
              ))}
            </div>
          </form>
        </div>
      </section>

      {/* VEHICLES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-widest text-orange">Choose your ride</p>
          <h2 className="mt-2 text-4xl font-bold text-navy sm:text-5xl">One app. Three ways to move.</h2>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {VEHICLES.map(({ type, blurb }, i) => (
            <Link
              key={type}
              to="/book"
              search={{ type }}
              className="group relative overflow-hidden rounded-3xl border bg-card p-6 shadow-soft transition-all hover:-translate-y-1 hover:shadow-elevated"
            >
              <div className={i === 1 ? "absolute inset-x-0 top-0 h-40 bg-gradient-navy" : "absolute inset-x-0 top-0 h-40 bg-orange-soft"} />
              <img src={VEHICLE_IMAGE[type]} alt={VEHICLE_LABEL[type]} width={1024} height={768} loading="lazy" className="relative mx-auto h-44 w-auto object-contain transition-transform duration-500 group-hover:scale-105" />
              <div className="relative mt-2 flex items-baseline justify-between">
                <h3 className="text-2xl font-bold text-navy">{VEHICLE_LABEL[type]}</h3>
                <span className="text-sm font-semibold text-muted-foreground">
                  <Users className="mr-1 inline size-4" />{FARE_RULES[type].seats}
                </span>
              </div>
              <p className="relative mt-2 text-muted-foreground">{blurb}</p>
              <div className="relative mt-5 flex items-center justify-between border-t pt-4">
                <span className="text-sm text-muted-foreground">
                  {formatNaira(FARE_RULES[type].perKm)}/km · min {formatNaira(FARE_RULES[type].minimum)}
                </span>
                <span className="grid size-9 place-items-center rounded-full bg-orange text-orange-foreground transition-transform group-hover:translate-x-1">
                  <ArrowRight className="size-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS + PAYMENTS */}
      <section className="bg-gradient-navy text-navy-foreground">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-orange">How it works</p>
            <h2 className="mt-2 text-4xl font-bold sm:text-5xl">Booked in three taps.</h2>
            <ol className="mt-10 space-y-6">
              {[
                { icon: MapPin, t: "Set your trip", d: "Pick your state, pickup and destination." },
                { icon: Navigation, t: "Choose car, keke or bike", d: "See the exact price, worked out by distance." },
                { icon: ShieldCheck, t: "Ride & pay your way", d: "Track your driver live. Pay cash, card or transfer." },
              ].map(({ icon: Icon, t, d }, i) => (
                <li key={t} className="flex gap-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-orange text-orange-foreground shadow-glow">
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-orange">STEP {i + 1}</p>
                    <p className="font-display text-xl font-bold">{t}</p>
                    <p className="text-navy-foreground/70">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-3xl border border-navy-foreground/10 bg-navy-foreground/5 p-6 backdrop-blur sm:p-8 bg-road-grid">
            <h3 className="text-2xl font-bold">Pay however you like</h3>
            <p className="mt-2 text-navy-foreground/70">No surprises — the price you see is the price you pay.</p>
            <div className="mt-6 grid gap-3">
              {[
                { icon: Banknote, t: "Cash", d: "Pay your driver at the end of the trip" },
                { icon: CreditCard, t: "Debit card", d: "Verve, Mastercard and Visa" },
                { icon: Landmark, t: "Bank transfer", d: "Instant transfer from any Nigerian bank" },
              ].map(({ icon: Icon, t, d }) => (
                <div key={t} className="flex items-center gap-4 rounded-2xl bg-card p-4 text-card-foreground">
                  <span className="grid size-11 place-items-center rounded-xl bg-orange-soft text-orange"><Icon className="size-5" /></span>
                  <div>
                    <p className="font-bold text-navy">{t}</p>
                    <p className="text-sm text-muted-foreground">{d}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* DASHBOARDS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-widest text-orange">Built for everyone</p>
          <h2 className="mt-2 text-4xl font-bold text-navy sm:text-5xl">Riders, drivers and vehicle owners.</h2>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            { role: "customer" as const, icon: UserRound, t: "Rider", d: "Book trips, follow your ride status and see your history.", tone: "bg-card border" },
            { role: "driver" as const, icon: Navigation, t: "Driver", d: "Accept requests for your vehicle and watch your earnings grow.", tone: "bg-gradient-orange text-orange-foreground" },
            { role: "owner" as const, icon: Building2, t: "Vehicle owner", d: "Register vehicles, assign drivers and track revenue.", tone: "bg-gradient-navy text-navy-foreground" },
          ].map(({ role, icon: Icon, t, d, tone }) => (
            <Link key={role} to="/auth" search={{ mode: "signup", role }} className={`group flex flex-col rounded-3xl p-7 shadow-soft transition-all hover:-translate-y-1 hover:shadow-elevated ${tone}`}>
              <Icon className="size-8" />
              <h3 className="mt-6 text-2xl font-bold">Join as {t.toLowerCase()}</h3>
              <p className="mt-2 opacity-80">{d}</p>
              <span className="mt-6 inline-flex items-center gap-2 font-semibold">
                Create account <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* COVERAGE */}
      <section className="border-y bg-secondary/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="text-3xl font-bold text-navy sm:text-4xl">Every state. Every city.</h2>
            <p className="text-muted-foreground">Abia to Zamfara — 36 states and the FCT.</p>
          </div>
          <div className="mt-8 flex flex-wrap gap-2">
            {NIGERIA_STATES.map((s) => (
              <Link
                key={s}
                to="/book"
                search={{ state: s }}
                className="rounded-full border bg-card px-4 py-2 text-sm font-semibold text-navy transition-colors hover:border-orange hover:bg-orange hover:text-orange-foreground"
              >
                {s}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-orange p-8 text-orange-foreground sm:p-12">
          <div className="relative z-10 max-w-xl">
            <h2 className="text-4xl font-bold sm:text-5xl">Ready when you are.</h2>
            <p className="mt-3 text-lg opacity-90">Your next ride is a few taps away.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild variant="navy" size="xl"><Link to="/book">Book a ride</Link></Button>
              <Button asChild variant="glass" size="xl"><Link to="/auth" search={{ mode: "signup", role: "driver" }}>Become a driver</Link></Button>
            </div>
          </div>
          <img src={VEHICLE_IMAGE.car} alt="" width={1024} height={768} loading="lazy" className="pointer-events-none absolute -bottom-6 -right-10 hidden w-[28rem] animate-float md:block" />
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
