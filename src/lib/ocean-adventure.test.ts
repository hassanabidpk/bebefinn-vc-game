import { describe, expect, it } from "vitest";
import { collect, distance, glide, nextDive, parseDive, reefs, trail } from "./ocean-adventure";
import { earnedDecorations, savedDiscoveries } from "./world-rewards";

describe("Ocean Adventure", () => {
  it("counts pearls in order, ignores repeat taps and visits each friend before advancing", () => {
    const start = parseDive(null);
    let dive = start;
    for (const reef of reefs) {
      expect(collect(dive, 1)).toBe(dive);
      for (let i = 0; i < reef.size; i++) {
        dive = collect(dive, i);
        expect(dive.found).toBe(i + 1);
        expect(collect(dive, i)).toBe(dive);
        expect(nextDive(dive)).toBe(dive);
        expect(parseDive(JSON.stringify(dive))).toEqual(dive);
      }
      dive = collect(dive, reef.size);
      expect(dive.reunited).toBe(true);
      expect(collect(dive, reef.size)).toBe(dive);
      expect(parseDive(JSON.stringify(dive))).toEqual(dive);
      dive = nextDive(dive);
    }
    expect(dive).toEqual(start);
  });

  it("does not trust malformed or impossible saved progress", () => {
    for (const raw of ["oops", "{}", '{"level":-1}', '{"level":3}', '{"level":1,"found":6}', '{"level":2,"found":0.5}']) {
      expect(parseDive(raw)).toEqual(parseDive(null));
    }
    expect(parseDive('{"level":2,"found":3,"reunited":true}').reunited).toBe(false);
  });

  it("keeps a checkpoint at both ends and rotates the path without changing the count", () => {
    reefs.forEach(({ size },level) => {
      const wide = trail(level,false);
      expect(wide).toHaveLength(size+2);
      expect(trail(level,true)).toEqual(wide.map(p => ({ x:p.y, y:p.x })));
      wide.forEach((p,i) => {
        for (const other of wide.slice(i+1)) expect(distance(p,other,530,195)).toBeGreaterThan(64);
      });
    });
  });

  it("moves at the same pace across frame rates and snaps in reduced motion", () => {
    const [from,to] = trail(0,false);
    expect(glide(from,to,16,true)).toBe(to);
    const half = glide(from,to,16,false);
    expect(distance(half,to,300,500)).toBeLessThan(distance(from,to,300,500));
    expect(glide(half,to,16,false).x).toBeCloseTo(glide(from,to,32,false).x);
    let pos = from;
    for (let i=0;i<90;i++) pos = glide(pos,to,16,false);
    expect(pos).toEqual(to);
  });

  it("counts the new game once for home rewards", () => {
    expect(earnedDecorations(savedDiscoveries("dive,dive"))).toHaveLength(1);
  });
});
