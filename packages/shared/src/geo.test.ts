import { describe, expect, it } from "vitest";

import { boundsFromCenter, centerOfBounds, distanceKm, fuzzGeo, isWithinBounds } from "./geo";

const BENGALURU = { lat: 12.9716, lng: 77.5946 };
const MUMBAI = { lat: 19.076, lng: 72.8777 };

describe("distanceKm", () => {
  it("is zero for identical points", () => {
    expect(distanceKm(BENGALURU, BENGALURU)).toBe(0);
  });

  it("is symmetric", () => {
    const a = distanceKm(BENGALURU, MUMBAI);
    const b = distanceKm(MUMBAI, BENGALURU);
    expect(a).toBeCloseTo(b, 10);
  });

  it("measures Bengaluru to Mumbai as roughly 840 km", () => {
    expect(distanceKm(BENGALURU, MUMBAI)).toBeGreaterThan(800);
    expect(distanceKm(BENGALURU, MUMBAI)).toBeLessThan(880);
  });
});

describe("fuzzGeo", () => {
  it("is deterministic", () => {
    expect(fuzzGeo(BENGALURU)).toEqual(fuzzGeo(BENGALURU));
  });

  it("stays within the requested radius", () => {
    const fuzzed = fuzzGeo(BENGALURU, 250);
    expect(distanceKm(BENGALURU, fuzzed)).toBeLessThan(0.4);
  });

  it("actually moves the point", () => {
    expect(fuzzGeo(BENGALURU)).not.toEqual(BENGALURU);
  });

  it("produces different offsets for different points", () => {
    expect(fuzzGeo(BENGALURU)).not.toEqual(fuzzGeo(MUMBAI));
  });
});

describe("bounds", () => {
  it("round-trips its center", () => {
    const bounds = boundsFromCenter(BENGALURU, 5);
    const center = centerOfBounds(bounds);
    expect(center.lat).toBeCloseTo(BENGALURU.lat, 6);
    expect(center.lng).toBeCloseTo(BENGALURU.lng, 6);
  });

  it("contains the center and excludes a distant point", () => {
    const bounds = boundsFromCenter(BENGALURU, 5);
    expect(isWithinBounds(BENGALURU, bounds)).toBe(true);
    expect(isWithinBounds(MUMBAI, bounds)).toBe(false);
  });
});
