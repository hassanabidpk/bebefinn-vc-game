"use client";

import { useEffect, useRef, useState } from "react";
import { alphabetData } from "@/lib/alphabet-data";
import { useFriendlySpeech } from "@/hooks/use-friendly-speech";
import { BubbleBackground } from "./ocean-stage";
import { AnimalPhoto } from "./animal-photo";
import type { LetterCase } from "./lesson-screen";

const LETTERS = alphabetData.filter((entry) => /^[A-Z]$/.test(entry.letter));
const TOTAL = LETTERS.length;

interface ListenScreenProps {
  onHome: () => void;
  letterCase: LetterCase;
}

export function ListenScreen({ onHome, letterCase }: ListenScreenProps) {
  const [idx, setIdx] = useState(0);
  const [replay, setReplay] = useState(0);
  const [playing, setPlaying] = useState(true);
  const stepTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speechFallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { speak, stop, prefetch } = useFriendlySpeech();
  const item = LETTERS[idx];
  const display =
    letterCase === "lower"
      ? item.letter.toLowerCase()
      : letterCase === "both"
        ? `${item.letter}${item.letter.toLowerCase()}`
        : item.letter;
  const overlay = `radial-gradient(circle at 50% 10%, ${item.color}55 0%, transparent 32%), linear-gradient(180deg, ${item.color}33 0%, #015b9440 48%, #00366e99 100%), url("/assets/images/reef.webp") center / 100% 100%`;

  useEffect(() => {
    if (!playing) return () => stop();
    let finished = false;
    const next = () => {
      if (finished) return;
      finished = true;
      if (speechFallbackTimer.current) clearTimeout(speechFallbackTimer.current);
      stepTimer.current = setTimeout(() => setIdx((i) => (i + 1) % TOTAL), 650);
    };
    const phrase = `${item.letter}. ${item.spokenWord ?? item.word}.`;
    prefetch(phrase);
    speak(phrase, { onEnd: next });
    speechFallbackTimer.current = setTimeout(next, 5000);
    return () => {
      finished = true;
      if (stepTimer.current) clearTimeout(stepTimer.current);
      if (speechFallbackTimer.current) clearTimeout(speechFallbackTimer.current);
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, item, playing, prefetch, speak, stop, replay]);

  const togglePlaying = () => {
    setPlaying(!playing);
  };

  return (
    <div className="lesson" style={{ backgroundColor: `${item.color}22` }}>
      <div className="lesson-bg-overlay" style={{ background: overlay }} />
      <BubbleBackground />

      <header className="lesson-header">
        <button className="icon-btn" onClick={onHome} aria-label="Back home">←</button>
        <div className="progress-pill">
          <div className="progress-pill-row">
            <span className="progress-letter">🎵 Listen</span>
            <span className="progress-count">{idx + 1}/{TOTAL}</span>
          </div>
        </div>
        <div />
        <div />
      </header>

      <div className="listen-stage">
        <button className="listen-card" key={idx} aria-label={`${display}, ${item.word}`}
          onClick={() => {
            if (playing) setReplay(value => value + 1);
            else speak(`${item.letter}. ${item.spokenWord ?? item.word}.`);
          }}>
          <span className="listen-letter">{display}</span>
          <AnimalPhoto word={item.word} color={item.color} />
        </button>
        <div className="listen-word">{item.word}</div>
        <div className="alphabet-strip">
          {LETTERS.map((a, i) => (
            <span key={a.letter} className={`strip-letter ${i === idx ? "active" : ""}`}>
              {a.letter}
            </span>
          ))}
        </div>
        <div className="listen-controls">
          <button
            className="icon-btn"
            onClick={() => setIdx((i) => (i - 1 + TOTAL) % TOTAL)}
            aria-label="Previous letter"
          >
            ⏮
          </button>
          <button
            className="play-pause"
            onClick={togglePlaying}
            aria-label={playing ? "Pause autoplay" : "Resume autoplay"}
          >
            {playing ? "⏸" : "▶"}
          </button>
          <button
            className="icon-btn"
            onClick={() => setIdx((i) => (i + 1) % TOTAL)}
            aria-label="Next letter"
          >
            ⏭
          </button>
        </div>
      </div>
    </div>
  );
}
