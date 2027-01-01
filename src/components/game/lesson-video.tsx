"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { lessonWords } from "@/lib/lesson-words";

interface LessonVideoProps {
  src: string;
  label: string;
  language: string;
  onComplete?: () => void;
  onPreviewEnd?: () => void;
}

type State = "loading" | "playing" | "muted" | "blocked" | "failed" | "ended";

export function LessonVideo({ src, label, language, onPreviewEnd, onComplete }: LessonVideoProps) {
  const words = lessonWords(language);
  const [state, setState] = useState<State>("loading");
  const player = useRef<HTMLVideoElement>(null);
  const inline = Boolean(onPreviewEnd);
  const finish = onPreviewEnd ?? onComplete;
  const attempt = useRef(0);

  const start = useCallback(async (video: HTMLVideoElement) => {
    const ticket = ++attempt.current;
    try {
      try {
        await video.play();
      } catch (error) {
        if (attempt.current !== ticket) return;
        // A delayed reveal may no longer have the tap's permission to play sound.
        if (!(error instanceof DOMException) || error.name !== "NotAllowedError") throw error;
        video.muted = true;
        await video.play();
      }
      if (attempt.current === ticket) setState(video.muted ? "muted" : "playing");
    } catch {
      if (attempt.current === ticket) setState(video.error ? "failed" : "blocked");
    }
  }, []);

  useEffect(() => {
    const video = player.current!;
    void start(video);
    return () => { attempt.current++; video.pause(); };
  }, [start]);

  const playing = state === "playing" || state === "muted";
  return <>
    <video ref={player} src={src} playsInline controls={!inline} aria-label={label}
      className={inline ? "postcard-preview" : undefined}
      data-playing={playing}
      onPlaying={e => setState(e.currentTarget.muted ? "muted" : "playing")}
      onVolumeChange={e => {
        if (playing) setState(e.currentTarget.muted ? "muted" : "playing");
      }}
      onEnded={() => finish ? finish() : setState("ended")}
      onError={() => setState("failed")}/>
    {state !== "loading" && state !== "playing" && <button
      className={`voyage-btn ${state === "muted" ? "film-sound" : "film-replay"}`}
      aria-label={state === "muted" ? words.sound : state === "failed" ? words.retry :
        state === "ended" ? words.replay : words.play}
      onClick={() => {
        const video = player.current!;
        if (state === "failed") video.load();
        video.muted = false;
        setState("loading");
        void start(video);
      }}>
      {state === "muted" ? "🔊" : state === "blocked" ? "▶" : "↻"}
    </button>}
  </>;
}
