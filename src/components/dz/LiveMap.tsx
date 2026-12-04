import { useEffect, useRef, useState } from "react";
import { Loader2, MapPin } from "lucide-react";
import { loadGoogleMaps } from "@/lib/geo/google-loader";
import { decodePolyline, type LatLng } from "@/lib/geo/polyline";
import { cn } from "@/lib/utils";

export type MapPlace = LatLng & { label: string };
export function LiveMap({ pickup, destination, current, driver, polyline, onPickupChange, className }: {
  pickup?: MapPlace | null | undefined; destination?: MapPlace | null | undefined;
  current?: LatLng | null | undefined; driver?: LatLng | null | undefined;
  polyline?: string | null | undefined; onPickupChange?: ((p: LatLng) => void) | undefined; className?: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const change = useRef(onPickupChange); change.current = onPickupChange;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    loadGoogleMaps().then((g) => {
      if (!active || !el.current) return;
      map.current = new g.Map(el.current, {
        center: { lat: 9.08, lng: 8.67 }, zoom: 6,
        clickableIcons: false, mapTypeControl: false, streetViewControl: false,
        fullscreenControl: true, gestureHandling: "cooperative",
        internalUsageAttributionIds: ["gmp_lovable_agentskills_v1"],
      });
      map.current.addListener("click", (e: google.maps.MapMouseEvent) => { if (e.latLng) change.current?.(e.latLng.toJSON()); });
      setReady(true);
    }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : "Map unavailable"); });
    return () => { active = false; if (map.current) google.maps.event.clearInstanceListeners(map.current); map.current = null; };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    const g = google.maps;
    const markers: google.maps.Marker[] = [];
    const bounds = new g.LatLngBounds();
    for (const [point, title, label] of [[pickup, "Pickup", "P"], [destination, "Destination", "D"], [current, "Your current location", "You"], [driver, "Driver", "Car"]] as const) {
      if (!point) continue;
      const marker = new g.Marker({ map: m, position: point, title, label, draggable: title === "Pickup" && !!onPickupChange });
      if (title === "Pickup" && onPickupChange) marker.addListener("dragend", (e: google.maps.MapMouseEvent) => { if (e.latLng) change.current?.(e.latLng.toJSON()); });
      markers.push(marker); bounds.extend(point);
    }
    const points = polyline ? decodePolyline(polyline) : [];
    for (const p of points) bounds.extend(p);
    const css = getComputedStyle(document.documentElement);
    const line = new g.Polyline({ map: m, path: points, strokeColor: css.getPropertyValue("--orange").trim(), strokeWeight: 5, strokeOpacity: 0.9 });
    if (!bounds.isEmpty()) {
      if (markers.length === 1 && !points.length) { m.setCenter(markers[0]?.getPosition() ?? { lat: 9.08, lng: 8.67 }); m.setZoom(15); }
      else m.fitBounds(bounds, 60);
    }
    return () => { for (const marker of markers) { g.event.clearInstanceListeners(marker); marker.setMap(null); } line.setMap(null); };
  }, [ready, pickup, destination, current, driver, polyline, onPickupChange]);

  return <div className={cn("relative isolate overflow-hidden rounded-3xl bg-secondary", className)}>
    <div ref={el} className="absolute inset-0" aria-label="Google Maps" />
    {!ready && <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-muted-foreground">
      {error ? <><MapPin className="size-8" /><p className="text-sm">{error}</p></> : <><Loader2 className="size-8 animate-spin text-orange" /><p className="text-sm">Loading map…</p></>}
    </div>}
  </div>;
}
