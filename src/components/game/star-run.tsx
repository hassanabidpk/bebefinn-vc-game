"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { starRoute, steeringLane, type Rider } from "@/lib/dash-data";
import { dashWords } from "@/lib/dash-words";
import { useGameAudio } from "@/hooks/use-game-audio";
import { DashKart } from "./dash-kart";

interface StarRunProps {
  winner: Rider;
  language: string;
  parked: boolean;
  onDone: () => void;
}

/** Tap a lane or slide a finger across the track. Stars wait for the child. */
export function StarRun({ winner, language, parked, onDone }: StarRunProps) {
  const [route] = useState(() => starRoute());
  const [lane, setLane] = useState(1);
  const [step, setStep] = useState(0);
  const [collecting, setCollecting] = useState(false);
  const locked = useRef(false);
  const words = dashWords(language);
  const { playPop, playTap, playCelebrate } = useGameAudio();

  const steer = useCallback((to: number) => {
    if (locked.current) return;
    setLane(to);
    if (route[step] !== to) { playTap(); return; }
    locked.current = true;
    setCollecting(true);
    playPop();
  }, [playPop, playTap, route, step]);

  useEffect(() => {
    if (!collecting) return;
    const timer = setTimeout(() => {
      if (step + 1 === route.length) {
        playCelebrate();
        onDone();
        return;
      }
      locked.current = false;
      setCollecting(false);
      setStep(step + 1);
    }, 640);
    return () => clearTimeout(timer);
  }, [collecting, step, route, onDone, playCelebrate]);

  useEffect(() => {
    const arrows = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === "ArrowUp") steer(Math.max(0, lane - 1));
      else if (event.key === "ArrowDown") steer(Math.min(2, lane + 1));
    };
    window.addEventListener("keydown", arrows);
    return () => window.removeEventListener("keydown", arrows);
  }, [lane, steer]);

  const point = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const to = steeringLane(event.clientY - rect.top,rect.height);
    if (to !== lane) steer(to);
  };
  return <div className="star-run" data-still={parked} data-collecting={collecting}
    onPointerDown={event => {
      if (event.isPrimary && event.button === 0) {
        event.currentTarget.setPointerCapture(event.pointerId);
        point(event);
      }
    }}
    onPointerMove={event => {
      if (event.buttons && event.currentTarget.hasPointerCapture(event.pointerId)) point(event);
    }}>
    {[0,1,2].map(i => <button key={i} className="star-lane" aria-label={words.lanes[i]}
      onClick={event => { if (event.detail === 0) steer(i); }}>
      {i === route[step] && <span key={step} className="bonus-star" aria-label={words.star}>★</span>}
    </button>)}
    <div className="star-kart" style={{ transform: `translateY(${lane * 100}%)` }}>
      <DashKart entry={{rider: winner, lane, value: winner}}/>
    </div>
    <div className="star-count" role="status" aria-label={`${step + Number(collecting)} / 3`}>
      {route.map((n,i) => <span key={n} data-won={i < step + Number(collecting)}>★</span>)}
    </div>
  </div>;
}
