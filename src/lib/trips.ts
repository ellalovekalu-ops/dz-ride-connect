import type { VehicleType } from "./fare";

/** The database stores motorcycles as "motorcycle"; the app calls them "bike". */
export type DbVehicleType = "car" | "keke" | "motorcycle";

export function toDbVehicleType(t: VehicleType): DbVehicleType {
  return t === "bike" ? "motorcycle" : t;
}

export function fromDbVehicleType(t: string): VehicleType {
  if (t === "motorcycle") return "bike";
  if (t === "keke") return "keke";
  return "car";
}

export type BookingStatus = "pending" | "accepted" | "ongoing" | "completed" | "cancelled";

export const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: "Finding driver",
  accepted: "Driver on the way",
  ongoing: "On trip",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const ACTIVE_STATUSES: BookingStatus[] = ["pending", "accepted", "ongoing"];

export interface TripLike {
  status: string;
  fare: number | null;
  created_at: string;
  payment_method?: string;
  vehicle_type?: string;
}

const isCompleted = (t: TripLike) => t.status === "completed";

/** Total of completed trips only — cancelled or unfinished trips never count. */
export function completedTotal(trips: TripLike[]): number {
  return trips.filter(isCompleted).reduce((s, t) => s + Number(t.fare ?? 0), 0);
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function isToday(iso: string, now = new Date()): boolean {
  return startOfDay(new Date(iso)).getTime() === startOfDay(now).getTime();
}

export function isThisMonth(iso: string, now = new Date()): boolean {
  const d = new Date(iso);
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Completed earnings for each of the last 7 days, oldest first, ending today. */
export function last7Days(trips: TripLike[], now = new Date()): { day: string; earnings: number }[] {
  const today = startOfDay(now);
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(today);
    day.setDate(today.getDate() - (6 - i));
    const earnings = trips
      .filter((t) => isCompleted(t) && startOfDay(new Date(t.created_at)).getTime() === day.getTime())
      .reduce((s, t) => s + Number(t.fare ?? 0), 0);
    return { day: DAYS[day.getDay()]!, earnings };
  });
}

/** Completed revenue for each of the last `count` months, oldest first, ending this month. */
export function lastMonths(trips: TripLike[], count = 6, now = new Date()): { month: string; revenue: number }[] {
  return Array.from({ length: count }, (_, i) => {
    const m = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
    const revenue = trips
      .filter((t) => {
        if (!isCompleted(t)) return false;
        const d = new Date(t.created_at);
        return d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth();
      })
      .reduce((s, t) => s + Number(t.fare ?? 0), 0);
    return { month: MONTHS[m.getMonth()]!, revenue };
  });
}

/** Digits only, Nigerian numbers normalised to the local 0XXXXXXXXXX form. */
export function normalizePhone(phone: string): string {
  const d = phone.replace(/\D/g, "");
  if (d.startsWith("234")) return "0" + d.slice(3);
  if (d.length === 10 && !d.startsWith("0")) return "0" + d;
  return d;
}

export function isValidPhone(phone: string): boolean {
  return /^0\d{10}$/.test(normalizePhone(phone));
}

/** Completed fare total and trip count per vehicle — cancelled or unfinished trips never count. */
export function completedByVehicle(trips: (TripLike & { vehicle_id: string | null })[]): Record<string, { total: number; trips: number }> {
  const out: Record<string, { total: number; trips: number }> = {};
  for (const t of trips) {
    if (!isCompleted(t) || !t.vehicle_id) continue;
    const row = (out[t.vehicle_id] ??= { total: 0, trips: 0 });
    row.total += Number(t.fare ?? 0);
    row.trips += 1;
  }
  return out;
}
