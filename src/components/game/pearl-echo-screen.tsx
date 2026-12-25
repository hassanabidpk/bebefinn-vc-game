"use client";

import { useEffect, useState } from "react";
import { useGameAudio } from "@/hooks/use-game-audio";
import { pearlFrequencies, pearlPattern } from "@/lib/pearl-echo";
import { getLibraryMessages } from "@/lib/game-library";
import { BubbleBackground } from "./ocean-stage";
import { Confetti } from "./confetti";
import "./pearl-echo-screen.css";

interface PearlEchoProps {
  language: string;
  onHome: () => void;
  playPearl: (frequency: number) => void;
}

export function PearlEchoScreen({ language, onHome, playPearl }: PearlEchoProps) {
  const m = getLibraryMessages(language);
  const { playCelebrate } = useGameAudio();
  const [round, setRound] = useState(0);
  const [pattern, setPattern] = useState(() => pearlPattern(0));
  const [phase, setPhase] = useState<"watch" | "repeat" | "cheer">("watch");
  const [step, setStep] = useState(0);
  const [lit, setLit] = useState<number | null>(null);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    if (phase === "watch") {
      const timers = pattern.map((note, i) => setTimeout(() => {
        setLit(note);
        playPearl(pearlFrequencies[note]);
      }, 550 + i * 850));
      timers.push(setTimeout(() => {
        setLit(null);
        setPhase("repeat");
      }, 550 + pattern.length * 850));
      return () => timers.forEach(clearTimeout);
    }
    if (phase === "cheer") {
      const timer = setTimeout(() => {
        setRound(round + 1);
        setPattern(pearlPattern(round + 1));
        setStep(0);
        setLit(null);
        setPhase("watch");
      }, 1650);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => setHint(true), 3100);
    return () => clearTimeout(timer);
  }, [pattern, phase, playPearl, round, step]);

  function tap(note: number) {
    if (phase !== "repeat") return;
    playPearl(pearlFrequencies[note]);
    if (pattern[step] !== note) {
      setHint(true);
      return;
    }
    setHint(false);
    setStep(step + 1);
    if (step + 1 === pattern.length) {
      playCelebrate();
      setPhase("cheer");
    }
  }

  return (
    <main className="pearl-echo" lang={language}>
      <BubbleBackground />
      <header>
        <button className="sea-button" onClick={onHome} aria-label={m.home}>←</button>
        <h1>{m.games.echo}</h1>
        <button className="sea-button" aria-label={m.replay} disabled={phase !== "repeat"}
          onClick={() => { setHint(false); setStep(0); setPhase("watch"); }}>↻</button>
      </header>
      <section>
        <h2 aria-live="polite">{m[phase]}</h2>
        <div className="echo-sequence">
          {pattern.map((note, index) => (
            <span key={index} data-pearl={index < step ? note : undefined} />
          ))}
        </div>
        <div className="echo-shells">
          {pearlFrequencies.map((_, note) => (
            <button key={note} aria-label={m.colors[note]} disabled={phase !== "repeat"}
              data-lit={lit === note || phase === "cheer" || (hint && pattern[step] === note)}
              onClick={() => tap(note)}>
              <span data-pearl={note} />
            </button>
          ))}
        </div>
      </section>
      {phase === "cheer" && <Confetti />}
    </main>
  );
}
