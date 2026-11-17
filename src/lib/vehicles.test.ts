import { describe, expect, it } from "vitest";
import { MAX_PHOTO_BYTES, normalizePlate, photoError, photoPath, validateVehicle, type VehicleInput } from "./vehicles";

const base: VehicleInput = { type: "car", make: "Toyota", model: "Camry", year: "2018", color: "Silver", plate: "LSD 123 AB", description: "" };

describe("vehicle form rules", () => {
  it("normalises plate numbers", () => {
    expect(normalizePlate("  lsd  123 ab ")).toBe("LSD 123 AB");
  });
  it("accepts a complete vehicle", () => {
    expect(validateVehicle(base, 2026)).toBeNull();
  });
  it("requires make, model and a real plate", () => {
    expect(validateVehicle({ ...base, make: " " }, 2026)).not.toBeNull();
    expect(validateVehicle({ ...base, model: "" }, 2026)).not.toBeNull();
    expect(validateVehicle({ ...base, plate: "AB1" }, 2026)).not.toBeNull();
  });
  it("only allows years from 1970 to next year", () => {
    expect(validateVehicle({ ...base, year: "1969" }, 2026)).not.toBeNull();
    expect(validateVehicle({ ...base, year: "2028" }, 2026)).not.toBeNull();
    expect(validateVehicle({ ...base, year: "2027" }, 2026)).toBeNull();
    expect(validateVehicle({ ...base, year: "" }, 2026)).toBeNull();
  });
});

describe("vehicle photo rules", () => {
  it("limits photos to 5 MB images", () => {
    expect(photoError({ size: MAX_PHOTO_BYTES, type: "image/jpeg" })).toBeNull();
    expect(photoError({ size: MAX_PHOTO_BYTES + 1, type: "image/jpeg" })).not.toBeNull();
    expect(photoError({ size: 1000, type: "application/pdf" })).not.toBeNull();
  });
  it("stores photos inside the owner's own folder", () => {
    expect(photoPath("owner-1", "veh-9", "image/png", 42)).toBe("owner-1/veh-9-42.png");
  });
});
