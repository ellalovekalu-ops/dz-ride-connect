import { createServerFn, createServerOnlyFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { decodePolyline, parseDurationSeconds } from "./polyline";

const GATEWAY = "https://connector-gateway.lovable.dev/google_maps";
// Nigeria bounding box — keeps suggestions and pins inside the country.
const NG_RECT = { low: { latitude: 4.2, longitude: 2.6 }, high: { latitude: 13.9, longitude: 14.7 } };

const gmaps = createServerOnlyFn(async (path: string, init: { method?: string; body?: unknown; fieldMask?: string } = {}) => {
  const lak = process.env["LOVABLE_API_KEY"];
  const gmk = process.env["GOOGLE_MAPS_API_KEY"];
  if (!lak || !gmk) throw new Error("Maps is not configured");
  const headers: Record<string, string> = { Authorization: `Bearer ${lak}`, "X-Connection-Api-Key": gmk };
  if (init.body) headers["Content-Type"] = "application/json";
  if (init.fieldMask) headers["X-Goog-FieldMask"] = init.fieldMask;
  const res = await fetch(`${GATEWAY}${path}`, { method: init.method ?? "GET", headers, ...(init.body ? { body: JSON.stringify(init.body) } : {}) });
  if (!res.ok) {
    const text = await res.text();
    console.error(`Maps request failed [${res.status}] ${path}: ${text}`);
    if (res.status === 403) {
      let reason: string | undefined;
      try {
        const body = JSON.parse(text) as { error?: { details?: { reason?: string }[] } };
        reason = body.error?.details?.find((d) => d.reason)?.reason;
      } catch { /* The gateway may return plain text. */ }
      if (reason === "API_KEY_HTTP_REFERRER_BLOCKED") throw new Error("Google Maps server key is referrer-restricted. In Google Cloud Console, set the server key's application restrictions to None or IP addresses.");
      if (reason === "API_KEY_SERVICE_BLOCKED") throw new Error("Google Maps server key does not allow this API. In Google Cloud Console, add the requested Maps API to the server key's allowed APIs.");
      throw new Error("Google Maps request was denied (403). Check the server key's restrictions in Google Cloud Console.");
    }
    throw new Error(`Maps service is unavailable (${res.status}), please try again`);
  }
  return res.json();
});

const latLng = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) });

export const placeSuggestions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ input: z.string().trim().min(2).max(120), sessionToken: z.string().uuid(), near: latLng.nullable() }).parse(d))
  .handler(async ({ data }) => {
    const body: Record<string, unknown> = { input: data.input, sessionToken: data.sessionToken, includedRegionCodes: ["ng"] };
    body["locationBias"] = data.near
      ? { circle: { center: { latitude: data.near.lat, longitude: data.near.lng }, radius: 30000 } }
      : { rectangle: NG_RECT };
    const json = (await gmaps("/places/v1/places:autocomplete", {
      method: "POST",
      body,
      fieldMask: "suggestions.placePrediction.placeId,suggestions.placePrediction.text.text",
    })) as { suggestions?: { placePrediction?: { placeId: string; text: { text: string } } }[] };
    return (json.suggestions ?? [])
      .map((s) => s.placePrediction)
      .filter((p): p is { placeId: string; text: { text: string } } => !!p)
      .slice(0, 6)
      .map((p) => ({ placeId: p.placeId, text: p.text.text }));
  });

export const placeLocation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ placeId: z.string().min(5).max(300).regex(/^[\w-]+$/), sessionToken: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const p = (await gmaps(`/places/v1/places/${data.placeId}?sessionToken=${data.sessionToken}`, { fieldMask: "displayName,formattedAddress,location" })) as {
      displayName?: { text: string }; formattedAddress?: string; location?: { latitude: number; longitude: number };
    };
    if (!p.location) throw new Error("That place has no map location");
    const name = p.displayName?.text;
    const addr = p.formattedAddress ?? "";
    return { label: name && !addr.startsWith(name) ? `${name}, ${addr}` : addr || name || "Selected place", lat: p.location.latitude, lng: p.location.longitude };
  });

export const addressAt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => latLng.parse(d))
  .handler(async ({ data }) => {
    const json = (await gmaps(`/maps/api/geocode/json?latlng=${data.lat},${data.lng}&region=ng`)) as { status: string; results?: { formatted_address: string }[] };
    if (json.status !== "OK" && json.status !== "ZERO_RESULTS") throw new Error(`Address lookup failed (${json.status}). Your GPS pin is still available.`);
    const first = json.results?.[0]?.formatted_address;
    return { label: first ?? `${data.lat.toFixed(5)}, ${data.lng.toFixed(5)}` };
  });

export const roadRoute = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ from: latLng, to: latLng, mode: z.enum(["DRIVE", "TWO_WHEELER"]) }).parse(d))
  .handler(async ({ data }) => {
    const call = (mode: string) =>
      gmaps("/routes/directions/v2:computeRoutes", {
        method: "POST",
        fieldMask: "routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline",
        body: {
          origin: { location: { latLng: { latitude: data.from.lat, longitude: data.from.lng } } },
          destination: { location: { latLng: { latitude: data.to.lat, longitude: data.to.lng } } },
          travelMode: mode,
          ...(mode === "DRIVE" ? { routingPreference: "TRAFFIC_AWARE" } : {}),
        },
      }) as Promise<{ routes?: { distanceMeters?: number; duration?: string; polyline?: { encodedPolyline?: string } }[] }>;
    let json = await call(data.mode);
    let modeUsed = data.mode;
    // Two-wheeler routing isn't available everywhere; fall back to road routing for cars.
    if (!json.routes?.length && data.mode === "TWO_WHEELER") { json = await call("DRIVE"); modeUsed = "DRIVE"; }
    const r = json.routes?.[0];
    if (!r || !r.duration || !r.polyline?.encodedPolyline) return { found: false as const };
    const seconds = parseDurationSeconds(r.duration);
    if (seconds === null || !decodePolyline(r.polyline.encodedPolyline).length || (r.distanceMeters != null && (!Number.isFinite(r.distanceMeters) || r.distanceMeters < 0))) return { found: false as const };
    return { found: true as const, distanceMeters: r.distanceMeters ?? 0, durationSeconds: seconds, polyline: r.polyline.encodedPolyline, modeUsed };
  });
