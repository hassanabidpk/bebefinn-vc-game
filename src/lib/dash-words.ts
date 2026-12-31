const en = {
  bonus: "Catch the stars!", lanes: ["Top", "Middle", "Bottom"], star: "Star",
  back: "Back home", hear: "Say it again", voice: "Voice", pause: "Hold the cars still", resume: "Let the cars move",
  stars: "Stars", egg: "Tap the egg!", next: "Race again", collection: "Dino drivers",
  racers: { red: "T. rex", blue: "Triceratops", yellow: "Brontosaurus", green: "Stegosaurus", purple: "Pterodactyl", orange: "Parasaurolophus" },
};
const ko: typeof en = {
  bonus: "별을 잡아요!", lanes: ["위", "가운데", "아래"], star: "별",
  back: "홈으로", hear: "다시 듣기", voice: "목소리", pause: "잠시 멈춤", resume: "계속하기",
  stars: "별", egg: "알을 톡 눌러 봐요!", next: "다시 달리기", collection: "공룡 친구들",
  racers: { red: "티라노사우루스", blue: "트리케라톱스", yellow: "브론토사우루스", green: "스테고사우루스", purple: "프테로닥틸루스", orange: "파라사우롤로푸스" },
};
export const dashWords = (language: string) => language.startsWith("ko") ? ko : en;
