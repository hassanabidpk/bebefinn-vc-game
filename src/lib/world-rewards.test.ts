import { describe, expect, it } from "vitest";
import { earnedDecorations, savedDiscoveries } from "./world-rewards";
import { gamePages } from "./game-library";

describe("decorating rewards", () => {
  it("counts each known game once", () => {
    expect(savedDiscoveries("lesson,lesson,echo,other")).toEqual(["lesson","echo"]);
    expect(earnedDecorations(["echo","echo","echo"])).toHaveLength(1);
  });
  it("unlocks in steps with no penalty for repeating a game", () => {
    const games = gamePages.flat();
    expect([0,1,2,3,4,5,7,8,18].map(n => earnedDecorations(games.slice(0,n)).length))
      .toEqual([0,1,1,2,2,3,3,4,4]);
  });
});
