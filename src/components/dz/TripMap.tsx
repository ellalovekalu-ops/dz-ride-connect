import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LiveMap } from "./LiveMap";
import { roadRoute } from "@/lib/geo/maps.functions";
import type { LatLng } from "@/lib/geo/polyline";

type Trip = { pickup_lat: number | null; pickup_lng: number | null; destination_lat: number | null; destination_lng: number | null; pickup_location: string; destination: string };
export function TripMap({ trip, driver, className }: { trip: Trip; driver?: LatLng | null | undefined; className?: string }) {
  const fn = useServerFn(roadRoute);
  const pickup = useMemo(() => trip.pickup_lat != null && trip.pickup_lng != null ? { lat: trip.pickup_lat, lng: trip.pickup_lng, label: trip.pickup_location } : null, [trip.pickup_lat, trip.pickup_lng, trip.pickup_location]);
  const destination = useMemo(() => trip.destination_lat != null && trip.destination_lng != null ? { lat: trip.destination_lat, lng: trip.destination_lng, label: trip.destination } : null, [trip.destination_lat, trip.destination_lng, trip.destination]);
  const route = useQuery({
    queryKey: ["road-route", pickup?.lat, pickup?.lng, destination?.lat, destination?.lng],
    enabled: !!pickup && !!destination, staleTime: 60000, retry: false, refetchOnWindowFocus: false,
    queryFn: () => {
      if (!pickup || !destination) throw new Error("Locations aren't saved for this ride.");
      return fn({ data: { from: pickup, to: destination, mode: "DRIVE" } });
    },
  });
  return <div>
    <LiveMap pickup={pickup} destination={destination} driver={driver} polyline={route.data?.found ? route.data.polyline : null} className={className ?? "h-64"} />
    {!pickup || !destination ? <p className="mt-2 text-xs text-muted-foreground">This older ride has no saved map coordinates.</p> : route.error ? <p className="mt-2 text-xs text-destructive">{route.error.message}</p> : null}
  </div>;
}
