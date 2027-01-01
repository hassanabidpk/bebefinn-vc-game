"use client";

import { markDiscovery } from "@/lib/world-rewards";

import { useEffect, useRef, useState } from "react";
import { alphabetData } from "@/lib/alphabet-data";
import { useFriendlySpeech } from "@/hooks/use-friendly-speech";
import { lessonAssets } from "@/lib/lesson-adventure";
import { BubbleBackground } from "./ocean-stage";
import { AnimalPhoto } from "./animal-photo";
import type { LetterCase } from "./lesson-screen";

const LETTERS = alphabetData.filter((entry) => /^[A-Z]$/.test(entry.letter));
const TOTAL = LETTERS.length;

interface ListenScreenProps {
  language: string;
  onHome: () => void;
  letterCase: LetterCase;
}

export function ListenScreen({ onHome, letterCase, language }: ListenScreenProps) {
  const [idx, setIdx] = useState(0);
  const [replay, setReplay] = useState(0);
  const [playing, setPlaying] = useState(true);
  const stepTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speechFallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { speak, stop, prefetch } = useFriendlySpeech();
  const item = LETTERS[idx];
  const ko = language === "ko";
  const picture = lessonAssets(item).picture;
  const chapters = useRef<HTMLDialogElement>(null);
  const [browsing, setBrowsing] = useState(false);
  useEffect(() => {
    const next = lessonAssets(LETTERS[(idx + 1) % TOTAL]).picture;
    if (next) new Image().src = next;
  }, [idx]);
  const display =
    letterCase === "lower"
      ? item.letter.toLowerCase()
      : letterCase === "both"
        ? `${item.letter}${item.letter.toLowerCase()}`
        : item.letter;
  const overlay = `linear-gradient(#09395e19,#003b5b42), url("/match/${idx % 3 === 0 ? "jungle" : idx % 3 === 1 ? "meadow" : "ocean"}.webp") center / cover`;

  useEffect(() => {
    if (!playing || browsing) return () => stop();
    let finished = false;
    const next = () => {
      if (finished) return;
      markDiscovery("listen");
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
  }, [idx, item, browsing, playing, prefetch, speak, stop, replay]);

  const togglePlaying = () => {
    setPlaying(!playing);
  };

  return (
    <div className="lesson storybook" style={{ backgroundColor: `${item.color}22` }}>
      <div className="lesson-bg-overlay" style={{ background: overlay }} />
      <BubbleBackground />

      <header className="lesson-header">
        <button className="icon-btn" onClick={onHome} aria-label="Back home">←</button>
        <button className="progress-pill story-index" onClick={() => { setBrowsing(true); chapters.current?.showModal(); }}
          aria-label={ko ? "글자 고르기" : "Choose a page"}>
          <div className="progress-pill-row">
            <span className="progress-letter">📖 {ko ? "듣기" : "Listen Along"}</span>
            <span className="progress-count">{idx + 1}/{TOTAL} ▾</span>
          </div>
        </button>
        <div />
        <div />
      </header>

      <dialog className="story-pages" ref={chapters} onClose={() => setBrowsing(false)}>
        <div>
          <button aria-label={ko ? "닫기" : "Close"} onClick={() => chapters.current?.close()}>×</button>
          {LETTERS.map((entry,i) => <button key={entry.letter} aria-current={idx === i}
            onClick={() => { setIdx(i); chapters.current?.close(); }}>{entry.letter}</button>)}
        </div>
      </dialog>
      <div className="listen-stage">
        <button className="listen-card" key={idx} aria-label={`${display}, ${item.word}`}
          onClick={() => {
            if (playing) setReplay(value => value + 1);
            else speak(`${item.letter}. ${item.spokenWord ?? item.word}.`);
          }}>
          <span className="listen-letter">{display}</span>
          {picture ? <span className="story-picture" style={{ backgroundImage: `url("${picture}")` }}/> :
            <AnimalPhoto word={item.word} color={item.color} />}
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
