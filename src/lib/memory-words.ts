const names: Record<string, string> = {
  Alpaca: "알파카", Bear: "곰", Cat: "고양이", Dog: "강아지", Elephant: "코끼리", Fish: "물고기",
  Gorilla: "고릴라", Hippo: "하마", Jellyfish: "해파리", Kangaroo: "캥거루", Lion: "사자",
  Octopus: "문어", Panda: "판다", Quokka: "쿼카", Shark: "상어", Tiger: "호랑이", Unicorn: "유니콘",
  Vulture: "독수리", Whale: "고래", Yak: "야크", Zebra: "얼룩말",
};

const en = {
  home: "Back home", peek: "Peek at the cards", hide: "Hide the cards", look: "Take a peek!",
  start: "Find the twins!", together: "Twins!", treasure: "Tap the chest!", toys: "My toys",
  hidden: "Hidden card", matched: "Matched", next: "Next", repeat: "Play again", close: "Back to the game",
  round: "Round", pairs: "pairs found", loading: "Getting ready…", smaller: "Fewer cards",
  name: (word: string) => word,
  find: "Find my twin!", mystery: "Who is it?",
};
const ko: typeof en = {
  home: "홈으로", peek: "카드 살짝 보기", hide: "카드 가리기", look: "살짝 봐요!",
  start: "짝을 찾아요!", together: "짝꿍이에요!", treasure: "보물 상자를 톡!", toys: "내 장난감",
  hidden: "숨은 카드", matched: "짝을 찾았어요", next: "다음", repeat: "한 번 더", close: "게임으로 돌아가기",
  round: "단계", pairs: "쌍 완성", loading: "준비 중…", smaller: "카드 줄이기",
  name: word => names[word] ?? word,
  find: "내 짝은 어디 있지?", mystery: "누구일까요?",
};
export const memoryWords = (language: string) => language.startsWith("ko") ? ko : en;
