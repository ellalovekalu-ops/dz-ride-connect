export const GPS_FRESH_MS = 45000;
/** Never display an offline or expired fix as a live driver position. */
export function isFreshLocation(location: { is_online: boolean; updated_at: string }, now = Date.now()): boolean {
  const time = Date.parse(location.updated_at);
  return location.is_online && Number.isFinite(time) && now >= time && now - time < GPS_FRESH_MS;
}
export function canViewDriverLocation(customerId: string, ride: { customer_id: string; driver_id: string | null; status: string }): boolean {
  return ride.customer_id === customerId && !!ride.driver_id && (ride.status === "accepted" || ride.status === "ongoing");
}
