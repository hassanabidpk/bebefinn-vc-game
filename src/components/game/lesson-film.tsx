"use client";

import { LessonVideo } from "./lesson-video";
import { useState } from "react";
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
  return <div className="voyage-theater">
    {src && <LessonVideo key={src} src={src} language={language} label={label}/>}
    {movie && original && <button className="voyage-btn film-switch" onClick={() => setSrc(src === movie ? original : movie)}>
      ▶ {src === movie ? m.clip : m.movie}
    </button>}
  </div>;
}
