export const DIVE_SAVE = "ocean-buddy-dive-v1";

export const reefs = [
  { friend: "turtle", size: 3, art: "/learn/lagoon-wide.webp", tall: "/learn/lagoon-tall.webp" },
  { friend: "clown", size: 4, art: "/assets/images/reef.webp", tall: "/assets/images/reef-tall.webp" },
  { friend: "seal", size: 5, art: "/match/ocean.webp", tall: "/match/ocean-tall.webp" },
] as const;

export interface Dive {
  level: number;
  found: number;
  reunited: boolean;
}

export type Point = { x: number; y: number };

export function parseDive(raw: string | null): Dive {
  const first = { level: 0, found: 0, reunited: false };
  try {
    const data = JSON.parse(raw ?? "null");
    if (!Number.isSafeInteger(data?.level) || data.level < 0 || data.level >= reefs.length) return first;
    const total = reefs[data.level].size;
    if (!Number.isSafeInteger(data.found) || data.found < 0 || data.found > total) return first;
    return { level: data.level, found: data.found, reunited: data.found === total && data.reunited === true };
  } catch { return first; }
}

export function collect(dive: Dive, index: number): Dive {
  if (dive.reunited || index !== dive.found) return dive;
  if (index === reefs[dive.level].size) return { ...dive, reunited: true };
  return { ...dive, found: index + 1 };
}

export function nextDive(dive: Dive): Dive {
  if (!dive.reunited) return dive;
  return { level: (dive.level + 1) % reefs.length, found: 0, reunited: false };
}

/** Relative coordinates keep the sub, numbered pearls and friend in the same order after rotation. */
export function trail(level: number, tall: boolean): Point[] {
  const size = reefs[level].size;
  const wave = level === 1 ? [68, 28, 66, 30] : [29, 69, 26, 72, 31];
  const points = [{ x: 12, y: 52 }, ...wave.slice(0,size).map((y,i) => ({
    x: 12 + (i + 1) * 76 / (size + 1), y,
  })), { x: 88, y: 54 }];
  return tall ? points.map(p => ({ x: p.y, y: p.x })) : points;
}

/** Frame-rate independent easing, with a finite snap distance for exact arrivals. */
export function glide(from: Point, to: Point, elapsed: number, reduced: boolean): Point {
  const weight = 1 - Math.exp(-Math.min(64, elapsed) / 138);
  if (reduced || Math.hypot(to.x - from.x, to.y - from.y) < .4) return to;
  return { x: from.x + (to.x - from.x) * weight, y: from.y + (to.y - from.y) * weight };
}

export function distance(a: Point, b: Point, width: number, height: number) {
  return Math.hypot((a.x - b.x) * width / 100, (a.y - b.y) * height / 100);
}

const en = {
  home: "Back home", voice: "Voice", again: "Dive again", next: "Next dive", hint: "Hear the clue",
  friends: { turtle: "Turtle", clown: "Clownfish", seal: "Seal" },
  reunion: "All together!",
  places: ["Sunbeam Bay", "Coral Cove", "Moonlight Reef"],
  counts: ["One!", "Two!", "Three!", "Four!", "Five!"],
  clue: (n: number) => "Tap " + n + "!",
  visit: (name: string) => "Visit " + name + "!",
  welcome: (name: string) => "Hello, " + name + "!",
};
const ko: typeof en = {
  home: "홈으로", voice: "목소리", again: "다시 잠수", next: "다음 바다", hint: "힌트 듣기",
  friends: { turtle: "거북이", clown: "흰동가리", seal: "물범" },
  reunion: "모두 모였어요!",
  places: ["햇살 바다", "산호 만", "달빛 산호초"],
  counts: ["하나!", "둘!", "셋!", "넷!", "다섯!"],
  clue: n => n + " 찾기!",
  visit: name => name + " 만나러 가요!",
  welcome: name => "안녕, " + name + "!",
};
export const diveWords = (language: string) => language.startsWith("ko") ? ko : en;
