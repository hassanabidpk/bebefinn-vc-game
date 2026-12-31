"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useGameAudio } from "@/hooks/use-game-audio";
import { useGameNarration } from "@/hooks/use-game-narration";
import {
  buildWave, catchRider, DASH_GOAL, DASH_RIDERS, DASH_SAVE, dashDuration,
  dashPrompt, lanePosition, parseDash, TRACKS, type DashProgress, type DashRider,
} from "@/lib/dash-data";
import { dashWords } from "@/lib/dash-words";
import { earnSticker, loadProgress } from "@/lib/progress-store";
import { StarRun } from "./star-run";
import { DashKart } from "./dash-kart";
import { DashBadge } from "./dash-badge";
import { Confetti } from "./confetti";
import "./dash-screen.css";

const pictures = [
  "egg", ...Object.values(TRACKS),
  ...DASH_RIDERS.flatMap(id => [`kart-${id}`, `baby-${id}`]),
];
const stars = Array.from({ length: DASH_GOAL }, (_, i) => i);
type Phase = "drive" | "boost" | "bonus" | "egg" | "baby";
interface Jump { lane: number; x: number; y: number; dx: number; dy: number }

function loadRace() {
  try { return parseDash(localStorage.getItem(DASH_SAVE)); }
  catch { return parseDash(null); }
}

function saveRace(progress: DashProgress) {
  try { localStorage.setItem(DASH_SAVE, JSON.stringify(progress)); }
  catch { /* Private browsing still allows a full race. */ }
}

function nextWave(progress: DashProgress, last?: string) {
  const { awards } = loadProgress();
  const collected = DASH_RIDERS.filter(id => awards.includes(`dash-${id}`));
  return buildWave(progress.wins - Number(!!progress.egg), Math.random, last, collected);
}

