import { describe, expect, it } from "vitest";
import { asRole, dashboardPath } from "./roles";

describe("admin account navigation", () => {
  it("sends administrators to their own dashboard", () => {
    expect(dashboardPath("admin")).toBe("/admin");
  });
  it("never accepts administrator as a self-selected signup role", () => {
    expect(asRole("admin")).toBeUndefined();
    expect(asRole("customer")).toBe("customer");
  });
});