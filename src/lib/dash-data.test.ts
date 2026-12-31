import { describe, expect, it } from "vitest";
import {
  buildWave, catchRider, categoryFor, dashDuration, dashPrompt, DASH_LANES, DASH_RIDERS,
  lanePosition, parseDash, starRoute, steeringLane, type Rider,
} from "./dash-data";

function seeded(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

describe("Dino Dash", () => {
  it("puts exactly one target on the road, one rider per lane, no duplicate values", () => {
    const random = seeded(7);
    for (let wins = 0; wins < 60; wins++) {
      const wave = buildWave(wins, random);
      expect(wave.riders).toHaveLength(DASH_LANES);
      expect(new Set(wave.riders.map(r => r.rider)).size).toBe(DASH_LANES);
      if (wave.category === "color") expect(wave.riders.every(r => r.rider === r.value)).toBe(true);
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
  it("offers all ten numbers and all 26 letters", () => {
    const random = seeded(28);
    const targets = (wins: number) => new Set(Array.from({ length: 500 }, () => buildWave(wins, random).target));
    expect(targets(4)).toEqual(new Set("1 2 3 4 5 6 7 8 9 10".split(" ")));
    expect(targets(8)).toEqual(new Set("ABCDEFGHIJKLMNOPQRSTUVWXYZ"));
  });
  it("saves one pending egg every four wins and hatches six different drivers", () => {
    const random = seeded(56);
    const collected: Rider[] = [];
    let progress = parseDash(null);
    let last: string | undefined;
    for (let i = 1; i <= 24; i++) {
      const wave = buildWave(progress.wins, random, last, collected);
      expect(wave.target).not.toBe(last);
      last = wave.target;
      const winner = wave.riders.find(r => r.value === wave.target)!.rider;
      progress = catchRider(progress, winner);
      expect(progress.wins).toBe(i);
      expect(progress.egg).toBe(i % 4 ? null : winner);
      if (progress.egg) {
        expect(parseDash(JSON.stringify(progress))).toEqual(progress);
        expect(catchRider(progress, "green")).toEqual(progress);
        collected.push(progress.egg);
        progress = { ...progress, egg: null };
      }
    }
    expect(new Set(collected)).toEqual(new Set(DASH_RIDERS));
  });
  it("recovers from damaged saves and ignores impossible eggs", () => {
    for (const raw of ["bad", '{"wins":-1}', '{"wins":2.5}']) expect(parseDash(raw)).toEqual({ wins: 0, egg: null });
    expect(parseDash('{"wins":4,"egg":"rainbow"}')).toEqual({ wins: 4, egg: null });
    expect(parseDash('{"wins":3,"egg":"blue"}')).toEqual({ wins: 3, egg: null });
  });
  it("keeps all karts on screen and allows dragging beyond the road edges", () => {
    for (let i = 0; i < 100; i++) {
      const x = lanePosition(i % 3, i / 10);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(1);
    }
    expect(starRoute(() => 0)).toEqual([0, 1, 2]);
    expect(starRoute(() => 0.9)).toEqual([2, 1, 0]);
    expect([-10, 0, 99, 100, 201, 305].map(y => steeringLane(y, 300))).toEqual([0, 0, 0, 1, 2, 2]);
  });
  it("uses a short spoken prompt", () => {
    const wave = buildWave(0, () => 0);
    expect(dashPrompt(wave, "ko")).toBe("빨강 찾기!");
    expect(dashPrompt(wave).split(" ").length).toBeLessThanOrEqual(3);
  });
});