export function DashScreen({ onHome, language }: { onHome: () => void; language: string }) {
  const words = dashWords(language);
  const { say, stop, toggle, muted } = useGameNarration(language);
  const { playPop, playHonk, playWhee, playCelebrate, playBoing, playNext } = useGameAudio();
  const [progress, setProgress] = useState(loadRace);
  const [wave, setWave] = useState(() => nextWave(progress));
  const [phase, setPhase] = useState<Phase>(progress.egg ? "egg" : "drive");
  const [ready, setReady] = useState(false);
  const [parked, setParked] = useState(false);
  const [guided, setGuided] = useState(false);
  const [wobble, setWobble] = useState<number | null>(null);
  const [jump, setJump] = useState<Jump | null>(null);
  const locked = useRef(false);
  const meter = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const phaseAngle = useRef(0);
  const prompt = dashPrompt(wave, language);
  const filled = progress.egg ? DASH_GOAL : progress.wins % DASH_GOAL;
  const racing = phase === "drive";
  const showEgg = phase === "egg" || phase === "baby";
  const freeze = parked || showEgg;
  const finishBonus = useCallback(() => setPhase("egg"), []);

  useEffect(() => {
    let active = true;
    const assets = pictures.map(name => {
      const image = new Image();
      image.src = `/dash/${name}.webp`;
      return image.decode();
    });
    Promise.allSettled(assets).then(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!ready || phase === "boost") return;
    if (phase === "bonus") say(words.bonus);
    else if (phase === "egg") say(words.egg);
    else if (phase === "baby" && progress.egg) say(words.racers[progress.egg]);
    else say(prompt);
    return stop;
  }, [ready, phase, prompt, say, stop, progress.egg, words]);

  useEffect(() => {
    if (!ready || !racing || guided) return;
    const id = setTimeout(() => setGuided(true), 6000);
    return () => clearTimeout(id);
  }, [ready, racing, guided]);

  useEffect(() => {
    if (wobble === null) return;
    const id = setTimeout(() => setWobble(null), 450);
    return () => clearTimeout(id);
  }, [wobble]);

  // The moving road gives a sense of speed. Every answer stays within reach.
  useEffect(() => {
    if (!ready || !track.current || !racing) return;
    const lanes = [...track.current.querySelectorAll<HTMLElement>(".kart-run")];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const period = 1000 * dashDuration(progress.wins, guided ? 2 : 0);
    let previous = performance.now();
    let frame = 0;
    const drive = (now: number) => {
      const elapsed = Math.min(64, now - previous);
      previous = now;
      if (!held.current && !parked && !reduced.matches) phaseAngle.current += elapsed * Math.PI / period;
      for (const [i, lane] of lanes.entries()) {
        const x = lanePosition(i, reduced.matches ? 0 : phaseAngle.current);
        lane.style.transform = `translate3d(${x * 100}%,0,0)`;
      }
      if (!parked && !reduced.matches) frame = requestAnimationFrame(drive);
    };
    const restart = () => {
      cancelAnimationFrame(frame);
      drive(performance.now());
    };
    restart();
    reduced.addEventListener("change", restart);
    return () => {
      reduced.removeEventListener("change", restart);
      cancelAnimationFrame(frame);
    };
  }, [ready, racing, parked, progress.wins, guided]);

  const advance = useCallback(() => {
    const saved = { wins: progress.wins, egg: null };
    setProgress(saved);
    setWave(nextWave(saved, wave.target));
    setPhase("drive");
    setJump(null);
    setGuided(false);
    setWobble(null);
    locked.current = false;
  }, [progress.wins, wave.target]);

  useEffect(() => {
    if (phase !== "boost") return;
    const id = setTimeout(() => {
      if (progress.egg) setPhase("bonus");
      else advance();
    }, 1120);
    return () => clearTimeout(id);
  }, [phase, progress.egg, advance]);

  function tap(rider: DashRider, button: HTMLButtonElement) {
    if (!ready || !racing || locked.current) return;
    if (rider.value !== wave.target) {
      playBoing();
      setWobble(rider.lane);
      setGuided(true);
      say(prompt);
      return;
    }
    locked.current = true;
    held.current = false;
    stop();
    playPop();
    playWhee();
    const next = catchRider(progress, rider.rider);
    const b = button.getBoundingClientRect();
    const star = meter.current!.children[filled].getBoundingClientRect();
    const x = b.left + b.width / 2, y = b.top + b.height / 2;
    setJump({ lane: rider.lane, x, y, dx: star.left + star.width / 2 - x, dy: star.top + star.height / 2 - y });
    setWobble(null);
    saveRace(next);
    setProgress(next);
    setPhase("boost");
  }

  function hatch() {
    if (phase !== "egg" || !progress.egg) return;
    playCelebrate();
    earnSticker("awards", `dash-${progress.egg}`);
    saveRace({ wins: progress.wins, egg: null });
    setPhase("baby");
  }

  return (
    <main className="dash-game" data-world={TRACKS[wave.category]} data-phase={phase}
      data-frozen={freeze} data-ready={ready} lang={language}>
      <div className="rally-horizon" aria-hidden="true"/>
      <header className="dash-header">
        <button className="rally-control" onClick={() => { stop(); onHome(); }} aria-label={words.back}>←</button>
        <button className="rally-control" aria-label={words.voice} aria-pressed={!muted} onClick={toggle}>
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <path d="M3 15h7l10-8v26l-10-8H3Z" fill="currentColor"/>
            <path d={muted ? "M26 15l10 10m0-10L26 25" : "M26 14q6 6 0 12M31 8q12 12 0 24"}/>
          </svg>
        </button>
        {phase === "bonus" && <button className="dash-call bonus-call" onClick={() => say(words.bonus)}>{words.bonus}</button>}
        {(racing || phase === "boost") && <button className="dash-call" aria-label={`${words.hear}: ${prompt}`}
          disabled={!racing || !ready} onClick={() => { playHonk(); say(prompt); }}>
          <DashBadge category={wave.category} value={wave.target}/>
          <span>{prompt}</span>
        </button>}
        <div className="dash-score" aria-label={`${progress.wins} ${words.stars}`}>
          <span aria-hidden="true">★</span>{progress.wins}
        </div>
        <button className="rally-control park" onClick={() => { setParked(!parked); playPop(); }}
          disabled={phase === "boost" || showEgg} aria-pressed={parked} aria-label={parked ? words.resume : words.pause}>
          {parked ? "▶" : <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 9v22m14-22v22"/></svg>}
        </button>
      </header>
      <div className="rally-meter" ref={meter} aria-label={`${words.stars} ${filled}/${DASH_GOAL}`}>
        {stars.map(i => <span key={i} data-gold={i<filled} aria-hidden="true">★</span>)}
        <i aria-hidden="true"/>
      </div>

      <div className="dash-road" ref={track}>
        <div className="dash-rail" aria-hidden="true"/>
        {wave.riders.map(rider => {
          const winner = rider.lane === jump?.lane;
          return <div key={rider.lane} className={`dash-lane ${winner ? "leading" : ""}`}>
            <div className="kart-run">
              {phase !== "bonus" && <button className={`dash-rider ${racing && guided && rider.value === wave.target ? "dash-guide" : ""}
                ${winner ? "caught" : ""} ${wobble === rider.lane ? "wobble" : ""}`}
                aria-label={`${words.racers[rider.rider]} · ${rider.value}`}
                disabled={!racing || !ready}
                onPointerDown={event => {
                  if (!event.isPrimary || event.button !== 0) return;
                  held.current = true;
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onLostPointerCapture={() => { held.current = false; }}
                onClick={event => tap(rider, event.currentTarget)}>
                <DashKart entry={rider} category={wave.category}/>
              </button>}
            </div>
          </div>;
        })}
        <div className="dash-rail bottom" aria-hidden="true"/>
        {phase === "bonus" && progress.egg && <StarRun winner={progress.egg} language={language} parked={parked} onDone={finishBonus}/>}
      </div>
      <div className="rally-verge" aria-hidden="true"/>
      {jump && phase === "boost" && <div className="catch-star" aria-hidden="true" style={{
        left: jump.x, top: jump.y, "--dx": jump.dx+"px", "--dy": jump.dy+"px",
      } as CSSProperties}>★</div>}
      {showEgg && progress.egg && <section className="rally-reward" aria-live="polite">
        {phase === "egg" ? <>
          <h2>{words.egg}</h2>
          <button className="hatch-egg" onClick={hatch} aria-label={words.egg}><span aria-hidden="true">☝</span></button>
        </> : <>
          <h2>{words.racers[progress.egg]}</h2>
          <div className="baby-dino" role="img" aria-label={words.racers[progress.egg]}
            style={{ backgroundImage: `url("/dash/baby-${progress.egg}.webp")` }}/>
          <button className="race-next" onClick={() => { playNext(); advance(); }} aria-label={words.next}>
            {words.next} ➜
          </button>
          <Confetti/>
        </>}
      </section>}
    </main>
  );
}
