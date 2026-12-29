import { describe, expect, it } from "vitest";
import { buildDanceCues, parseLyriaLyrics } from "./dance-cues";
import { danceCycles, jumpPose, phraseStart } from "./dance-motion";
import { DANCE_SONGS } from "./dance-song";

describe("dance clock", () => {
  it.each([
    ["abc-dance", 120],
    ["animal-dance", 120],
    ["counting-dance", 124],
    ["color-dance", 115.08],
  ] as const)("tracks two beats per cycle for %s even across a skipped frame", (id, bpm) => {
    const start = 3.42;
    const duration = 120 / bpm;
    const before = danceCycles(id, 5, start);
    expect(danceCycles(id, 5 + 12 * duration, start) - before).toBeCloseTo(12);
  });

  it("continues the same move across lyric changes and starts new moves near a beat", () => {
    for (const song of DANCE_SONGS) {
      const cues = buildDanceCues(parseLyriaLyrics(song.lyrics, song.durationSec));
      expect(phraseStart(cues, -1)).toBe(0);
      for (const [index, cue] of cues.entries()) {
        const start = phraseStart(cues, index);
        if (cue.move === cues[index - 1]?.move) {
          expect(start).toBe(phraseStart(cues, index - 1));
        } else {
          expect(start).toBe(cue.start);
          expect(Math.abs(danceCycles(song.id, cue.start, start))).toBeLessThanOrEqual(0.25);
        }
      }
    }
  });
});

describe("jump choreography", () => {
  it("prepares, lifts, absorbs impact and loops back to rest", () => {
    expect(jumpPose(0)).toEqual(jumpPose(1));
    expect(jumpPose(0.135).crouch).toBeCloseTo(1);
    expect(jumpPose(0.455)).toMatchObject({ flight: 1, armsUp: 1 });
    expect(jumpPose(0.81).landing).toBeGreaterThan(0.98);
    expect(jumpPose(0.81).flight).toBe(0);
  });

  it("avoids sudden pose changes at takeoff, landing and the loop seam", () => {
    let previous = jumpPose(0);
    for (let i = 1; i <= 120; i++) {
      const next = jumpPose(i / 120);
      for (const key of Object.keys(next) as (keyof typeof next)[]) {
        expect(Math.abs(next[key] - previous[key])).toBeLessThan(0.12);
      }
      previous = next;
    }
  });
});
