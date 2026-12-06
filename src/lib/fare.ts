export type VehicleType = "car" | "keke" | "bike";

export interface FareRule {
  base: number; // ₦
  perKm: number; // ₦ per km
  minimum: number; // ₦
  avgSpeedKmh: number; // for ETA
  seats: number;
}

// Distance-only fares: no starting charge or minimum fare.
export const FARE_RULES: Record<VehicleType, FareRule> = {
  car: { base: 0, perKm: 700, minimum: 0, avgSpeedKmh: 24, seats: 4 },
  keke: { base: 0, perKm: 450, minimum: 0, avgSpeedKmh: 20, seats: 3 },
  bike: { base: 0, perKm: 300, minimum: 0, avgSpeedKmh: 28, seats: 1 },
};

export const VEHICLE_LABEL: Record<VehicleType, string> = {
  car: "Car",
  keke: "Keke",
  bike: "Motorcycle",
};

/** Distance × per-km rate, rounded only to the nearest kobo. */
export function calculateFare(type: VehicleType, distanceKm: number): number {
  const rule = FARE_RULES[type];
  return Math.round(rule.perKm * Math.max(0, distanceKm) * 100) / 100;
}

export function formatNaira(amount: number): string {
  return "₦" + amount.toLocaleString("en-NG", { maximumFractionDigits: 2 });
}
