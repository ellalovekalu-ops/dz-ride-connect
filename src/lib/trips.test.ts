import { describe, expect, it } from "vitest";
import { completedByVehicle, completedTotal, fromDbVehicleType, isValidPhone, last7Days, lastMonths, normalizePhone, toDbVehicleType } from "./trips";

const now = new Date(2026, 10, 12, 11, 0); // Thu 12 Nov 2026

describe("vehicle type mapping", () => {
  it("stores motorcycles as 'motorcycle' and reads them back as bike", () => {
    expect(toDbVehicleType("bike")).toBe("motorcycle");
    expect(fromDbVehicleType("motorcycle")).toBe("bike");
    expect(toDbVehicleType("keke")).toBe("keke");
  });
});

describe("earnings only count completed trips", () => {
  const trips = [
    { status: "completed", fare: 2000, created_at: new Date(2026, 10, 12, 9).toISOString() },
    { status: "cancelled", fare: 5000, created_at: new Date(2026, 10, 12, 9).toISOString() },
    { status: "pending", fare: 1500, created_at: new Date(2026, 10, 12, 9).toISOString() },
    { status: "completed", fare: 1000, created_at: new Date(2026, 10, 10, 9).toISOString() },
    { status: "completed", fare: 700, created_at: new Date(2026, 8, 3, 9).toISOString() },
  ];

  it("totals completed fares", () => {
    expect(completedTotal(trips)).toBe(3700);
  });

  it("groups the last 7 days ending today", () => {
    const week = last7Days(trips, now);
    expect(week).toHaveLength(7);
    expect(week[6]).toEqual({ day: "Thu", earnings: 2000 });
    expect(week[4]).toEqual({ day: "Tue", earnings: 1000 });
  });

  it("groups the last 6 months ending this month", () => {
    const months = lastMonths(trips, 6, now);
    expect(months.map((m) => m.month)).toEqual(["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]);
    expect(months[5]!.revenue).toBe(3000);
    expect(months[3]!.revenue).toBe(700);
  });
});

describe("Nigerian phone numbers", () => {
  it("treats +234, 234 and 0 forms as the same number", () => {
    expect(normalizePhone("+234 803 123 4567")).toBe("08031234567");
    expect(normalizePhone("0803-123-4567")).toBe("08031234567");
    expect(normalizePhone("8031234567")).toBe("08031234567");
  });
  it("rejects numbers that are too short", () => {
    expect(isValidPhone("0803123")).toBe(false);
    expect(isValidPhone("08031234567")).toBe(true);
  });
});

describe("owner earnings per vehicle", () => {
  it("counts only completed trips for each vehicle", () => {
    const at = new Date(2026, 10, 12).toISOString();
    const result = completedByVehicle([
      { vehicle_id: "a", status: "completed", fare: 2000, created_at: at },
      { vehicle_id: "a", status: "completed", fare: 1500, created_at: at },
      { vehicle_id: "a", status: "cancelled", fare: 9000, created_at: at },
      { vehicle_id: "b", status: "ongoing", fare: 800, created_at: at },
      { vehicle_id: null, status: "completed", fare: 500, created_at: at },
    ]);
    expect(result).toEqual({ a: { total: 3500, trips: 2 } });
  });
});
