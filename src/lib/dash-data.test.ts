import { describe, expect, it } from "vitest";
import { buildWave, categoryFor, dashDuration, dashPrompt, DASH_LANES } from "./dash-data";

function seeded(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

describe("Dino & Truck Dash", () => {
  it("puts exactly one target on the road, one rider per lane, no duplicate values", () => {
    const random = seeded(7);
    for (let wins = 0; wins < 60; wins++) {
      const wave = buildWave(wins, random);
      expect(wave.riders).toHaveLength(DASH_LANES);
      expect(wave.riders.filter(r => r.value === wave.target)).toHaveLength(1);
      expect(new Set(wave.riders.map(r => r.value)).size).toBe(DASH_LANES);
      expect(new Set(wave.riders.map(r => r.lane))).toEqual(new Set([0, 1, 2]));
    }
  });
  it("never repeats the previous target", () => {
    const random = seeded(3);
    let previous: string | undefined;
    for (let i = 0; i < 100; i++) {
      const wave = buildWave(0, random, previous);
      expect(wave.target).not.toBe(previous);
      previous = wave.target;
    }
  });
  it("moves from colors to numbers to letters and speeds up within limits", () => {
    expect([0, 4, 8, 12].map(categoryFor)).toEqual(["color", "number", "letter", "color"]);
    expect(dashDuration(0)).toBe(7);
    expect(dashDuration(3)).toBeLessThan(dashDuration(0));
    expect(dashDuration(100)).toBe(3.2);
    expect(dashDuration(5, 1)).toBeGreaterThan(dashDuration(5));
    expect(dashDuration(0, 8)).toBe(10);
  });
  it("uses a short spoken prompt", () => {
    const wave = buildWave(0, () => 0);
    expect(dashPrompt(wave).split(" ").length).toBeLessThanOrEqual(3);
  });
});
