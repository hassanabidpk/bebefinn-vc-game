import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { alphabetData, getAlphabetEntriesWithVariants } from "./alphabet-data";
import { countOnce, lessonAssets, lessonTrack, readLessonStars, revealPhrase } from "./lesson-adventure";
import { strokes } from "./lesson-strokes";

describe("ABC and number journeys", () => {
  it("ends the alphabet at Z and starts numbers at one", () => {
    expect(lessonTrack(0)).toMatchObject({ first: true, length: 26 });
    expect(lessonTrack(25)).toMatchObject({ last: true, numbers: false });
    expect(lessonTrack(26)).toMatchObject({ first: true, numbers: true, position: 0, length: 10 });
    expect(lessonTrack(35)).toMatchObject({ last: true, position: 9 });
  });

  it("keeps personal spellings and the short number calls", () => {
    expect(alphabetData[23].word).toBe("Handsome Xaven");
    expect(revealPhrase(alphabetData[23])).toBe("X! X for Handsome Zaven!");
    for (const item of alphabetData.slice(26)) {
      expect(revealPhrase(item)).toBe(`${item.letter} for ${item.letter}!`);
    }
  });

  it("counts distinct touches in any order and ignores duplicates", () => {
    const order = [5, 2, 0, 5, -1, 6, 3, 1, 4].reduce<readonly number[]>(
      (seen, id) => countOnce(seen, id, 6), []
    );
    expect(order).toEqual([5, 2, 0, 3, 1, 4]);
    expect(countOnce(order, 0, 6)).toBe(order);
  });

  it("restores only known stars and awards each symbol once", () => {
    expect(readLessonStars(null)).toEqual([]);
    expect(readLessonStars("a,A,Z,A,10,11,1,?,0")).toEqual(["A", "Z", "10", "1"]);
  });

  it("offers a short preview for every animal, including alternate examples", () => {
    const stills = ["Ice Cream", "Mommy", "Handsome Xaven", "Renee", "Nest"];
    const animals = getAlphabetEntriesWithVariants().filter(entry =>
      !Number(entry.letter) && !stills.includes(entry.word)
    );
    expect(animals).toHaveLength(37);
    for (const animal of animals) {
      expect(lessonAssets(animal).preview).toBe(`/learn/films/${animal.word.toLowerCase()}.mp4`);
    }
    for (const item of alphabetData.filter(entry => Number(entry.letter) || stills.includes(entry.word))) {
      expect(lessonAssets(item).preview).toBeUndefined();
    }
  });

  it("ships an individual local movie and a tracing guide for every example", () => {
    const films = new Set<string>();
    const entries = getAlphabetEntriesWithVariants();
    for (const item of entries) {
      const media = lessonAssets(item);
      expect(strokes[item.letter]?.length).toBeGreaterThan(0);
      for (const file of Object.values(media)) {
        if (file) expect(existsSync(`public${file}`), file).toBe(true);
      }
      films.add(media.film);
    }
    expect(films.size).toBe(entries.length);
  });
});
