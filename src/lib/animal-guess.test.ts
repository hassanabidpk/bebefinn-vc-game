import { describe, expect, it } from "vitest";
import { animalChoices, findAnimalGuessIndex, pickAnimalTargetIndex } from "./animal-guess";

const animals = [
  { letter: "E" },
  { letter: "L" },
  { letter: "D" },
  { letter: "Z" },
];

describe("findAnimalGuessIndex", () => {
  it("accepts the animal's first letter in either case", () => {
    expect(findAnimalGuessIndex("l", animals)).toBe(1);
    expect(findAnimalGuessIndex("L", animals)).toBe(1);
  });

  it("can select a visible distractor as a wrong keyboard guess", () => {
    expect(findAnimalGuessIndex("d", animals)).toBe(2);
  });

  it("ignores keys that do not represent a visible animal", () => {
    expect(findAnimalGuessIndex("ArrowLeft", animals)).toBe(-1);
    expect(findAnimalGuessIndex("q", animals)).toBe(-1);
  });
});

describe("pickAnimalTargetIndex", () => {
  const targets = "ABCDEFGH".split("").map((word) => ({ word }));

  it("excludes the six most recent targets", () => {
    expect(pickAnimalTargetIndex(targets, ["A", "B", "C", "D", "E", "F"], () => 0)).toBe(6);
    expect(pickAnimalTargetIndex(targets, ["A", "B", "C", "D", "E", "F"], () => 0.99)).toBe(7);
  });

  it("always leaves one candidate for a small animal pool", () => {
    expect(pickAnimalTargetIndex([{ word: "Cat" }, { word: "Dog" }], ["Cat"], () => 0)).toBe(1);
  });

  it("returns -1 for an empty pool", () => {
    expect(pickAnimalTargetIndex([], [], () => 0)).toBe(-1);
  });
});

it("grows from two to four choices and keeps same-letter variants apart", () => {
  const pool = [animals[0], ...animals];
  for (const wins of [0, 1, 2, 3, 4, 10]) {
    const choices = animalChoices(pool, 1, wins, () => 0);
    expect(choices[0]).toBe(pool[1]);
    expect(choices.length).toBe(Math.min(4, 2 + Math.floor(wins / 2)));
    expect(new Set(choices.map(item => item.letter)).size).toBe(choices.length);
  }
});
