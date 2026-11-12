import { describe, expect, it } from "vitest";
import { calculateFare, estimateDistanceKm } from "./fare";

describe("distance-based fares", () => {
  it("car fare is base plus per-km rate", () => {
    expect(calculateFare("car", 10)).toBe(2900); // 700 + 220×10
  });

  it("rounds to the nearest ₦50", () => {
    expect(calculateFare("car", 10.3)).toBe(2950); // 2966 → 2950
  });

  it("applies the minimum fare on short trips", () => {
    expect(calculateFare("bike", 1)).toBe(400); // 340 → minimum 400
    expect(calculateFare("car", 2)).toBe(1500); // 1140 → minimum 1500
  });

  it("keke is cheaper than a car for the same distance", () => {
    expect(calculateFare("keke", 8)).toBe(1200); // 300 + 110×8 = 1180 → 1200
    expect(calculateFare("keke", 8)).toBeLessThan(calculateFare("car", 8));
  });

  it("same trip gives the same distance either way", () => {
    expect(estimateDistanceKm("Ikeja", "Lekki")).toBe(estimateDistanceKm("Lekki", "Ikeja"));
  });
});
