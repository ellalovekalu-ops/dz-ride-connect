export type VehicleType = "car" | "keke" | "bike";

export interface FareRule {
  base: number; // ₦
  perKm: number; // ₦ per km
  minimum: number; // ₦
  avgSpeedKmh: number; // for ETA
  seats: number;
}

// Per-km rates confirmed by the business; base and minimum charges remain provisional.
export const FARE_RULES: Record<VehicleType, FareRule> = {
  car: { base: 700, perKm: 700, minimum: 1500, avgSpeedKmh: 24, seats: 4 },
  keke: { base: 300, perKm: 450, minimum: 500, avgSpeedKmh: 20, seats: 3 },
  bike: { base: 250, perKm: 300, minimum: 400, avgSpeedKmh: 28, seats: 1 },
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

export function formatNaira(amount: number): string {
  return "₦" + Math.round(amount).toLocaleString("en-NG");
}
