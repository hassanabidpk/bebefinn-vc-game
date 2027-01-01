import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  dealPuzzle, edgesFor, fitPiece, gridFor, nearSlot, parsePuzzle, piecePath,
  puzzlePictures, puzzleSizes, trayFor,
} from "./puzzle-time";
import { savedDiscoveries } from "./world-rewards";

describe("Puzzle Time", () => {
  it("pairs every animal illustration with a local video", () => {
    for (const { id } of puzzlePictures) {
      expect(existsSync("public/learn/cards/" + id + ".webp"), id).toBe(true);
      expect(existsSync("public/learn/films/" + id + ".mp4"), id).toBe(true);
    }
    expect(savedDiscoveries("puzzle,dive,puzzle").sort()).toEqual(["dive","puzzle"]);
  });

  it("uses flat borders and complementary tabs on every shared edge", () => {
    for (const size of puzzleSizes) {
      const { rows, columns } = gridFor(size);
      expect(rows * columns).toBe(size);
      for (let id = 0; id < size; id++) {
        const [top,right,bottom,left] = edgesFor(id,size);
        if (id < columns) expect(top).toBe(0);
        if (id % columns === 0) expect(left).toBe(0);
        expect(right).toBe(id % columns === columns - 1 ? 0 : -edgesFor(id + 1,size)[3]);
        expect(bottom).toBe(id + columns >= size ? 0 : -edgesFor(id + columns,size)[0]);
        expect(piecePath(id,size)).toMatch(/^M0 0 [MLC0-9 .\s-]+Z$/);
      }
    }
  });

  it("deals every piece once, replaces only the used spot and keeps progress after reload", () => {
    for (const size of puzzleSizes) {
      let game = dealPuzzle(1, size, [], () => .999);
      expect(game.order).not.toEqual(Array.from({length:size},(_,i) => i));
      const seen = new Set<number>();
      for (let step = 0; step < size; step++) {
        const tray = trayFor(game);
        const slot = tray.findLastIndex(id => id !== null);
        const piece = tray[slot]!;
        expect(piece).toBeTypeOf("number");
        expect(seen.has(piece)).toBe(false);
        expect(fitPiece(game,piece,(piece+1)%size)).toBe(game);
        seen.add(piece);
        game = fitPiece(game,piece,piece);
        expect(fitPiece(game,piece,piece)).toBe(game);
        expect(parsePuzzle(JSON.stringify(game))).toEqual(game);
        tray.forEach((value,i) => { if (i !== slot) expect(trayFor(game)[i]).toBe(value); });
      }
      expect(seen.size).toBe(size);
      expect(game.completed).toEqual([1]);
    }
  });

  it("rejects invalid saves and impossible placements", () => {
    for (const raw of [null,"broken",'{"size":8}', '{"picture":-1,"size":2}']) {
      expect(parsePuzzle(raw)).toMatchObject({ picture: 0, size: 4, placed: [] });
    }
    const original = dealPuzzle(2, 9, []);
    const hidden = original.order[7];
    expect(fitPiece(original, hidden, hidden)).toBe(original);
    const first = original.order[0];
    const restored = parsePuzzle(JSON.stringify({ ...original, placed: [-1,9,hidden,first,first] }));
    expect(restored.placed).toEqual([first]);
  });

  it("allows a near miss, without accepting a neighboring center", () => {
    const box = {left:20,top:10,width:100,height:80};
    expect(nearSlot(130,50,box)).toBe(true);
    expect(nearSlot(170,50,box)).toBe(false);
    expect(nearSlot(70,130,box)).toBe(false);
  });
});
