"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { strokes } from "@/lib/lesson-strokes";
import { lessonWords } from "@/lib/lesson-words";
import { useGameAudio } from "@/hooks/use-game-audio";
import { Confetti } from "./confetti";

export function LessonTrace({ value, language, onComplete }: { value: string; language: string; onComplete: () => void }) {
  const m = lessonWords(language);
  const paths = strokes[value];
  const [step, setStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [guide, setGuide] = useState({ x: 0, y: 0 });
  const line = useRef<SVGPathElement>(null);
  const pointer = useRef<number | null>(null);
  const { playPop, playCelebrate } = useGameAudio();
  const complete = step === paths.length;

  useEffect(() => {
    const path = line.current;
    if (!path) return;
    const point = path.getPointAtLength(progress * path.getTotalLength());
    setGuide({ x: point.x, y: point.y });
  }, [step, progress]);

  function follow(event: PointerEvent<SVGSVGElement>) {
    const path = line.current;
    const matrix = event.currentTarget.getScreenCTM();
    if (!matrix || !path || pointer.current !== event.pointerId) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const length = path.getTotalLength();
    // Only follow the next short section so crossing a line cannot skip a loop.
    let best = progress * length;
    let distance = 14;
    for (let s = best; s <= Math.min(length, progress * length + 22); s++) {
      const p = path.getPointAtLength(s);
      const d = Math.hypot(point.x - p.x, point.y - p.y);
      if (d < distance) { best = s; distance = d; }
    }
    if (length - best > 5) { setProgress(best / length); return; }
    if (step + 1 === paths.length) { playCelebrate(); onComplete(); }
    else playPop();
    pointer.current = null;
    setStep(step + 1);
    setProgress(0);
  }

  return <div className="trace-sheet">
    <h2>{m.trace} · {value}</h2>
    <svg viewBox="0 0 100 110" aria-label={value}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        pointer.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        follow(event);
      }} onPointerMove={follow} onLostPointerCapture={() => { pointer.current = null; }}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M0 15H100 M0 95H100" stroke="#6ab4de" strokeWidth=".7"/>
        <path d="M0 55H100" stroke="#6ab4de" strokeWidth=".7" strokeDasharray="4 4"/>
        {paths.map(path => <path key={path} d={path} stroke="#cbe9fb" strokeWidth="14"/>)}
        {paths.map((path, i) => <path key={path} ref={step === i ? line : null}
          d={path} pathLength="1" stroke={complete ? "#009566" : "#0472db"} strokeWidth="12"
          opacity={i < step || (i === step && progress > 0) ? 1 : 0}
          strokeDasharray={`${i < step ? 1 : progress} 2`}/>)}
        {!complete && <path d={paths[step]} stroke="#065590" strokeWidth="1.6" strokeDasharray="1 4"/>}
      </g>
      {!complete && <circle cx={guide.x} cy={guide.y} r="6.5" fill="#ffcf28" stroke="#a74e0b" strokeWidth="1.4"/>}
    </svg>
    <button className="voyage-btn" aria-label={m.clear} onClick={() => { setStep(0); setProgress(0); }}>↻</button>
    {complete && <Confetti/>}
  </div>;
}
