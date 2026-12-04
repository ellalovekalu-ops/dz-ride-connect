import { describe, expect, it } from "vitest";
import { canViewDriverLocation, isFreshLocation } from "./tracking";
describe("private driver tracking", () => {
  const ride = { customer_id: "rider-a", driver_id: "driver-a", status: "accepted" };
  it("only the assigned rider can view live GPS", () => {
    expect(canViewDriverLocation("rider-a", ride)).toBe(true);
    expect(canViewDriverLocation("rider-b", ride)).toBe(false);
  });
  it("stops sharing when a trip finishes or is cancelled", () => {
    expect(canViewDriverLocation("rider-a", { ...ride, status: "completed" })).toBe(false);
    expect(canViewDriverLocation("rider-a", { ...ride, status: "cancelled" })).toBe(false);
  });
  it("does not show offline or stale positions", () => {
    const now = Date.parse("2026-12-03T20:00:00Z");
    expect(isFreshLocation({ is_online: true, updated_at: "2026-12-03T19:59:30Z" }, now)).toBe(true);
    expect(isFreshLocation({ is_online: false, updated_at: "2026-12-03T19:59:30Z" }, now)).toBe(false);
    expect(isFreshLocation({ is_online: true, updated_at: "2026-12-03T19:59:00Z" }, now)).toBe(false);
  });
});
