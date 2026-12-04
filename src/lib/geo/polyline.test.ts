import { describe, expect, it } from "vitest";
import { decodePolyline, haversineKm, parseDurationSeconds } from "./polyline";

describe("route helpers", () => {
  it("decodes Google's reference polyline", () => {
    expect(decodePolyline("_p~iF~ps|U_ulLnnqC_mqNvxq`@")).toEqual([
      { lat: 38.5, lng: -120.2 },
      { lat: 40.7, lng: -120.95 },
      { lat: 43.252, lng: -126.453 },
    ]);
  });
  it("parses route durations", () => {
    expect(parseDurationSeconds("2889s")).toBe(2889);
    expect(parseDurationSeconds("12.5s")).toBe(12.5);
    expect(parseDurationSeconds("abc")).toBeNull();
  });
  it("rejects truncated route geometry", () => {
    expect(decodePolyline("_p~iF~ps|U_ulL")).toEqual([]);
    expect(decodePolyline("~~~~~~~")).toEqual([]);
  });
  it("measures straight-line distance", () => {
    expect(Math.round(haversineKm({ lat: 6.6018, lng: 3.3515 }, { lat: 6.4698, lng: 3.5852 }))).toBe(30);
  });
});
