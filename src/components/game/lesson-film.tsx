"use client";

import { useRef, useState } from "react";
import { lessonWords } from "@/lib/lesson-words";

interface LessonFilmProps {
  movie?: string;
  original?: string;
  language: string;
  label: string;
}

export function LessonFilm({ movie, original, language, label }: LessonFilmProps) {
  const m = lessonWords(language);
  const [src, setSrc] = useState(movie ?? original);
  const [failure, setFailure] = useState(false);
  const [ended, setEnded] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  function change(next?: string) {
    setFailure(false);
    setEnded(false);
    setSrc(next);
  }
  return <div className="voyage-theater">
    <video key={src} ref={player} aria-label={label} controls playsInline autoPlay
      src={src} onEnded={() => setEnded(true)} onPlay={() => setEnded(false)}
      onError={() => setFailure(true)}/>
    {failure || ended ? <button className="voyage-btn film-replay" aria-label={failure ? m.retry : m.replay}
      onClick={() => {
        if (failure) player.current?.load();
        setFailure(false);
        setEnded(false);
        player.current?.play().catch(() => setEnded(true));
      }}>↻</button> : null}
    {movie && original && <button className="voyage-btn film-switch" onClick={() => change(src === movie ? original : movie)}>
      ▶ {src === movie ? m.clip : m.movie}
    </button>}
  </div>;
}
