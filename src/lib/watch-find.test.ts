import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { animals, readAlbum, safariChoices, safariTrip } from "./watch-find";

describe("Watch & Find", () => {
  it("uses local films and pictures for all animal examples", () => {
    expect(animals).toHaveLength(37);
    for (const animal of animals) {
      expect(existsSync("public" + animal.film), animal.word).toBe(true);
      expect(existsSync("public" + animal.picture), animal.word).toBe(true);
    }
  });
  it("gives exactly one answer, even with alternate examples", () => {
    for (const target of animals) {
      for (const count of [2,3] as const) {
        const options = safariChoices(target, count);
        expect(options).toContain(target);
        expect(new Set(options.map(a => a.letter)).size).toBe(count);
      }
    }
  });
  it("starts near the book page, respects a child's pick, and wraps at Z", () => {
    expect(safariTrip("F", [])[0].word).toBe("Fish");
    expect(safariTrip("F", ["Fish"])[0].word).toBe("Frog");
    expect(safariTrip("X", [])[0].word).toBe("Yak");
    expect(safariTrip("Z", animals.map(a => a.word)).map(a => a.letter)).toEqual(["Z","A","B"]);
    for (const first of animals) {
      const trip = safariTrip(first.letter, [], first);
      expect(trip[0]).toBe(first);
      expect(new Set(trip.map(a => a.letter)).size).toBe(3);
    }
  });
  it("ignores duplicate and unknown saves", () => {
    expect(readAlbum(null)).toEqual([]);
    expect(readAlbum("Tiger,Tiger,Boat,4")).toEqual(["Tiger"]);
  });
});
