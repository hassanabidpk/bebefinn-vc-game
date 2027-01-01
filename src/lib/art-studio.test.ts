import { describe, it, expect } from "vitest";
import { parseStudio, readSketches, seaToys } from "./art-studio";

describe("creative play saves", () => {
  it("keeps sticker coordinates inside the stage and only restores game artwork", () => {
    const cutout = { art: seaToys[0], x: -30, y: 125 };
    const raw = JSON.stringify([null, cutout, { ...cutout, art: "/other.webp" }, { ...cutout, x: null }]);
    expect(parseStudio(raw)).toEqual([{ art: seaToys[0], x: 10, y: 84 }]);
    expect(parseStudio(JSON.stringify(Array(14).fill(cutout)))).toHaveLength(12);
    expect(parseStudio("broken")).toEqual([]);
  });
  it("accepts only small local canvas previews", () => {
    const preview = "data:image/webp;base64,YQ==";
    expect(readSketches(JSON.stringify(["other", 7, preview, "data:image/svg+xml;base64,YQ=="]))).toEqual([preview]);
    expect(readSketches(JSON.stringify(Array(14).fill(preview)))).toHaveLength(12);
    expect(readSketches("{}")).toEqual([]);
  });
});
