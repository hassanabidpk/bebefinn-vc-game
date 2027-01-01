export const PUZZLE_SAVE = "ocean-buddy-jigsaw-v1";
export const puzzlePictures = [
  { id: "fish", en: "Fish", ko: "물고기", scene: "ocean" },
  { id: "tiger", en: "Tiger", ko: "호랑이", scene: "jungle" },
  { id: "butterfly", en: "Butterfly", ko: "나비", scene: "meadow" },
  { id: "whale", en: "Whale", ko: "고래", scene: "ocean" },
  { id: "elephant", en: "Elephant", ko: "코끼리", scene: "jungle" },
  { id: "penguin", en: "Penguin", ko: "펭귄", scene: "ice" },
  { id: "unicorn", en: "Unicorn", ko: "유니콘", scene: "meadow" },
  { id: "jellyfish", en: "Jellyfish", ko: "해파리", scene: "ocean" },
] as const;
export const puzzleSizes = [2, 4, 6, 9] as const;
export type Size = typeof puzzleSizes[number];
export type Picture = typeof puzzlePictures[number];

export interface Puzzle {
  picture: number;
  size: Size;
  order: number[];
  placed: number[];
  completed: number[];
}

export function dealPuzzle(picture: number, size: Size, completed: number[], random = Math.random): Puzzle {
  const order = Array.from({ length: size }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const other = Math.floor(random() * (i + 1));
    [order[other],order[i]] = [order[i],order[other]];
  }
  if (order.every((value,i) => value === i)) order.reverse();
  return { picture, size, order, placed: [], completed };
}

function validIds(value: unknown, max: number): number[] {
  return Array.isArray(value) ? [...new Set(value.filter(id => Number.isInteger(id) && id >= 0 && id < max))] : [];
}

export function parsePuzzle(raw: string | null): Puzzle {
  try {
    const { picture, size, order, placed, completed } = JSON.parse(raw ?? "{}");
    const earned = validIds(completed, puzzlePictures.length);
    if (!Number.isInteger(picture) || !puzzlePictures[picture] || !puzzleSizes.includes(size)) {
      return dealPuzzle(0, 4, earned);
    }
    const pieces = validIds(order, size);
    if (pieces.length !== size) return dealPuzzle(picture, size, earned);
    // Replay legal moves so a damaged save cannot trap a hidden piece behind a filled hole.
    return validIds(placed, size).reduce<Puzzle>((p, id) => fitPiece(p, id, id),
      { picture, size, order: pieces, placed: [], completed: earned });
  } catch { return dealPuzzle(0, 4, []); }
}

/** Keep the tray stable as each empty space takes the next available piece. */
export function trayFor(puzzle: Puzzle) {
  const slots: (number | null)[] = puzzle.order.slice(0,4);
  let next = slots.length;
  for (const id of puzzle.placed) {
    const index = slots.indexOf(id);
    if (index >= 0) slots[index] = puzzle.order[next++] ?? null;
  }
  return slots;
}

export function fitPiece(puzzle: Puzzle, piece: number, hole: number): Puzzle {
  if (piece !== hole || !trayFor(puzzle).includes(piece)) return puzzle;
  const placed = [...puzzle.placed, piece];
  const earned = placed.length === puzzle.size && !puzzle.completed.includes(puzzle.picture);
  return { ...puzzle, placed, completed: earned ? [...puzzle.completed, puzzle.picture] : puzzle.completed };
}

export function gridFor(size: Size) {
  const columns = size <= 4 ? 2 : 3;
  return { columns, rows: size / columns };
}

export function edgesFor(id: number, size: Size) {
  const { columns, rows } = gridFor(size);
  const x = id % columns, y = Math.floor(id / columns);
  const sign = (x+y) % 2 === 0 ? 1 : -1;
  return [y === 0 ? 0 : -sign, x === columns-1 ? 0 : sign,
    y === rows-1 ? 0 : -sign, x === 0 ? 0 : sign];
}

/** Draw clockwise. Each shared edge uses the same symmetric curve in reverse. */
export function piecePath(id: number, size: Size) {
  const corners = [[0,0],[100,0],[100,100],[0,100],[0,0]];
  return "M0 0 " + edgesFor(id,size).map((sign,i) => {
    const [x,y] = corners[i], [endX,endY] = corners[i+1];
    const dx = (endX-x)/100, dy = (endY-y)/100;
    const point = (t: number, normal = 0) =>
      (x + t*dx + sign*normal*dy) + " " + (y + t*dy - sign*normal*dx);
    if (!sign) return "L" + point(100);
    return `L${point(35)} C${point(48)} ${point(28,20)} ${point(50,20)}
      C${point(72,20)} ${point(52)} ${point(65)} L${point(100)}`;
  }).join(" ") + " Z";
}

export function nearSlot(x: number, y: number, rect: { left: number; top: number; width: number; height: number }) {
  return Math.abs(x - rect.left - rect.width/2) <= rect.width * .67 &&
    Math.abs(y - rect.top - rect.height/2) <= rect.height * .67;
}

const en = {
  home: "Back home", gallery: "Pick a puzzle", hint: "Show a hint", play: "Play video", again: "Play again",
  next: "Next", close: "Close", piece: "Piece", hole: "Space", count: "Pieces", complete: "You did it!",
  start: "Put the pieces together!", here: "Try the glowing spot!",
};
const ko: typeof en = {
  home: "홈으로", gallery: "퍼즐 고르기", hint: "힌트 보기", play: "영상 보기", again: "한 번 더",
  next: "다음", close: "닫기", piece: "조각", hole: "자리", count: "조각 수", complete: "잘했어요!",
  start: "퍼즐 조각을 맞춰 봐요!", here: "반짝이는 곳에 놓아 봐요!",
};
export const puzzleWords = (language: string) => language.startsWith("ko") ? ko : en;
