const en = {
  home: "Back home", title: "ABC Adventure", numbers: "Numbers", hear: "Hear it again", another: "Another example",
  letter: "Which letter?", quantity: "How many?", count: "Tap to count", again: "Count again",
  sound: "Turn on sound", play: "Play video",
  movie: "Watch the lesson", clip: "More videos", close: "Close", pick: "Choose a lesson",
  music: "Music", about: "Discover", trace: "Trace it", clear: "Start again",
  previous: "Previous", next: "Next", finish: "Finish", picture: "Back to picture",
  earned: "Stars earned", retry: "Try again", replay: "Replay",
  sea: ["Turtle", "Clownfish", "Sea star", "Jellyfish", "Crab", "Seal", "Pufferfish", "Octopus", "Ray", "Shell"],
};
const ko: typeof en = {
  home: "홈으로", title: "ABC 모험", numbers: "숫자 놀이", hear: "다시 듣기", another: "다른 예시",
  letter: "어떤 글자일까요?", quantity: "몇 개일까요?", count: "눌러서 세어 봐요", again: "다시 세기",
  sound: "소리 켜기", play: "영상 재생",
  movie: "영상 보기", clip: "다른 영상", close: "닫기", pick: "골라 봐요",
  music: "배경 음악", about: "더 알아보기", trace: "따라 써요", clear: "처음부터",
  previous: "이전", next: "다음", finish: "완료", picture: "그림으로 돌아가기",
  earned: "모은 별", retry: "다시 시도", replay: "다시 보기",
  sea: ["바다거북", "흰동가리", "불가사리", "해파리", "게", "물범", "복어", "문어", "가오리", "조개"],
};
export const lessonWords = (language: string) => language.startsWith("ko") ? ko : en;
