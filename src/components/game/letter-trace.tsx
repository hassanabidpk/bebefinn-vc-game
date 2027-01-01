"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { useGameAudio } from "@/hooks/use-game-audio";

interface Props {
  letter: string;
  language: string;
  onClose: () => void;
  onSave: () => void;
}

export function LetterTrace({ letter, language, onClose, onSave }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stroke = useRef(0);
  const { playPop, playCelebrate } = useGameAudio();
  const ko = language === "ko";
  useEffect(() => {
    const box = dialog.current!;
    box.showModal();
    return () => box.close();
  }, []);

  function paint(e: PointerEvent<HTMLCanvasElement>) {
    const pad = e.currentTarget;
    if (!e.isPrimary || !pad.hasPointerCapture(e.pointerId)) return;
    const rect = pad.getBoundingClientRect();
    const ctx = pad.getContext("2d")!;
    const x = (e.clientX - rect.left) * pad.width / rect.width;
    const y = (e.clientY - rect.top) * pad.height / rect.height;
    if (e.type === "pointerdown") {
      playPop();
      ctx.lineWidth = 34;
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.strokeStyle = ["#e73372","#008a9a","#6a45d6","#e77307"][stroke.current++ % 4];
      ctx.beginPath();
      ctx.moveTo(x, y);
    }
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  return <dialog ref={dialog} className="letter-trace" aria-label={ko ? "따라 쓰기" : "Trace the letter"} onCancel={onClose}>
    <div><span>{letter}</span>
      <canvas width="640" height="640" ref={canvas} onPointerMove={paint}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); paint(e); }}/>
    </div>
    <nav>
      <button aria-label={ko ? "닫기" : "Close"} onClick={onClose}>×</button>
      <button aria-label={ko ? "지우기" : "Erase ink"} onClick={() => {
        canvas.current?.getContext("2d")?.clearRect(0,0,640,640); playPop();
      }}>↻</button>
      <button aria-label={ko ? "글자 넣기" : "Add letter"} onClick={() => { playCelebrate(); onSave(); }}>✓</button>
    </nav>
  </dialog>;
}
