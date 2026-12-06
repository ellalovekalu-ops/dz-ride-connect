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

  it("adds no starting charge for any vehicle", () => {
    expect(calculateFare("car", 10)).toBe(7000);
    expect(calculateFare("keke", 10)).toBe(4500);
    expect(calculateFare("bike", 10)).toBe(3000);
  });

  it("charges for fractional kilometres without ₦50 rounding", () => {
    expect(calculateFare("car", 10.3)).toBe(7210);
    expect(calculateFare("keke", 1.001)).toBe(450.45);
    expect(calculateFare("bike", 1.001)).toBe(300.3);
  });

  it("applies no minimum fare on short trips", () => {
    expect(calculateFare("car", 0.1)).toBe(70);
    expect(calculateFare("keke", 0.1)).toBe(45);
    expect(calculateFare("bike", 0.1)).toBe(30);
  });

  it("charges nothing for zero distance", () => {
    expect(calculateFare("car", 0)).toBe(0);
    expect(calculateFare("keke", 0)).toBe(0);
    expect(calculateFare("bike", 0)).toBe(0);
  });

  it("keke is cheaper than a car for the same distance", () => {
    expect(calculateFare("keke", 8)).toBe(3600);
    expect(calculateFare("keke", 8)).toBeLessThan(calculateFare("car", 8));
  });

});
