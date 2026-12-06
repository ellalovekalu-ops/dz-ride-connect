export type VehicleType = "car" | "keke" | "bike";
export type FareRates = Record<VehicleType, number>;

export function isValidFareRate(value: number): boolean {
  return Number.isFinite(value) && value > 0 && Math.abs(value * 100 - Math.round(value * 100)) < 0.000001;
}

export function ratesFromRows(rows: { vehicle_type: string; per_km: number }[]): FareRates {
  const car = rows.find((r) => r.vehicle_type === "car")?.per_km;
  const keke = rows.find((r) => r.vehicle_type === "keke")?.per_km;
  const bike = rows.find((r) => r.vehicle_type === "bike")?.per_km;
  if (car === undefined || keke === undefined || bike === undefined || ![car, keke, bike].every(isValidFareRate)) {
    throw new Error("Fare rates are unavailable. Please try again.");
  }
  return { car, keke, bike };
}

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
export function calculateFare(type: VehicleType, distanceKm: number, rates?: FareRates): number {
  const perKm = rates ? rates[type] : FARE_RULES[type].perKm;
  return Math.round(perKm * Math.max(0, distanceKm) * 100) / 100;
}

export function formatNaira(amount: number): string {
  return "₦" + amount.toLocaleString("en-NG", { maximumFractionDigits: 2 });
}
