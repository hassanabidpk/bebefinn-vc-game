"use client";

import { markDiscovery } from "@/lib/world-rewards";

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
  const [free, setFree] = useState(false);
  const [tune, setTune] = useState<number[]>([]);
  const [listening, setListening] = useState(false);
  const [helped, setHelped] = useState(false);
  const [round, setRound] = useState(0);
  const [pattern, setPattern] = useState(() => pearlPattern(0));
  const [phase, setPhase] = useState<"watch" | "repeat" | "cheer">("watch");
  const [step, setStep] = useState(0);
  const [lit, setLit] = useState<number | null>(null);
  const [demo, setDemo] = useState<number | null>(null);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    if (free) {
      if (!listening) return;
      const timers = tune.map((note, i) => setTimeout(() => {
        playPearl(pearlFrequencies[note]);
        setDemo(i);
        setLit(note);
      }, i * 510));
      timers.push(setTimeout(() => { setDemo(null); setLit(null); setListening(false); }, tune.length * 510));
      return () => timers.forEach(clearTimeout);
    }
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
        const next = helped ? Math.max(0,round - 1) : Math.min(8,round + 1);
        setHelped(false);
        setRound(next);
        setPattern(pearlPattern(next));
        setStep(0);
        setLit(null);
        setPhase("watch");
      }, 1650);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => setHint(true), 3100);
    return () => clearTimeout(timer);
  }, [pattern, phase, playPearl, round, step, free, tune, listening, helped]);

  function tap(note: number) {
    if (free) {
      if (listening) return;
      playPearl(pearlFrequencies[note]);
      setLit(note);
      setTune(seq => [...seq.slice(-4), note]);
      return;
    }
    if (phase !== "repeat") return;
    playPearl(pearlFrequencies[note]);
    if (pattern[step] !== note) {
      setHelped(true);
      setHint(true);
      return;
    }
    setHint(false);
    setStep(step + 1);
    if (step + 1 === pattern.length) {
      markDiscovery("echo");
      playCelebrate();
      setPhase("cheer");
    }
  }

  function switchMode() {
    setFree(!free);
    setListening(false);
    setDemo(null);
    setLit(null);
    setHint(false);
    if (free) setPhase("watch");
  }

  const freeLabel = language === "ko" ? "자유 연주" : "Free play";
  return (
    <main className="pearl-echo" lang={language}>
      <BubbleBackground />
      <header>
        <button className="sea-button" onClick={onHome} aria-label={m.home}>←</button>
        <button className="echo-mode" aria-pressed={free} onClick={switchMode}>
          {free ? "↩ " + m.games.echo : "♫ " + freeLabel}
        </button>
        <button className="sea-button" aria-label={m.replay} disabled={free ? listening || !tune.length : phase !== "repeat"}
          onClick={() => { if (free) setListening(true); else { setHint(false); setPhase("watch"); } }}>↻</button>
      </header>
      <section>
        <h2 aria-live="polite">{free ? freeLabel : m[phase]}</h2>
        <div className="echo-sequence">
          {free && !tune.length && <span aria-hidden="true">♫</span>}
          {(free ? tune : pattern).map((note, index) => (
            <span key={index} className={demo === index ? "note-now" : ""} aria-hidden="true" data-pearl={free || index < step || index === demo ? note : undefined}>
              {free || index < step || index === demo ? symbols[note] : null}
            </span>
          ))}
        </div>
        <div className="echo-shells">
          {pearlFrequencies.map((_, note) => (
            <button key={note} aria-label={m.colors[note]} disabled={free ? listening : phase !== "repeat"}
              data-lit={lit === note || (!free && (phase === "cheer" || (hint && pattern[step] === note)))}
              onClick={() => tap(note)}>
              <span aria-hidden="true" data-pearl={note}>{symbols[note]}</span>
            </button>
          ))}
        </div>
      </section>
      {!free && phase === "cheer" && <Confetti />}
    </main>
  );
}
