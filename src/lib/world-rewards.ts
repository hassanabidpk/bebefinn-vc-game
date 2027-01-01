import { gamePages, type Game } from "./game-library";
import { loadProgress } from "./progress-store";
import { readLessonStars } from "./lesson-adventure";
import { DASH_SAVE, parseDash } from "./dash-data";
import { mealsServed } from "./count-feed-data";
import { MEMORY_SAVE, restoreMemoryRun } from "./memory-treasures";
import { PATTERNS_KEY, parsePatterns } from "./patterns-progress";
import { parseReef } from "./reef-builder-data";

const key = "ocean-buddy-discoveries-v1";
export const treasures = [
  { games: 1, art: "/world/sub.webp" }, { games: 3, art: "/world/castle.webp" },
  { games: 5, art: "/world/ship.webp" }, { games: 8, art: "/world/whale.webp" },
] as const;

export function savedDiscoveries(raw: string | null): Game[] {
  const ids = new Set(raw?.split(","));
  return gamePages.flat().filter(id => ids.has(id));
}

export function earnedDecorations(games: readonly Game[]) {
  const count = new Set(games).size;
  return treasures.filter(item => count >= item.games);
}

export function markDiscovery(game: Game) {
  try {
    const games = savedDiscoveries(localStorage.getItem(key));
    if (!games.includes(game)) localStorage.setItem(key, [...games,game].join(","));
  } catch { /* No storage required to play. */ }
}

/** Count distinct activities. Include existing saves so returning players keep their rewards. */
export function worldDiscoveries(): Game[] {
  const found = new Set<Game>();
  const stickers = loadProgress();
  if (stickers.danceMoves.length) found.add("dance");
  if (stickers.rescueLetters.length) found.add("rescue");
  if (stickers.spellWords.length) found.add("spelling");
  if (mealsServed() > 0) found.add("count");
  try {
    for (const game of savedDiscoveries(localStorage.getItem(key))) found.add(game);
    for (const star of readLessonStars(localStorage.getItem("ocean-buddy-lesson-stars-v1"))) {
      found.add(Number(star) ? "numbers" : "lesson");
    }
    if (parseDash(localStorage.getItem(DASH_SAVE)).wins) found.add("dash");
    const match = localStorage.getItem(MEMORY_SAVE);
    if (match && restoreMemoryRun(match).toys.length) found.add("match");
    const patterns = localStorage.getItem(PATTERNS_KEY);
    if (patterns) {
      const { pearls, bracelets } = parsePatterns(patterns);
      if (pearls || bracelets) found.add("patterns");
    }
    const reef = parseReef(localStorage.getItem("ocean-buddy-builder-v1"));
    if (reef.earned.length || reef.placed) found.add("builder");
  } catch { /* Storage may be unavailable. */ }
  return [...found];
}
