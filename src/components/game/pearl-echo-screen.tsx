"use client";

import { useEffect, useState } from "react";
import { useGameAudio } from "@/hooks/use-game-audio";
import { pearlFrequencies, pearlPattern } from "@/lib/pearl-echo";
import { getLibraryMessages } from "@/lib/game-library";
import { BubbleBackground } from "./ocean-stage";
import { Confetti } from "./confetti";
import "./pearl-echo-screen.css";

const symbols = ["♥", "★", "◆"];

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
  const [demo, setDemo] = useState<number | null>(null);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    if (phase === "watch") {
      const timers = pattern.slice(step).map((note, i) => setTimeout(() => {
        setDemo(step + i);
        setLit(note);
        playPearl(pearlFrequencies[note]);
      }, 550 + i * 850));
      timers.push(setTimeout(() => {
        setLit(null);
        setDemo(null);
        setPhase("repeat");
      }, 550 + (pattern.length - step) * 850));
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
          onClick={() => { setHint(false); setPhase("watch"); }}>↻</button>
      </header>
      <section>
        <h2 aria-live="polite">{m[phase]}</h2>
        <div className="echo-sequence">
          {pattern.map((note, index) => (
            <span key={index} aria-hidden="true" data-pearl={index < step || index === demo ? note : undefined}>
              {index < step || index === demo ? symbols[note] : null}
            </span>
          ))}
        </div>
        <div className="echo-shells">
          {pearlFrequencies.map((_, note) => (
            <button key={note} aria-label={m.colors[note]} disabled={phase !== "repeat"}
              data-lit={lit === note || phase === "cheer" || (hint && pattern[step] === note)}
              onClick={() => tap(note)}>
              <span aria-hidden="true" data-pearl={note}>{symbols[note]}</span>
            </button>
          ))}
        </div>
      </section>
      {phase === "cheer" && <Confetti />}
    </main>
  );
}
