"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useGameAudio } from "@/hooks/use-game-audio";
import { useGameNarration } from "@/hooks/use-game-narration";
import { buildWave, DASH_COLORS, dashDuration, dashPrompt, type DashCategory, type DashWave, type Rider } from "@/lib/dash-data";
import { Confetti } from "./confetti";
import { Mascot } from "./mascot";
import { SillyBurst, isSurpriseWin } from "./silly-burst";

// Horizontal pixel bounds within each row of the 1983 × 793 sprite sheet.
const toys: Record<Rider, [number, number, number]> = {
  fire: [0, 421, 0], police: [421, 811, 0], taxi: [811, 1195, 0],
  tractor: [1195, 1573, 0], bus: [1573, 1983, 0],
  race: [0, 434, 1], rex: [434, 785, 1], sauropod: [785, 1182, 1],
  ambulance: [1182, 1574, 1], pickup: [1574, 1983, 1],
};

function toyStyle(rider: Rider) {
  const [left, right, row] = toys[rider];
  const width = right - left;
  return {
    backgroundSize: `${198300 / width}% 200%`,
    backgroundPosition: `${100 * left / (1983 - width)}% ${row * 100}%`,
    aspectRatio: width / (793 / 2),
  };
}

const NEXT_WAVE_MS = 800;

function Flag({ category, value, big }: { category: DashCategory; value: string; big?: boolean }) {
  const color = DASH_COLORS.find(c => c.id === value);
  return (
    <span className={`dash-flag ${big ? "big" : ""}`} style={category === "color" ? { background: color?.hex } : undefined}>
      {category === "color" ? "" : value}
    </span>
  );
}

/** Dino & Truck Dash — fast tapping: catch the rider Ocean Buddy calls. */
export function DashScreen({ onHome }: { onHome: () => void }) {
  const { say, stop, muted, toggle } = useGameNarration();
  const { playBoing, playCelebrate, playHonk, playPop } = useGameAudio();
  const [wins, setWins] = useState(0);
  const [wave, setWave] = useState<DashWave | null>(null);
  const [lap, setLap] = useState(0);
  const [helped, setHelped] = useState(false);
  const [caught, setCaught] = useState<number | null>(null);
  const [wobble, setWobble] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Built after mount so server and client markup match.
  useEffect(() => { setWave(buildWave(0)); }, []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  // Each new wave: honk, then one short call-out. Taps work right away.
  useEffect(() => {
    if (!wave) return;
    playHonk();
    say(dashPrompt(wave));
  }, [wave, playHonk, say]);

  const repeat = useCallback(() => { if (wave) say(dashPrompt(wave)); }, [say, wave]);

  const tap = (id: number, value: string) => {
    if (!wave || caught !== null) return;
    if (value !== wave.target) {
      playBoing();
      setWobble(id);
      setHelped(true);
      return;
    }
    stop();
    playPop();
    playCelebrate();
    setCaught(id);
    const nextWins = wins + 1;
    timer.current = setTimeout(() => {
      setWins(nextWins);
      setCaught(null);
      setWobble(null);
      setHelped(false);
      setLap(0);
      setWave(buildWave(nextWins, Math.random, wave.target));
    }, NEXT_WAVE_MS);
  };

  // The target drove off without a catch: send the same call around again.
  const missed = (value: string) => {
    if (!wave || caught !== null || value !== wave.target) return;
    setHelped(true);
    setLap(l => l + 1);
    say(dashPrompt(wave));
  };

  const duration = dashDuration(wins, lap);
  const score = wins + Number(caught !== null);

  return (
    <main className="dash-game">
      <header className="dash-header">
        <button className="sea-button text-3xl" onClick={() => { stop(); onHome(); }} aria-label="Back home">←</button>
        {wave ? (
          <button className="dash-call" onClick={repeat} aria-label={`Say it again: ${dashPrompt(wave)}`}>
            <span aria-hidden="true">🔊</span>
            <Flag category={wave.category} value={wave.target} big />
          </button>
        ) : <span />}
        <div className="dash-score" aria-label={`${score} catches`}><span aria-hidden="true">⭐</span>{score}</div>
        <button className="sea-button text-3xl" onClick={toggle} aria-label={muted ? "Turn voice on" : "Turn voice off"} aria-pressed={muted}>{muted ? "🤫" : "🗣️"}</button>
      </header>

      <div className="dash-road">
        {wave?.riders.map(r => (
          <button
            key={`${wave.category}-${wave.target}-${lap}-${r.id}`}
            className={`dash-rider ${helped && r.value === wave.target ? "dash-guide" : ""} ${caught === r.id ? "caught" : ""} ${caught !== null && caught !== r.id ? "leaving" : ""}`}
            style={{ top: `${r.lane * 33.3 + 2}%`, animationDuration: `${duration}s`, animationDelay: `${r.delay}s` }}
            onClick={() => tap(r.id, r.value)}
            onAnimationEnd={(e) => { if (e.target === e.currentTarget) missed(r.value); }}
            aria-label={r.value}
          >
            <Flag category={wave.category} value={r.value} />
            <span onAnimationEnd={() => setWobble(null)} className={`dash-rider-body ${wobble === r.id ? "wobble" : ""}`} aria-hidden="true" style={toyStyle(r.rider)} />
          </button>
        ))}
      </div>

      <div className={`dash-buddy ${caught !== null ? "cheer" : ""}`}><Mascot size={96} animation={caught !== null ? "talking" : "idle"} /></div>
      {caught !== null ? <Confetti key={`dash-${wins}`} /> : null}
      {caught !== null && isSurpriseWin(score) ? <SillyBurst key={`dash-silly-${wins}`} /> : null}
    </main>
  );
}
