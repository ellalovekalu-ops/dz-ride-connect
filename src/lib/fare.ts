export type VehicleType = "car" | "keke" | "bike";

export interface FareRule {
  base: number; // ₦
  perKm: number; // ₦ per km
  minimum: number; // ₦
  avgSpeedKmh: number; // for ETA
  seats: number;
}

// Placeholder rates for the preview — confirm real prices with the business.
export const FARE_RULES: Record<VehicleType, FareRule> = {
  car: { base: 700, perKm: 220, minimum: 1500, avgSpeedKmh: 24, seats: 4 },
  keke: { base: 300, perKm: 110, minimum: 500, avgSpeedKmh: 20, seats: 3 },
  bike: { base: 250, perKm: 90, minimum: 400, avgSpeedKmh: 28, seats: 1 },
};

export const VEHICLE_LABEL: Record<VehicleType, string> = {
  car: "Car",
  keke: "Keke",
  bike: "Motorcycle",
};

/** Fare = base + perKm × distance, at least the minimum, rounded to the nearest ₦50. */
export function calculateFare(type: VehicleType, distanceKm: number): number {
  const rule = FARE_RULES[type];
  const raw = rule.base + rule.perKm * Math.max(0, distanceKm);
  const withMin = Math.max(raw, rule.minimum);
  return Math.round(withMin / 50) * 50;
}

export function estimateMinutes(type: VehicleType, distanceKm: number): number {
  return Math.max(3, Math.round((distanceKm / FARE_RULES[type].avgSpeedKmh) * 60));
}

/** Preview-only: a stable pseudo distance (2–28 km) from the two place names. */
export function estimateDistanceKm(pickup: string, dropoff: string): number {
  const a = pickup.trim().toLowerCase();
  const b = dropoff.trim().toLowerCase();
  if (!a || !b) return 0;
  if (a === b) return 1;
  const key = [a, b].sort().join("|");
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const unit = (h >>> 0) / 4294967295;
  return Math.round((2 + unit * 26) * 10) / 10;
}

export function formatNaira(amount: number): string {
  return "₦" + Math.round(amount).toLocaleString("en-NG");
}
