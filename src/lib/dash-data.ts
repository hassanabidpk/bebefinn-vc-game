/** Dino & Truck Dash: vehicles and dinos zoom across; tap the one Ocean Buddy calls. */
export type DashCategory = "color" | "number" | "letter";

export const DASH_COLORS = [
  { id: "red", hex: "#FF4D4D" },
  { id: "blue", hex: "#3D8BFF" },
  { id: "yellow", hex: "#FFD21F" },
  { id: "green", hex: "#3CC46B" },
  { id: "purple", hex: "#A35CFF" },
  { id: "orange", hex: "#FF9326" },
] as const;
const NUMBERS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
const LETTERS = "ABCDEFGHIJKLMNOPRSTUW".split("");
export const DASH_RIDERS = [
  "fire", "police", "taxi", "tractor", "bus", "race", "rex", "sauropod", "ambulance", "pickup",
] as const;
export type Rider = (typeof DASH_RIDERS)[number];

export const DASH_LANES = 3;
export interface DashRider { id: number; lane: number; rider: Rider; value: string; delay: number }
export interface DashWave { category: DashCategory; target: string; riders: DashRider[] }

/** Colors first, then numbers, then letters: four catches each, then repeat. */
export function categoryFor(wins: number): DashCategory {
  return (["color", "number", "letter"] as const)[Math.floor(wins / 4) % 3];
}
function valuesFor(category: DashCategory): readonly string[] {
  return category === "color" ? DASH_COLORS.map(c => c.id) : category === "number" ? NUMBERS : LETTERS;
}
function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))];
}
function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** One wave: one rider per lane, exactly one carrying the target, never the same target twice in a row. */
export function buildWave(wins: number, random: () => number = Math.random, previousTarget?: string): DashWave {
  const category = categoryFor(wins);
  const values = valuesFor(category);
  const target = pick(values.filter(v => v !== previousTarget), random);
  const decoys = shuffle(values.filter(v => v !== target), random).slice(0, DASH_LANES - 1);
  const lanes = shuffle([0, 1, 2], random);
  const riders = shuffle([target, ...decoys], random).map((value, i) => ({
    id: i, lane: lanes[i], value, rider: pick(DASH_RIDERS, random),
    // Staggered starts so the riders don't move as one block.
    delay: Math.round(i * 0.6 * 10) / 10,
  }));
  return { category, target, riders };
}

/** Seconds to cross the screen: starts gentle, gets faster with each streak catch. */
export function dashDuration(streak: number, missedLaps = 0): number {
  return Math.min(10, Math.max(3.2, 7 - streak * 0.4) + missedLaps * 2);
}

export function dashPrompt(wave: DashWave): string {
  return wave.category === "color" ? `Tap ${wave.target}!` : `Find ${wave.target}!`;
}
