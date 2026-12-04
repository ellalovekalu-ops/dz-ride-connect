export type LatLng = { lat: number; lng: number };

/** Decodes a Google encoded polyline (Routes API `encodedPolyline`) into points. */
export function decodePolyline(encoded: string): LatLng[] {
  const points: LatLng[] = [];
  let index = 0, lat = 0, lng = 0;
  while (index < encoded.length) {
    for (const axis of [0, 1]) {
      let result = 0, shift = 0, b: number;
      do {
        if (index >= encoded.length || shift > 30) return [];
        b = encoded.charCodeAt(index++) - 63;
        if (b < 0 || b > 63) return [];
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const delta = result & 1 ? ~(result >> 1) : result >> 1;
      if (axis === 0) lat += delta; else lng += delta;
    }
    if (Math.abs(lat / 1e5) > 90 || Math.abs(lng / 1e5) > 180) return [];
    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return points;
}

/** Parses a Routes API duration such as "2889s" into seconds; null if malformed. */
export function parseDurationSeconds(d: string | undefined): number | null {
  if (!d) return null;
  const m = /^(\d+(?:\.\d+)?)s$/.exec(d);
  return m ? Number(m[1]) : null;
}

/** Straight-line distance in km (used only to sanity-check pins, never for fares). */
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371, toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
