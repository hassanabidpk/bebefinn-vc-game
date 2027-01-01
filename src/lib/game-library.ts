/** Row-major order of the illustrations in each six-cover sprite sheet. */
export const gamePages = [
  ["lesson", "dash", "count", "match", "dance", "color"],
  ["rescue", "shapes", "patterns", "builder", "draw", "play"],
  ["listen", "spelling", "notepad", "numbers", "echo", "stickers"],
] as const;

export const allGames = [...gamePages.flat(), "dive", "puzzle"] as const;
export type Game = typeof allGames[number];

export const libraryMessages = {
  en: {
    games: {
      puzzle: "Puzzle Time", dive: "Ocean Adventure", lesson: "ABC Adventure", dash: "Dino Dash", count: "Count & Feed",
      match: "Memory Match", dance: "Dance Party", color: "Coloring Book",
      rescue: "Letter Rescue", shapes: "Shape Sort", patterns: "Patterns",
      builder: "Reef Builder", draw: "Draw Along", play: "Animal Hunt",
      listen: "Listen Along", spelling: "Spelling", notepad: "Notepad",
      numbers: "Numbers", echo: "Pearl Echo", stickers: "Sticker Book",
    },
    cafe: { again: "Say it again", next: "Next friend", award: "Star chef!", served: "Friends fed",
      Octopus: "Octopus", Turtle: "Turtle", Whale: "Whale", Fish: "Fish", Shark: "Shark",
      crab: "Crab", seaweed: "Seaweed", shrimp: "Shrimp", worm: "Worm", fish: "Fish" },
    letterGuess: "Which letter?", numberGuess: "How many fish?", hint: "Show a hint",
    showReef: "Watch your reef", close: "Close", undo: "Undo", friends: "Animal friends", rescued: "Rescued letters", words: "Spelled words", moves: "Dance moves",
    stickers: "Stickers", music: "Game music", surprise: "Pick a surprise game",
    previous: "Previous games", next: "More games", page: "Games page",
    watch: "Watch the pearls", repeat: "Your turn!", cheer: "You did it!",
    colors: ["Pink", "Gold", "Blue"], replay: "Play the pattern again", home: "Back home",
  },
  ko: {
    games: {
      puzzle: "퍼즐 놀이", dive: "바다 모험", lesson: "ABC 모험", dash: "공룡 달리기", count: "먹이 주기",
      match: "짝 맞추기", dance: "댄스 파티", color: "색칠놀이",
      rescue: "글자 구출", shapes: "모양 맞추기", patterns: "규칙 찾기",
      builder: "산호초 만들기", draw: "따라 그리기", play: "동물 찾기",
      listen: "듣기 놀이", spelling: "단어 맞추기", notepad: "메모장",
      numbers: "숫자 놀이", echo: "진주 메아리", stickers: "스티커북",
    },
    cafe: { again: "다시 듣기", next: "다음 친구", award: "최고의 요리사!", served: "먹이를 준 친구",
      Octopus: "문어", Turtle: "거북이", Whale: "고래", Fish: "물고기", Shark: "상어",
      crab: "게", seaweed: "해초", shrimp: "새우", worm: "지렁이", fish: "물고기" },
    letterGuess: "어떤 글자일까요?", numberGuess: "물고기가 몇 마리일까요?", hint: "힌트 보기",
    showReef: "산호초 보기", close: "닫기", undo: "되돌리기", friends: "동물 친구들", rescued: "구출한 글자", words: "완성한 단어", moves: "춤 동작",
    stickers: "스티커", music: "배경 음악", surprise: "깜짝 게임",
    previous: "이전 게임", next: "다음 게임", page: "게임 페이지",
    watch: "진주를 잘 봐요", repeat: "따라 해 봐요!", cheer: "참 잘했어요!",
    colors: ["분홍", "노랑", "파랑"], replay: "다시 듣기", home: "홈으로",
  },
} as const;

export function getLibraryMessages(language: string) {
  return language.startsWith("ko") ? libraryMessages.ko : libraryMessages.en;
}
