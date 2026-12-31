export type DashCategory = "color" | "number" | "letter";

export const DASH_COLORS = [
  { id: "red", hex: "#ed253e", symbol: "♥" },
  { id: "blue", hex: "#1161e6", symbol: "◆" },
  { id: "yellow", hex: "#ffce12", symbol: "★" },
  { id: "green", hex: "#149745", symbol: "♣" },
  { id: "purple", hex: "#8831db", symbol: "☾" },
  { id: "orange", hex: "#ff770d", symbol: "▲" },
] as const;
export type Rider = typeof DASH_COLORS[number]["id"];
export const DASH_RIDERS = DASH_COLORS.map(color => color.id);
export const DASH_LANES = 3;
export const DASH_GOAL = 4;
export const DASH_SAVE = "ocean-buddy-dash-v1";
const NUMBERS = Array.from({ length: 10 }, (_, i) => String(i + 1));
const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
export const TRACKS = { color: "island", number: "frost", letter: "glow" } as const;

export interface DashRider { lane: number; rider: Rider; value: string }
export interface DashWave { category: DashCategory; target: string; riders: DashRider[] }
export interface DashProgress { wins: number; egg: Rider | null }

export function categoryFor(wins: number): DashCategory {
  return (["color", "number", "letter"] as const)[Math.floor(wins / DASH_GOAL) % 3];
}

export function parseDash(raw: string | null): DashProgress {
  const fresh = { wins: 0, egg: null };
  try {
    const data = JSON.parse(raw ?? "null");
    if (!Number.isSafeInteger(data?.wins) || data.wins < 0) return fresh;
    const pending = data.wins > 0 && data.wins % DASH_GOAL === 0 && DASH_RIDERS.includes(data.egg);
    return { wins: data.wins, egg: pending ? data.egg : null };
  } catch { return fresh; }
}

export function catchRider(progress: DashProgress, winner: Rider): DashProgress {
  if (progress.egg) return progress;
  const wins = progress.wins + 1;
  return { wins, egg: wins % DASH_GOAL === 0 ? winner : null };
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

/** The last winning driver hatches. Favor a new friend until the set is complete. */
export function buildWave(wins: number, random: () => number = Math.random,
  previousTarget?: string, collected: readonly Rider[] = []): DashWave {
  const category = categoryFor(wins);
  const missing = DASH_RIDERS.filter(id => !collected.includes(id));
  const last = (wins + 1) % DASH_GOAL === 0;
  const pool = last && missing.length ? missing : DASH_RIDERS;
  // Leave the final uncollected color available for the egg without repeating the clue.
  const candidates = pool.filter(id => category !== "color" ||
    (id !== previousTarget && !(wins % DASH_GOAL === DASH_GOAL - 2 && missing.length === 1 && missing[0] === id)));
  const winner = pick(candidates.length ? candidates : pool, random);
  const drivers = [winner, ...shuffle(DASH_RIDERS.filter(id => id !== winner), random).slice(0, DASH_LANES - 1)];
  const symbols = category === "letter" ? LETTERS : NUMBERS;
  const values = category === "color" ? drivers : shuffle(symbols.filter(s => s !== previousTarget), random);
  const riders = shuffle(drivers.map((rider, i) => ({ rider, value: values[i] })), random)
    .map((r, lane) => ({ ...r, lane }));
  return { category, target: values[0], riders };
}

/** Seconds per pass. On a long pause the cars slow down and the target lights up. */
export function dashDuration(streak: number, missedLaps = 0): number {
  return Math.min(10, Math.max(3.2, 7 - streak * 0.4) + missedLaps * 2);
}

/** Normalized horizontal travel within the space left after reserving the kart width. */
export function lanePosition(lane: number, phase: number) {
  return .5 + .46 * Math.sin(phase + (lane - 1) * Math.PI * 2 / DASH_LANES);
}

export function dashPrompt(wave: DashWave, language = "en"): string {
  if (language.startsWith("ko")) {
    const colors: Record<string, string> = {
      red: "빨강", blue: "파랑", yellow: "노랑", green: "초록", purple: "보라", orange: "주황",
    };
    return (colors[wave.target] ?? wave.target) + " 찾기!";
  }
  return wave.category === "color" ? `Tap ${wave.target}!` : `Find ${wave.target}!`;
}

/** One star per lane, starting above or below the kart. */
export function starRoute(random: () => number = Math.random) {
  const first = random() < .5 ? 0 : 2;
  return [first, 1, 2 - first];
}

export function steeringLane(y: number, height: number) {
  return Math.max(0, Math.min(DASH_LANES - 1, Math.floor(y / height * DASH_LANES)));
}
