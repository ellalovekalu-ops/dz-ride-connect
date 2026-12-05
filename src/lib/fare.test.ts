import { describe, expect, it } from "vitest";
import { calculateFare, FARE_RULES } from "./fare";

describe("distance-based fares", () => {
  it("charges ₦700 per kilometre for cars", () => {
    expect(FARE_RULES.car.perKm).toBe(700);
    expect(calculateFare("car", 11) - calculateFare("car", 10)).toBe(700);
  });

  it("charges ₦450 per kilometre for keke", () => {
    expect(FARE_RULES.keke.perKm).toBe(450);
    expect(calculateFare("keke", 11) - calculateFare("keke", 10)).toBe(450);
  });

  it("charges ₦300 per kilometre for motorcycles", () => {
    expect(FARE_RULES.bike.perKm).toBe(300);
    expect(calculateFare("bike", 11) - calculateFare("bike", 10)).toBe(300);
  });

  it("car fare is base plus per-km rate", () => {
    expect(calculateFare("car", 10)).toBe(7700); // provisional base 700 + 700×10
  });

  it("rounds to the nearest ₦50", () => {
    expect(calculateFare("car", 10.3)).toBe(7900); // 7910 → 7900
  });

  it("applies the minimum fare on short trips", () => {
    expect(calculateFare("bike", 0.1)).toBe(400); // 280 → provisional minimum 400
    expect(calculateFare("car", 1)).toBe(1500); // 1400 → provisional minimum 1500
  });

  it("keke is cheaper than a car for the same distance", () => {
    expect(calculateFare("keke", 8)).toBe(3900); // provisional base 300 + 450×8
    expect(calculateFare("keke", 8)).toBeLessThan(calculateFare("car", 8));
  });

});
