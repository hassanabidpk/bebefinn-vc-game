import {
  createMemoryBoard, isBoardCleared, MEMORY_MATCH_ANIMALS, pairCountForRound,
  type MemoryMatchBoard,
} from "./memory-match-data";

export const MEMORY_SAVE = "ocean-buddy-match-v1";
export interface MemoryRun {
  board: MemoryMatchBoard;
  toys: string[];
  prize: string | null;
}

export function dealMemoryRun(round = 0, toys: string[] = []): MemoryRun {
  return { board: createMemoryBoard(round, Math.random, toys), toys, prize: null };
}

/** Favor the most recent pair the child hasn't collected yet. */
export function openTreasure(run: MemoryRun): MemoryRun {
  const { board, toys, prize } = run;
  if (prize || !isBoardCleared(board)) return run;
  const pairs = [...board.matched].reverse().map(id => board.cards.find(card => card.id === id)!.word);
  const toy = pairs.find(word => !toys.includes(word)) ?? pairs[0];
  return { board, toys: toys.includes(toy) ? toys : [...toys, toy], prize: toy };
}

export function saveMemoryRun({ board, toys, prize }: MemoryRun) {
  return JSON.stringify({
    round: board.round, toys, prize,
    words: board.cards.map(card => card.word),
    pairs: board.matched.filter((_, i) => i % 2 === 0).map(id => board.cards.find(c => c.id === id)!.word),
  });
}

const animals = new Map(MEMORY_MATCH_ANIMALS.map(a => [a.word, a]));

function validWords(list: unknown): list is string[] {
  return Array.isArray(list) && list.every(word => animals.has(word));
}

/** Rebuild cards from trusted animal data. Only complete pairs stay face up. */
export function restoreMemoryRun(raw: string | null): MemoryRun {
  if (!raw) return dealMemoryRun();
  try {
    const { round, words, pairs, toys, prize } = JSON.parse(raw);
    const kept = validWords(toys) ? [...new Set(toys)] : [];
    if (!Number.isSafeInteger(round) || round < 0 || !validWords(words) ||
      words.length !== pairCountForRound(round) * 2 ||
      words.some(word => words.filter(w => w === word).length !== 2) ||
      !validWords(pairs) || pairs.some(word => !words.includes(word))) return dealMemoryRun(0, kept);
    const cards = words.map((word, id) => ({ ...animals.get(word)!, id }));
    const matched = [...new Set(pairs)].flatMap(word => cards.filter(c => c.word === word).map(c => c.id));
    const board = { round, cards, matched, faceUp: [] };
    const opened = isBoardCleared(board) && pairs.includes(prize) && kept.includes(prize);
    return { board, toys: kept, prize: opened ? prize : null };
  } catch { return dealMemoryRun(); }
}

export function twinHint(board: MemoryMatchBoard, misses: number, waiting: boolean) {
  if (board.faceUp.length !== 1 || (!waiting && misses < 2)) return;
  const first = board.cards.find(card => card.id === board.faceUp[0]);
  return board.cards.find(card => card.word === first?.word && card.id !== first.id)?.id;
}

export function memoryArt(name: string) {
  return "/match/" + name.toLowerCase() + ".webp";
}
