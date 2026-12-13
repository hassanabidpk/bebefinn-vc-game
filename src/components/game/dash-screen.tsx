"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useGameAudio } from "@/hooks/use-game-audio";
import { useGameNarration } from "@/hooks/use-game-narration";
import { buildWave, DASH_COLORS, dashDuration, dashPrompt, type DashCategory, type DashWave } from "@/lib/dash-data";
import { BubbleBackground } from "./ocean-stage";
import { Confetti } from "./confetti";
import { Mascot } from "./mascot";
import { SillyBurst, isSurpriseWin } from "./silly-burst";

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
      setTimeout(() => setWobble(current => (current === id ? null : current)), 500);
      return;
    }
    stop();
    playPop();
    playCelebrate();
    setCaught(id);
    const nextWins = wins + 1;
    setWins(nextWins);
    timer.current = setTimeout(() => {
      setCaught(null);
      setWave(buildWave(nextWins, Math.random, wave.target));
    }, NEXT_WAVE_MS);
  };

  // The target drove off without a catch: send the same call around again.
  const missed = (value: string) => {
    if (!wave || caught !== null || value !== wave.target) return;
    setLap(l => l + 1);
    say(dashPrompt(wave));
  };

  const duration = dashDuration(wins);

  return (
    <main className="dash-game">
      <BubbleBackground />
      <header className="dash-header">
        <button className="thinking-icon" onClick={() => { stop(); onHome(); }} aria-label="Back home">←</button>
        {wave ? (
          <button className="dash-call" onClick={repeat} aria-label={`Say it again: ${dashPrompt(wave)}`}>
            <span aria-hidden="true">🔊</span>
            <Flag category={wave.category} value={wave.target} big />
          </button>
        ) : <span />}
        <div className="dash-score" aria-label={`${wins} catches`}><span aria-hidden="true">⭐</span>{wins}</div>
        <button className="thinking-icon" onClick={toggle} aria-label={muted ? "Turn voice on" : "Turn voice off"} aria-pressed={muted}>{muted ? "🤫" : "🗣️"}</button>
      </header>

      <div className="dash-road">
        <div className="dash-lane-line" style={{ top: "33.3%" }} />
        <div className="dash-lane-line" style={{ top: "66.6%" }} />
        {wave?.riders.map(r => (
          <button
            key={`${wins}-${lap}-${r.id}`}
            className={`dash-rider ${caught === r.id ? "caught" : ""} ${caught !== null && caught !== r.id ? "leaving" : ""}`}
            style={{ top: `${r.lane * 33.3 + 2}%`, animationDuration: `${duration}s`, animationDelay: `${r.delay}s` }}
            onClick={() => tap(r.id, r.value)}
            onAnimationEnd={(e) => { if (e.target === e.currentTarget) missed(r.value); }}
            aria-label={r.value}
          >
            <Flag category={wave.category} value={r.value} />
            <span className={`dash-rider-body ${wobble === r.id ? "wobble" : ""}`} aria-hidden="true">{r.rider}</span>
          </button>
        ))}
      </div>

      <div className={`dash-buddy ${caught !== null ? "cheer" : ""}`}><Mascot size={96} animation={caught !== null ? "talking" : "idle"} /></div>
      {caught !== null ? <Confetti key={`dash-${wins}`} /> : null}
      {caught !== null && isSurpriseWin(wins) ? <SillyBurst key={`dash-silly-${wins}`} /> : null}
    </main>
  );
}
