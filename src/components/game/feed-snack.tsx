import { useId } from "react";
import type { CountFeedFood } from "@/lib/count-feed-data";

/** The order and the plates use the same large, outlined food shapes. */
export function FeedSnack({ food }: { food: CountFeedFood["one"] }) {
  const id = useId();
  const fill = `url(#${id})`;
  const [light,mid,dark] = {
    crab: ["#ffb937","#ff6031","#bb2a22"],
    seaweed: ["#d8ff65","#44d44e","#068256"],
    shrimp: ["#fff4ae","#ff864f","#d8413e"],
    worm: ["#ffb0d9","#f762a7","#ac2677"],
    fish: ["#bbffff","#34cefb","#185ecb"]
  }[food];
  return <svg className="feed-snack" viewBox="0 0 100 100" aria-hidden="true" stroke={dark} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill={fill}>
    <defs>
      <linearGradient id={id} x2="0" y2="1">
        <stop stopColor={light}/><stop offset=".56" stopColor={mid}/><stop offset="1" stopColor={dark}/>
      </linearGradient>
    </defs>
    {food === "crab" && <>
      {[-1,1].map(s => <g key={s} transform={s === -1 ? "translate(100 0) scale(-1 1)" : ""}>
        <path d="M30 51 Q12 46 13 33 M26 55 Q9 52 6 63 M28 64 Q13 63 11 76 M34 69 Q22 72 22 84" strokeWidth="7" fill="none"/>
        <path d="M7 16 Q-2 40 17 41 Q36 39 29 14 L18 28Z"/>
        <path d="M10 29l1 4" stroke="#fff1ba" strokeWidth="4"/>
      </g>)}
      <path d="M18 54C19 27 81 27 82 54Q82 79 50 79Q18 79 18 54Z"/>
      <path d="M31 46Q38 41 50 41" stroke="#fff1ba" fill="none" strokeWidth="5"/>
      <path d="M43 69Q50 72 57 69" stroke="#ffbb62" fill="none"/>
    </>}
    {food === "seaweed" && <>
      <path d="M48 88Q13 82 16 58C19 40 4 37 11 27Q21 17 31 37Q40 48 47 72Z"/>
      <path d="M50 90Q79 91 80 65C79 41 98 40 89 25Q74 15 65 40Q55 51 50 90Z"/>
      <path d="M49 91C33 78 39 65 33 53C26 41 44 35 39 21C34 2 62 3 63 24C65 37 55 42 61 56Q67 73 49 91Z"/>
      <path d="M47 83Q53 70 48 55T51 23M36 75L23 43M64 77L79 44" fill="none" stroke="#e5ff8d"/>
    </>}
    {food === "fish" && <>
      <path d="M32 43Q34 15 60 21L54 39M34 63Q42 84 59 76L55 61M65 50L90 29Q84 50 90 71Z"/>
      <path d="M7 50Q35 8 76 50Q35 92 7 50Z"/>
      <path d="M33 37Q43 50 33 63M51 50L42 47" stroke="#e9ffff" fill="none"/>
      <circle cx="24" cy="48" r="4" fill="#123d74" stroke="none"/>
    </>}
    {food === "shrimp" && <>
      <path d="M51 73Q74 51 90 73L69 77L79 89Q63 93 51 73Z"/>
      <path d="M76 49C103 11 36 0 19 33C2 64 34 91 58 76L54 64Q27 59 42 39Q58 25 76 49Z"/>
      <path d="M55 36Q55 23 69 18M39 41Q33 31 20 36M36 55L18 59M45 63L32 75" stroke="#fff3c2" strokeWidth="6" fill="none"/>
      <circle cx="69" cy="31" r="4" stroke="none" fill="#66273e"/>
    </>}
    {food === "worm" && <>
      <path d="M17 63C28 23 52 94 62 52Q67 18 84 33" fill="none" strokeWidth="27"/>
      <path d="M17 63C28 23 52 94 62 52Q67 18 84 33" fill="none" stroke={fill} strokeWidth="21"/>
      <path d="M30 46L24 61M50 54L44 71M56 44L71 49" stroke="#bd3778" fill="none"/>
      <path d="M72 31Q76 25 83 29" fill="none" stroke="#fff3fb" strokeWidth="5"/>
    </>}
  </svg>;
}
