import { describe, expect, it } from "vitest";
import { guessChoices, isCorrectLessonGuess, lessonGuessFromKey } from "./lesson-guess";

describe("lessonGuessFromKey", () => {
  it("normalises alphabet guesses", () => {
    expect(lessonGuessFromKey("d")).toBe("D");
    expect(lessonGuessFromKey("D")).toBe("D");
  });

  it("supports number lessons including 10", () => {
    expect(lessonGuessFromKey("4")).toBe("4");
    expect(lessonGuessFromKey("0")).toBe("10");
  });

  it("ignores navigation and modifier keys", () => {
    expect(lessonGuessFromKey("ArrowRight")).toBeNull();
    expect(lessonGuessFromKey("Shift")).toBeNull();
  });
});

describe("isCorrectLessonGuess", () => {
  it("accepts the first letter for a word lesson", () => {
    expect(isCorrectLessonGuess("d", "D")).toBe(true);
    expect(isCorrectLessonGuess("b", "D")).toBe(false);
  });
});

describe("touch guesses", () => {
  it("always offers the answer and one distinct choice of the same type", () => {
    for (const answer of [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ123456789", "10"]) {
      for (const value of [0, 0.999]) {
        const pair = guessChoices(answer, () => value);
        expect(new Set(pair).size).toBe(2);
        expect(pair[value === 0 ? 0 : 1]).toBe(answer);
        expect(pair.every(choice => /^\d+$/.test(choice) === /^\d+$/.test(answer))).toBe(true);
      }
    }
  });
});
