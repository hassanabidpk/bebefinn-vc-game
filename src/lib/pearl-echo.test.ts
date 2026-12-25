import { describe, expect, it } from "vitest";
import { pearlPattern, pearlFrequencies } from "./pearl-echo";

describe("Pearl Echo", () => {
  it("gives two practice rounds at each length and caps the challenge at five", () => {
    expect([0, 1, 2, 3, 4, 6, 8, 100].map(round => pearlPattern(round).length))
      .toEqual([1, 1, 2, 2, 3, 4, 5, 5]);
  });

  it("moves to a different visible shell for each beat even at random extremes", () => {
    for (const value of [0, .5, .999]) {
      const notes = pearlPattern(10, () => value);
      notes.forEach((note, i) => {
        expect(pearlFrequencies[note]).toBeGreaterThan(0);
        expect(note).not.toBe(notes[i - 1]);
      });
    }
  });
});
