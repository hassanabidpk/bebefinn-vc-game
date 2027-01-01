import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  createMemoryBoard, flipMemoryCard, MEMORY_MATCH_ANIMALS, MEMORY_MATCH_THEMES,
  type MemoryMatchBoard,
} from "./memory-match-data";
import { memoryArt, openTreasure, restoreMemoryRun, saveMemoryRun, twinHint } from "./memory-treasures";
import { memoryWords } from "./memory-words";

function finish(board: MemoryMatchBoard) {
  for (const card of [...board.cards].sort((a,b) => a.id - b.id)) {
    board = flipMemoryCard(board, card.id).board;
  }
  return board;
}

describe("Memory Match treasure chest", () => {
  it("includes every illustrated world, card and Korean animal name", () => {
    const worlds = MEMORY_MATCH_THEMES.flatMap(t => [t.id, t.id + "-tall", t.back]);
    for (const name of ["chest", ...worlds, ...MEMORY_MATCH_ANIMALS.map(a => a.word)]) {
      expect(existsSync(join(process.cwd(), "public", memoryArt(name))), name).toBe(true);
    }
    for (const animal of MEMORY_MATCH_ANIMALS) {
      expect(memoryWords("ko").name(animal.word)).not.toBe(animal.word);
    }
  });

  it("only points to the hidden twin after two misses or a long wait", () => {
    const board = createMemoryBoard(0);
    expect(twinHint(board, 2, true)).toBeUndefined();
    const one = flipMemoryCard(board, 0).board;
    expect(twinHint(one, 1, false)).toBeUndefined();
    expect(twinHint(one, 2, false)).toBe(1);
    expect(twinHint(one, 0, true)).toBe(1);
    expect(twinHint(flipMemoryCard(one, 2).board, 2, true)).toBeUndefined();
    expect(twinHint(flipMemoryCard(one, 1).board, 2, true)).toBeUndefined();
  });

  it("keeps each pair in its original position and covers unfinished turns", () => {
    let board = createMemoryBoard(2);
    for (const id of [2,3,0]) board = flipMemoryCard(board, id).board;
    const run = { board, toys: ["Bear"], prize: null };
    expect(openTreasure(run)).toBe(run);
    const restored = restoreMemoryRun(saveMemoryRun(run));
    expect(restored.board.cards.map(c => c.word)).toEqual(board.cards.map(c => c.word));
    expect(restored.board.faceUp).toEqual([]);
    expect(restored.board.matched.map(id => restored.board.cards[id].word)).toEqual(
      board.matched.map(id => board.cards.find(c => c.id === id)!.word)
    );
    expect(restored.toys).toEqual(run.toys);
  });

  it("grants one new toy per chest even on repeated small boards, without double rewards", () => {
    let toys: string[] = [];
    for (let i = 0; i <= MEMORY_MATCH_ANIMALS.length; i++) {
      const board = finish(createMemoryBoard(0, () => .15, toys));
      const pending = restoreMemoryRun(saveMemoryRun({ board, toys, prize: null }));
      const earned = openTreasure(pending);
      expect(earned.toys.length).toBe(Math.min(i + 1, MEMORY_MATCH_ANIMALS.length));
      expect(earned.board.cards.some(c => c.word === earned.prize)).toBe(true);
      expect(openTreasure(earned)).toBe(earned);
      const reloaded = restoreMemoryRun(saveMemoryRun(earned));
      expect(reloaded.prize).toBe(earned.prize);
      expect(openTreasure(reloaded)).toBe(reloaded);
      toys = earned.toys;
    }
    expect(new Set(toys).size).toBe(MEMORY_MATCH_ANIMALS.length);
  });

  it("repairs incomplete and damaged saves without trusting asset paths", () => {
    for (const raw of [null, "oops", "{}", '{"round":-1}', '{"words":["../"],"pairs":[null]}']) {
      expect(restoreMemoryRun(raw).board.cards).toHaveLength(4);
    }
    const invalid = { round: 0, toys: ["Cat","Cat"], words: ["Fish","Fish","Cat","Cat"],
      pairs: ["Cat","Cat"], prize: "Cat" };
    const restored = restoreMemoryRun(JSON.stringify(invalid));
    expect(restored.board.matched).toHaveLength(2);
    expect(restored.toys).toEqual(["Cat"]);
    expect(restored.prize).toBeNull();
  });
});
