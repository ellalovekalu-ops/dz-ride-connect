import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { LatLng } from "@/lib/geo/polyline";

/** Foreground browser GPS only. Writes are serialized so an offline write wins over an in-flight position. */
export function useDriverGps(driverId: string, enabled: boolean) {
  const [point, setPoint] = useState<LatLng | null>(null);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chain = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => {
    let active = enabled;
    let fix: GeolocationPosition | null = null;
    let lastSent = 0;
    let watch: number | null = null;
    setSharing(false); setPoint(null); setError(null);
    const offline = () => {
      chain.current = chain.current.catch(() => {}).then(async () => {
        const result = await supabase.from("driver_locations").update({ is_online: false }).eq("driver_id", driverId);
        if (result.error) console.error("Could not stop GPS sharing", result.error.code);
      });
    };
    const fail = (message: string) => {
      active = false; setSharing(false); setPoint(null); setError(message);
      if (watch !== null) navigator.geolocation.clearWatch(watch);
      offline();
    };
    const publish = () => {
      if (!active || !fix || Date.now() - lastSent < 10000) return;
      if (Date.now() - fix.timestamp > 30000) { fail("GPS signal is stale. Turn requests off and on to reconnect."); return; }
      const position = fix;
      lastSent = Date.now();
      chain.current = chain.current.catch(() => {}).then(async () => {
        if (!active) return;
        const { error: problem } = await supabase.from("driver_locations").upsert({
          driver_id: driverId, latitude: position.coords.latitude, longitude: position.coords.longitude,
          accuracy_m: position.coords.accuracy, is_online: true,
        });
        if (!active) return;
        if (problem) { fail("Couldn't share your location. Check your connection and verification."); return; }
        setPoint({ lat: position.coords.latitude, lng: position.coords.longitude }); setSharing(true);
      });
    };
    if (enabled) {
      if (!navigator.geolocation) fail("GPS isn't supported by this browser.");
      else watch = navigator.geolocation.watchPosition((position) => { fix = position; publish(); },
        (e) => fail(e.code === 1 ? "Location permission was denied. Allow location to go online." : "GPS is unavailable. Check your location settings."),
        { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
    } else offline();
    const timer = window.setInterval(publish, 10000);
    const hidden = () => { if (document.visibilityState === "hidden") fail("Location sharing paused. Keep this page open and turn requests off and on to reconnect."); };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      active = false; clearInterval(timer);
      document.removeEventListener("visibilitychange", hidden);
      if (watch !== null) navigator.geolocation.clearWatch(watch);
      offline();
    };
  }, [driverId, enabled]);
  return { point, sharing, error };
}
