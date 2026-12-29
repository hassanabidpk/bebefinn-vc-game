"use client";
import type { CSSProperties } from "react";
import { REEF_TARGETS, type ReefStep, type ReefTargetId } from "@/lib/reef-builder-data";
import { gameMessages as m } from "@/lib/game-messages";
import { SeaSymbol } from "./sea-symbol";

export function ReefBuilderScene({ sceneId, steps, placed, color, selected, hint, hideTargets, onTarget, registerTarget }: {
  sceneId: string; steps: readonly ReefStep[];
  placed: number; hideTargets: boolean; color: string; selected: boolean; hint: boolean;
  onTarget: (target: ReefTargetId) => void;
  registerTarget: (id: ReefTargetId, element: HTMLButtonElement | null) => void;
}) {
  const step = steps[placed];
  return <div className="reef-scene" style={{ backgroundColor: color }}>
    <svg viewBox="0 0 800 420" preserveAspectRatio="none" className="reef-landscape" aria-hidden="true">
      <defs>
        <linearGradient id="reef-sand" x2="0" y2="1">
          <stop stopColor="#fff6bf"/><stop offset="1" stopColor="#f8b873"/>
        </linearGradient>
        <linearGradient id="reef-stone" x2="0.2" y2="1">
          <stop stopColor="#bedee1"/><stop offset=".5" stopColor="#7fadc1"/><stop offset="1" stopColor="#518196"/>
        </linearGradient>
        <radialGradient id="reef-cave">
          <stop stopColor="#0b2349"/><stop offset="1" stopColor="#265272"/>
        </radialGradient>
      </defs>
      <g fill="none" stroke="#fff" strokeWidth="5" opacity=".65">
        <path d="M5 31Q100 1 190 25T370 24T570 30T795 24"/>
        <path d="M420 43Q470 32 535 44M89 50Q131 37 165 51"/>
      </g>
      {sceneId === "sunny" ? <g fill="#fff6b3" opacity=".55">
        <path d="M60 0L120 0L20 260L0 240Z"/><path d="M170 0L215 0L110 300L80 290Z"/><path d="M640 0L690 0L760 250L730 260Z"/>
      </g> : null}
      {sceneId === "kelp" ? <g fill="none" stroke="#5fb98a" strokeWidth="16" strokeLinecap="round" opacity=".7">
        <path d="M60 350Q30 260 70 180Q100 110 70 40"/><path d="M110 350Q140 280 110 210"/><path d="M720 340Q690 250 730 170"/>
      </g> : null}
      <path d="M0 342Q190 300 400 348T800 320V420H0Z" fill="url(#reef-sand)"/>
      <g fill="none" strokeLinecap="round">
        <path d="M60 373q45-14 112 0M389 397q63-20 125-6M610 361q54-20 130 0" stroke="#f4ab6a" strokeWidth="7" opacity=".6"/>
        <path d="M100 392h14M170 383h20M470 368h10M622 385h22M722 374h12" stroke="#fff4ca" strokeWidth="9"/>
      </g>
      <ellipse cx="309" cy="255" rx="130" ry="10" fill="#067cab" opacity=".2"/>
      {sceneId === "cove" ? <g stroke="#c2577a" strokeWidth="4">
        <path d="M640 380Q660 340 690 380Z" fill="#ffb3c9"/><path d="M90 392Q105 362 128 392Z" fill="#ffd1dc"/>
        <path d="M712 300Q705 250 730 225M712 300Q735 262 760 255M712 300Q690 270 680 240" fill="none" stroke="#ff7fa3" strokeWidth="12" strokeLinecap="round"/>
      </g> : null}
      <path d="M190 251Q168 156 297 153Q397 137 425 251Z" fill="url(#reef-stone)" stroke="#3e5c70" strokeWidth="5"/>
      <path d="M245 251Q238 181 304 179Q374 181 369 251Z" fill="url(#reef-cave)"/>
      <path d="M223 201Q236 178 274 170M289 167L300 166" fill="none" stroke="#ecffff" opacity=".8" strokeWidth="8" strokeLinecap="round"/>
      <g fill="#56b978" stroke="#248368" strokeWidth="4">
        <path d="M534 298Q464 272 485 217Q530 234 534 298Z"/>
        <path d="M550 270Q515 216 557 152Q594 197 550 270Z"/>
        <path d="M568 300Q587 251 640 265Q623 308 568 300Z"/>
      </g>
      <path d="M533 300Q550 236 529 182M551 300Q594 240 576 208M564 299Q625 261 613 226" fill="none" stroke="#318265" strokeWidth="20" strokeLinecap="round"/>
      <g fill="none" stroke="#6ab6c9" strokeWidth="3"><circle cx="710" cy="90" r="12"/><circle cx="744" cy="58" r="8"/></g>
    </svg>
    {steps.slice(0, placed).map(s => <span key={s.target} className="reef-friend" aria-hidden="true"
      style={{ left: `${REEF_TARGETS[s.target].x}%`, top: `${REEF_TARGETS[s.target].y}%` }}><SeaSymbol symbol={s.symbol} /></span>)}
    {!hideTargets && step?.options.map(id => <button key={id} ref={element => registerTarget(id, element)}
      className={`reef-pad ${hint && id === step.target ? "guided" : ""} ${selected ? "selecting" : ""}`}
      style={{ left: `${REEF_TARGETS[id].x}%`, top: `${REEF_TARGETS[id].y}%` } as CSSProperties}
      onClick={() => onTarget(id)} aria-label={m[id]}>
      {hint && id === step.target ? <span className="reef-ghost" aria-hidden="true"><SeaSymbol symbol={step.symbol}/></span> : <span aria-hidden="true">·</span>}
    </button>)}
  </div>;
}
