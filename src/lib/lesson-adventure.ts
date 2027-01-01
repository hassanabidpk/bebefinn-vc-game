import { alphabetData, type AlphabetEntry } from "./alphabet-data";

export const LETTER_COUNT = 26;
export const NUMBER_FRIENDS = ["turtle", "clown", "star", "jelly", "crab", "seal", "puffer", "squid", "ray", "shell"] as const;
const original = new Set(["Mommy", "Handsome Xaven", "Deer"]);
const nonAnimals = new Set(["Ice Cream", "Mommy", "Handsome Xaven", "Renee", "Nest"]);

export function lessonTrack(index: number) {
  const numbers = index >= LETTER_COUNT;
  const start = numbers ? LETTER_COUNT : 0;
  const length = numbers ? NUMBER_FRIENDS.length : LETTER_COUNT;
  const position = index - start;
  return { numbers, start, length, position, first: position === 0, last: position === length - 1 };
}

export function lessonAssets(item: AlphabetEntry) {
  const { word, letter } = item;
  const n = Number(letter);
  if (n) return {
    picture: `/learn/sea/${NUMBER_FRIENDS[n - 1]}.webp`,
    film: `/learn/movies/sea-${n}.mp4`,
    preview: undefined,
  };
  const slug = word.toLowerCase().replaceAll(" ", "-");
  return {
    picture: original.has(word) ? undefined : `/learn/cards/${slug}.webp`,
    film: `/learn/movies/${slug}.mp4`,
    preview: nonAnimals.has(word) ? undefined : `/learn/films/${slug}.mp4`,
  };
}

export function revealPhrase(item: Pick<AlphabetEntry, "letter" | "word" | "spokenWord">) {
  const spoken = item.spokenWord ?? item.word;
  return Number(item.letter) ? `${item.letter} for ${spoken}!` : `${item.letter}! ${item.letter} for ${spoken}!`;
}

export function countOnce(order: readonly number[], id: number, total: number) {
  if (!Number.isInteger(id) || id < 0 || id >= total || order.includes(id)) return order;
  return [...order, id];
}

export function readLessonStars(raw: string | null): string[] {
  const valid = new Set(alphabetData.map(entry => entry.letter));
  return [...new Set((raw ?? "").split(",").filter(key => valid.has(key)))];
}
