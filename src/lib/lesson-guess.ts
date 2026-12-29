/** Convert one keyboard key into the lesson answer it represents. */
export function lessonGuessFromKey(key: string): string | null {
  if (/^[a-z]$/i.test(key)) return key.toUpperCase();
  if (/^[1-9]$/.test(key)) return key;
  if (key === "0") return "10";
  return null;
}

/** True when a keyboard key correctly answers the current lesson. */
export function isCorrectLessonGuess(key: string, answer: string): boolean {
  return lessonGuessFromKey(key) === answer.toUpperCase();
}

/** A matching pair of options, both from the same lesson family. */
export function guessChoices(answer: string, random = Math.random) {
  const pool = /^\d+$/.test(answer)
    ? Array.from({ length: 10 }, (_, i) => String(i + 1))
    : Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  const others = pool.filter(value => value !== answer);
  const other = others[Math.floor(random() * others.length)];
  return random() < 0.5 ? [answer, other] : [other, answer];
}
