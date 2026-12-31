"use client";

import { useState } from "react";
import { alphabetData } from "@/lib/alphabet-data";
import { LessonRound } from "./lesson-round";
import "./lesson-screen.css";

export type LetterCase = "upper" | "lower" | "both";

export interface LessonScreenProps {
  language: string;
  index: number;
  onIndex: (i: number) => void;
  onHome: () => void;
  letterCase: LetterCase;
  isMusicPlaying: boolean;
  onToggleMusic: () => void;
  onMovie: (open: boolean) => void;
}

export function LessonScreen(props: LessonScreenProps) {
  const [examples, setExamples] = useState<Record<number, number>>({});
  const [visit, setVisit] = useState(0);
  const { index, onIndex } = props;
  const base = alphabetData[index];
  const options = [base, ...(base.variants ?? [])];
  const item = options[examples[index] ?? 0];

  const select = (next: number) => {
    if (next !== index) { onIndex(next); return; }
    setExamples(current => ({
      ...current, [index]: ((current[index] ?? 0) + 1) % options.length,
    }));
    setVisit(previous => previous + 1);
  };

  // Isolate timers, movie playback and guessed/counted items to one visit.
  return <LessonRound key={`${index}-${visit}`} {...props} item={item} onIndex={select} />;
}
