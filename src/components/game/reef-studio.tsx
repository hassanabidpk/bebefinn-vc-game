"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { parseStudio, placeToy, STUDIO_KEY, studioToys } from "@/lib/art-studio";
import { useGameAudio } from "@/hooks/use-game-audio";
import { useLocalGame } from "@/hooks/use-local-game";

export function ReefStudio({ language, onClose }: { language: string; onClose: () => void }) {
  const { state, update } = useLocalGame(STUDIO_KEY,parseStudio);
  const [art] = useState(studioToys);
  const [scene, setScene] = useState(0);
  const { playPop, playTap } = useGameAudio();
  const dialog = useRef<HTMLDialogElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const ko = language === "ko";
  const scenes = ["ocean","jungle","meadow"];

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    try {
      const id = Number(localStorage.getItem(STUDIO_KEY + "-scene"));
      if (id === 1 || id === 2) setScene(id);
    } catch { /* default scene */ }
    return () => el.close();
  }, []);

  function move(e: PointerEvent<HTMLButtonElement>, i: number) {
    if (!board.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const rect = board.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) * 100 / rect.width;
    const y = (e.clientY - rect.top) * 100 / rect.height;
    const toy = placeToy("",x,y);
    e.currentTarget.style.left = toy.x + "%";
    e.currentTarget.style.top = toy.y + "%";
    if (e.type !== "pointermove") update(items => items.map((t,n) => i === n ? { ...toy, art: t.art } : t));
  }

  return <dialog ref={dialog} className="reef-studio" onCancel={onClose} aria-label={ko ? "나의 바다" : "My world"}>
    <nav>
      <button onClick={onClose} aria-label={ko ? "닫기" : "Close"}>×</button>
      <button onClick={() => {
        const next = (scene+1)%3;
        playTap(); setScene(next);
        try { localStorage.setItem(STUDIO_KEY + "-scene",String(next)); } catch { /* memory only */ }
      }} aria-label={ko ? "배경 변경" : "Change the scene"}>🏝️</button>
      <button disabled={!state?.length} onClick={() => { playTap(); update(items => items.slice(0,-1)); }}
        aria-label={ko ? "마지막 스티커 빼기" : "Remove last sticker"}>↶</button>
    </nav>
    <div className="studio-water" ref={board} style={{backgroundImage: `url(/match/${scenes[scene]}.webp)`}}>
      {state?.map(({art:src,x,y},i) => <button key={i} style={{left:x+"%",top:y+"%"}}
        aria-label={(ko ? "스티커 이동 " : "Move sticker ") + (i+1)}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); playPop(); }}
        onPointerMove={e => move(e,i)} onPointerUp={e => move(e,i)} onPointerCancel={e => move(e,i)}
        onKeyDown={e => {
          const dx = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
          const dy = Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp");
          if (!dx && !dy) return;
          e.preventDefault();
          update(items => items.map((t,n) => i === n ? placeToy(src,x+dx*5,y+dy*5) : t));
        }}>
        <span style={{backgroundImage:`url(${src})`}}/>
      </button>)}
    </div>
    <div className="studio-tray">
      {art.map((src,i) => <button key={src} style={{backgroundImage:`url(${src})`}}
        aria-label={(ko ? "스티커 넣기 " : "Add sticker ") + (i+1)} disabled={!state || state.length >= 12}
        onClick={() => {
          playPop();
          update(items => [...items,placeToy(src,20 + items.length * 29 % 64,30 + items.length * 31 % 48)]);
        }}/>)}
    </div>
  </dialog>;
}
