"use client";

import { useEffect, useRef, useState } from "react";
import { useFriendlySpeech } from "@/hooks/use-friendly-speech";
import { useGameAudio } from "@/hooks/use-game-audio";
import { revealPhrase } from "@/lib/lesson-adventure";
import {
  animals, readAlbum, safariChoices, safariKey, safariLength, safariTrip, safariWords, type SafariAnimal,
} from "@/lib/watch-find";
import { markDiscovery } from "@/lib/world-rewards";
import { Confetti } from "./confetti";
import { LessonVideo } from "./lesson-video";
import "./watch-find.css";

interface WatchFindProps {
  language: string;
  letter: string;
  onBack: () => void;
}

function loadAlbum() {
  try { return readAlbum(localStorage.getItem(safariKey)); }
  catch { return []; }
}

export function WatchFindScreen({ language, letter, onBack }: WatchFindProps) {
  const m = safariWords(language);
  const [album, setAlbum] = useState(loadAlbum);
  const [visit, setVisit] = useState(0);
  const [trip, setTrip] = useState(() => safariTrip(letter, album));
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"watch" | "find" | "won" | "finish">("watch");
  const [hint, setHint] = useState(false);
  const [options, setOptions] = useState(() => safariChoices(trip[0], 2));
  const [browsing, setBrowsing] = useState(false);
  const chooser = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLDivElement>(null);
  const resume = useRef(false);
  const { playPop, playCelebrate, playBoing, playTap } = useGameAudio();
  const { speak, stop, prefetch } = useFriendlySpeech();
  const animal = trip[index];
  const clue = revealPhrase(animal);
  const earned = phase === "finish" ? safariLength : index + Number(phase === "won");

  useEffect(() => {
    prefetch(clue);
    for (const choice of options) new Image().src = choice.picture;
  }, [options, clue, prefetch]);

  useEffect(() => {
    if (phase !== "find" || browsing) return;
    speak(clue);
    const timer = setTimeout(() => setHint(true), 5200);
    return () => { clearTimeout(timer); stop(); };
  }, [phase, browsing, clue, speak, stop]);

  function startTrip(first?: SafariAnimal) {
    const next = animals[(animals.indexOf(animal) + 1) % animals.length];
    setVisit(n => n + 1);
    const following = safariTrip(first?.letter ?? next.letter, album, first);
    setTrip(following);
    setOptions(safariChoices(following[0], 2));
    setIndex(0);
    setPhase("watch");
    setHint(false);
    playTap();
  }

  function find() {
    setHint(false);
    setPhase("find");
  }

  function choose(option: SafariAnimal) {
    if (phase !== "find") return;
    if (option !== animal) {
      setHint(true);
      playBoing();
      speak(clue);
      return;
    }
    playCelebrate();
    markDiscovery("listen");
    if (!album.includes(animal.word)) {
      const saved = [...album, animal.word];
      setAlbum(saved);
      try { localStorage.setItem(safariKey, saved.join(",")); } catch { /* Keep this visit's finds. */ }
    }
    setPhase("won");
  }

  function next() {
    stop();
    playPop();
    if (index === safariLength - 1) setPhase("finish");
    else {
      setOptions(safariChoices(trip[index + 1], 3));
      setIndex(index + 1);
      setPhase("watch");
    }
  }

  function browse() {
    stop();
    const video = player.current?.querySelector("video");
    resume.current = !!video && !video.paused;
    video?.pause();
    setBrowsing(true);
    chooser.current?.showModal();
  }

  return <div className="safari" data-stage={phase} lang={language}>
    <header>
      <button onClick={onBack} aria-label={m.back}>←</button>
      <div className="safari-progress" role="status" aria-label={earned + " / " + safariLength}>
        {trip.map((entry,i) => <span key={entry.word} data-found={i < earned}>★</span>)}
      </div>
      <button className="safari-album" aria-label={m.album} onClick={browse}>
        <span aria-hidden="true">📷</span> {album.length}/{animals.length}
      </button>
    </header>

    {phase === "watch" && <>
      <div className="safari-caption" lang="en">
        <strong>{animal.letter}{animal.letter.toLowerCase()}</strong>
        {animal.word}
      </div>
      <div className="safari-movie" ref={player}>
        <LessonVideo key={visit + animal.word} src={animal.film} label={animal.word} language={language} onComplete={find}/>
      </div>
      <button className="safari-go" onClick={find}>{m.find} ➜</button>
    </>}

    {(phase === "find" || phase === "won") && <>
      <div className="safari-question">
        <h1 aria-live="polite">{phase === "won" ? animal.word + "!" : m.question(animal.word)}</h1>
        <button onClick={() => speak(clue)} aria-label={m.say}>🔊</button>
      </div>
      <section className="safari-choices">
        {options.map(option => {
          const target = animal === option;
          return <button key={option.word} onClick={() => choose(option)} aria-label={option.word}
            disabled={phase === "won"} data-hint={target && hint} data-right={target && phase === "won"}>
            <span style={{ backgroundImage: `url("${option.picture}")` }}/>
            <b>{option.letter}</b>
            {target && phase === "won" && <i>★</i>}
          </button>;
        })}
      </section>
      {phase === "won" ? <button className="safari-go" onClick={next}>{m.next} ➜</button> :
        <button className="safari-replay" onClick={() => setPhase("watch")}>↻ {m.replay}</button>}
    </>}

    {phase === "finish" && <>
      <h1>{m.cheer}</h1>
      <section className="safari-choices">
        {trip.map(entry => <button key={entry.word} onClick={() => speak(revealPhrase(entry))} aria-label={entry.word}>
          <span style={{ backgroundImage: `url("${entry.picture}")` }}/><b>{entry.letter}</b><i>★</i>
        </button>)}
      </section>
      <button className="safari-go" onClick={() => { stop(); startTrip(); }}>{m.more} ➜</button>
      <Confetti/>
    </>}

    <dialog ref={chooser} className="safari-picker" aria-label={m.choose} onClose={() => {
      setBrowsing(false);
      if (resume.current) void player.current?.querySelector("video")?.play().catch(() => {});
      resume.current = false;
    }}>
      <header><h2>{m.choose}</h2><button aria-label={m.close} onClick={() => chooser.current?.close()}>×</button></header>
      <section>
        {animals.map(entry => <button key={entry.word} aria-label={entry.word}
          onClick={() => {
            resume.current = false;
            chooser.current?.close();
            startTrip(entry);
          }}>
          <span style={{backgroundImage:`url("${entry.picture}")`}}/><b>{entry.letter}</b>
          {album.includes(entry.word) && <i>★</i>}
        </button>)}
      </section>
    </dialog>
  </div>;
}
