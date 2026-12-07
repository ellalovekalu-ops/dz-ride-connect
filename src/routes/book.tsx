import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeftRight,
  Banknote,
  Clock,
  CreditCard,
  Landmark,
  LocateFixed,
  Loader2,
  Route as RouteIcon,
  Users,
} from "lucide-react";
import { SiteHeader } from "@/components/dz/SiteHeader";
import { LiveMap, type MapPlace } from "@/components/dz/LiveMap";
import { PlaceInput } from "@/components/dz/PlaceInput";
import { useServerFn } from "@tanstack/react-start";
import { addressAt, roadRoute } from "@/lib/geo/maps.functions";
import type { LatLng } from "@/lib/geo/polyline";
import { VEHICLE_IMAGE } from "@/components/dz/vehicle-images";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  FARE_RULES,
  VEHICLE_LABEL,
  calculateFare,
  formatNaira,
  type VehicleType,
} from "@/lib/fare";
import { NIGERIA_STATES, type NigeriaState } from "@/lib/nigeria";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useProfile } from "@/hooks/use-auth";
import { toDbVehicleType } from "@/lib/trips";
import { fareRatesQuery } from "@/lib/fare-rates";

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

function BookPage() {
  const search = Route.useSearch();
  const [state, setState] = useState<NigeriaState>(search.state ?? "Lagos");
  const [from, setFrom] = useState(search.from ?? "");
  const [to, setTo] = useState(search.to ?? "");
  const [type, setType] = useState<VehicleType>(search.type ?? "car");
  const [payment, setPayment] = useState<Payment>("cash");
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, ready: authReady } = useAuth();
  const profile = useProfile();
  const rates = useQuery(fareRatesQuery);
  const perKm = rates.data ?? { car: FARE_RULES.car.perKm, keke: FARE_RULES.keke.perKm, bike: FARE_RULES.bike.perKm };

  const [pickup, setPickup] = useState<MapPlace | null>(null);
  const [destination, setDestination] = useState<MapPlace | null>(null);
  const [gps, setGps] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const routeFn = useServerFn(roadRoute);
  const reverse = useServerFn(addressAt);
  const route = useQuery({
    queryKey: ["road-route", pickup?.lat, pickup?.lng, destination?.lat, destination?.lng],
    enabled: !!user && !!pickup && !!destination,
    staleTime: 60000, retry: false, refetchOnWindowFocus: false,
    queryFn: async () => {
      if (!pickup || !destination) throw new Error("Choose pickup and destination");
      return routeFn({ data: { from: pickup, to: destination, mode: "DRIVE" } });
    },
  });
  const road = route.data?.found ? route.data : null;
  const distance = road ? road.distanceMeters / 1000 : 0;
  const minutes = road ? Math.ceil(road.durationSeconds / 60) : 0;
  const ready = !!road && distance > 0 && !route.isFetching && !!rates.data;
  const fare = calculateFare(type, distance, rates.data);
  const movePickup = useCallback((p: LatLng) => {
    const label = `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`;
    setPickup({ ...p, label }); setFrom(label);
    void reverse({ data: p }).then((a) => {
      setPickup((old) => {
        if (old?.lat !== p.lat || old.lng !== p.lng) return old;
        setFrom(a.label); return { ...p, label: a.label };
      });
    }).catch(() => {});
  }, [reverse]);
  const locate = () => {
    if (!navigator.geolocation) { setLocationError("Location isn't supported on this device."); return; }
    setLocating(true); setLocationError(null);
    navigator.geolocation.getCurrentPosition((position) => {
      const p = { lat: position.coords.latitude, lng: position.coords.longitude };
      setGps(p); movePickup(p); setLocating(false);
    }, (e) => {
      setLocating(false);
      setLocationError(e.code === 1 ? "Location permission was denied. You can still choose a pickup address." : "Couldn't get your location. Please choose a pickup address.");
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  };

  const book = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Please sign in first");
      if (!ready || !pickup || !destination) throw new Error("Choose locations and wait for a road route first");
      const { data, error } = await supabase
        .from("bookings")
        .insert({
          customer_id: user.id,
          pickup_location: pickup.label,
          destination: destination.label,
          pickup_lat: pickup.lat, pickup_lng: pickup.lng,
          destination_lat: destination.lat, destination_lng: destination.lng,
          vehicle_type: toDbVehicleType(type),
          payment_method: payment,
          distance_km: distance,
          fare,
        })
        .select("id")
        .single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: (id) => {
      void qc.invalidateQueries({ queryKey: ["bookings"] });
      toast.success("Ride requested — finding you a driver");
      void navigate({ to: "/ride/$rideId", params: { rideId: id } });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not book your ride"),
  });

  const role = profile.data?.role;
  const signedIn = authReady && !!user;
  const canBook = signedIn && role === "customer";

  return (
    <div className="min-h-screen bg-muted/50">
      <SiteHeader />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:py-10">
        {/* map — top on mobile, right on desktop */}
        <div className="min-w-0 lg:order-2">
          <div className="lg:sticky lg:top-24">
            <LiveMap
              pickup={pickup} destination={destination} current={gps}
              polyline={road?.polyline} onPickupChange={canBook ? movePickup : undefined}
              className="h-56 shadow-soft sm:h-72 lg:h-[calc(100vh-8rem)]"
            />
          </div>
        </div>

        <div className="min-w-0 lg:order-1">
          {(
            <div className="space-y-5 animate-rise">
              <div>
                <h1 className="text-3xl font-bold text-navy sm:text-4xl">Book a ride</h1>
                <p className="mt-1 text-muted-foreground">Your pickup, destination and road route.</p>
              </div>

              <section className="rounded-3xl border bg-card p-5 shadow-soft">
                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">State</label>
                <Select value={state} onValueChange={(v) => setState(v as NigeriaState)}>
                  <SelectTrigger className="mt-2 h-12 rounded-xl" aria-label="State"><SelectValue /></SelectTrigger>
                  <SelectContent className="max-h-72">
                    {NIGERIA_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>

                <div className="mt-4 space-y-3">
                  <PlaceInput label="Pickup location" value={pickup} text={from} onText={setFrom} onSelect={setPickup} near={gps} disabled={!signedIn} />
                  <PlaceInput label="Destination" value={destination} text={to} onText={setTo} onSelect={setDestination} near={pickup ?? gps} disabled={!signedIn} />
                  <div className="flex items-center justify-between gap-2">
                    <Button variant="soft" disabled={!signedIn || locating} onClick={locate}>{locating ? <Loader2 className="animate-spin" /> : <LocateFixed />} Use my location</Button>
                    <Button variant="outline" size="icon" aria-label="Swap pickup and destination" onClick={() => { setFrom(to); setTo(from); setPickup(destination); setDestination(pickup); }}><ArrowLeftRight /></Button>
                  </div>
                  {locationError && <p role="alert" className="text-xs text-destructive">{locationError}</p>}
                  {!signedIn && <p className="text-xs text-muted-foreground">Sign in to choose locations and calculate your route.</p>}
                  {route.isFetching && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Finding a road route…</p>}
                  {route.error && <p role="alert" className="text-sm text-destructive">{route.error.message}</p>}
                  {route.data && !route.data.found && <p className="text-sm text-destructive">No road route found between these locations.</p>}
                  {road && <p className="text-sm text-muted-foreground">{distance.toFixed(1)} km · {minutes} min · road route</p>}
                </div>
              </section>

              <section className="rounded-3xl border bg-card p-5 shadow-soft">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-navy">Choose your ride</h2>
                  {ready && (
                    <span className="flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-navy">
                      <RouteIcon className="size-3.5" /> {distance.toFixed(1)} km
                    </span>
                  )}
                </div>
                <div className="mt-4 space-y-3" role="radiogroup" aria-label="Vehicle type">
                  {(["car", "keke", "bike"] as VehicleType[]).map((t) => {
                    const active = t === type;
                    return (
                      <Button variant="ghost"
                        key={t}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setType(t)}
                        className={cn(
                          "h-auto flex w-full items-center gap-4 whitespace-normal rounded-2xl border-2 p-3 text-left transition-all",
                          active ? "border-orange bg-orange-soft/60" : "border-transparent bg-secondary/60 hover:bg-secondary",
                        )}
                      >
                        <img src={VEHICLE_IMAGE[t]} alt="" width={1024} height={768} className="h-14 w-20 shrink-0 object-contain" />
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-navy">{VEHICLE_LABEL[t]}</p>
                          <p className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1"><Users className="size-3" />{FARE_RULES[t].seats}</span>
                            {ready && <span className="flex items-center gap-1"><Clock className="size-3" />{minutes} min trip</span>}
                          </p>
                        </div>
                        <p className="font-display text-lg font-bold text-navy">
                          {ready ? formatNaira(calculateFare(t, distance, rates.data)) : "—"}
                        </p>
                      </Button>
                    );
                  })}
                </div>
              </section>

              <p className="text-xs text-muted-foreground">Per kilometre: Car {formatNaira(perKm.car)} · Keke {formatNaira(perKm.keke)} · Motorcycle {formatNaira(perKm.bike)}. No starting charge or minimum fare. Motorcycle-specific routes are not enabled.</p>
              {rates.error && <p role="alert" className="text-sm text-destructive">Couldn't load current fares. Please refresh.</p>}
              <section className="rounded-3xl border bg-card p-5 shadow-soft">
                <h2 className="text-lg font-bold text-navy">Payment</h2>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {PAYMENTS.map(({ id, label, icon: Icon }) => (
                    <Button variant="ghost"
                      key={id}
                      type="button"
                      onClick={() => setPayment(id)}
                      aria-pressed={payment === id}
                      className={cn(
                        "h-auto flex flex-col items-center gap-1.5 rounded-2xl border-2 py-3 text-sm font-semibold transition-all",
                        payment === id ? "border-orange bg-orange-soft/60 text-navy" : "border-transparent bg-secondary/60 text-muted-foreground",
                      )}
                    >
                      <Icon className={cn("size-5", payment === id && "text-orange")} />
                      {label}
                    </Button>
                  ))}
                </div>
                {payment !== "cash" && (
                  <p className="mt-3 rounded-xl bg-secondary px-3 py-2 text-xs text-muted-foreground">
                    Online checkout is not available yet. No online payment has been collected.
                  </p>
                )}
              </section>

              <div className="sticky bottom-3 z-10 rounded-3xl bg-gradient-navy p-4 shadow-elevated sm:p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="text-navy-foreground">
                    <p className="text-xs opacity-70">{ready ? `${VEHICLE_LABEL[type]} · ${minutes} min` : "Enter pickup and destination"}</p>
                    <p className="font-display text-2xl font-bold">{ready ? formatNaira(fare) : "—"}</p>
                  </div>
                  {signedIn && !canBook && role ? (
                    <p className="max-w-[12rem] text-right text-xs text-navy-foreground/80">Only rider accounts can book rides.</p>
                  ) : !signedIn ? (
                    <Button asChild variant="hero" size="xl">
                      <Link to="/auth" search={{ redirect: "/book" }}>Sign in to book</Link>
                    </Button>
                  ) : (
                    <Button variant="hero" size="xl" disabled={!ready || payment !== "cash" || book.isPending || profile.isLoading} onClick={() => book.mutate()}>
                      {book.isPending && <Loader2 className="animate-spin" />}
                      Book {VEHICLE_LABEL[type]}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
