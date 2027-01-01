import { getAlphabetEntriesWithVariants } from "./alphabet-data";
import { lessonAssets } from "./lesson-adventure";

export const safariKey = "ocean-buddy-watch-find-v1";
export const safariLength = 3;
export const animals = getAlphabetEntriesWithVariants().flatMap(entry => {
  const { preview, picture, film } = lessonAssets(entry);
  if (!preview) return [];
  return [{ word: entry.word, letter: entry.letter, film, picture: picture ?? "/spelling/deer.png" }];
});
export type SafariAnimal = typeof animals[number];

export function readAlbum(raw: string | null) {
  const known = new Set(raw?.split(","));
  return animals.filter(a => known.has(a.word)).map(a => a.word);
}

/** Start near the open page, then prefer new animals with different initials. */
export function safariTrip(letter: string, collected: readonly string[], first?: SafariAnimal) {
  const at = Math.max(0, animals.findIndex(a => a.letter >= letter));
  const ordered = animals.slice(at).concat(animals.slice(0, at));
  const fresh = ordered.filter(a => !collected.includes(a.word));
  const trip = [first ?? fresh.find(a => a.letter === ordered[0].letter) ?? ordered[0]];
  for (const pool of [fresh, ordered]) {
    for (const animal of pool) {
      if (trip.length >= safariLength) return trip;
      if (trip.some(a => a.letter === animal.letter)) continue;
      trip.push(animal);
    }
  }
  return trip;
}

/** The spoken initial always identifies exactly one picture. */
export function safariChoices(target: SafariAnimal, count: 2 | 3, random = Math.random) {
  const result = [target];
  while (result.length < count) {
    const pool = animals.filter(a => !result.some(b => a.letter === b.letter));
    const animal = pool[Math.floor(random() * pool.length)];
    result.splice(Math.floor(random() * (result.length + 1)), 0, animal);
  }
  return result;
}

const en = {
  title: "Watch & Find", album: "My animals", choose: "Pick an animal", back: "Back to book",
  close: "Close", next: "Next", more: "Play again", find: "Find it!", replay: "Watch again",
  cheer: "You found them!", say: "Hear the clue", question: (word: string) => "Find the " + word.toLowerCase() + "!",
};
const ko: typeof en = {
  title: "보고 찾아요", album: "내 동물 친구들", choose: "동물을 골라요", back: "책으로 돌아가기",
  close: "닫기", next: "다음", more: "한 번 더", find: "찾아보기", replay: "다시 보기",
  cheer: "모두 찾았어요!", say: "힌트 듣기", question: (word: string) => word + " 찾아요!",
};
export const safariWords = (language: string) => language.startsWith("ko") ? ko : en;
