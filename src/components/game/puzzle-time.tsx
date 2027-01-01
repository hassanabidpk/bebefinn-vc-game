"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useGameAudio } from "@/hooks/use-game-audio";
import { useGameNarration } from "@/hooks/use-game-narration";
import { useLocalGame } from "@/hooks/use-local-game";
import { dealPuzzle, fitPiece, gridFor, nearSlot, parsePuzzle, puzzlePictures, puzzleSizes,
  puzzleWords, PUZZLE_SAVE, trayFor, type Size } from "@/lib/puzzle-time";
import { markDiscovery } from "@/lib/world-rewards";
import { Confetti } from "./confetti";
import { LessonVideo } from "./lesson-video";
import { PuzzlePiece } from "./puzzle-piece";
import "./puzzle-time.css";

interface Props { onHome: () => void; language: string }
interface Drag { pointer: number; x: number; y: number; moved: boolean }

export function PuzzleTime({ onHome, language }: Props) {
  const { state, update } = useLocalGame(PUZZLE_SAVE, parsePuzzle);
  const words = puzzleWords(language);
  const { say, stop } = useGameNarration(language);
  const { playPop, playNext, playCelebrate, playTap } = useGameAudio();
  const [selected, setSelected] = useState<number | null>(null);
  const [hint, setHint] = useState<number | null>(null);
  const [movie, setMovie] = useState(false);
  const [replay, setReplay] = useState(0);
  const [won, setWon] = useState(false);
  const [ready, setReady] = useState("");
  const [browsing, setBrowsing] = useState(false);
  const drag = useRef<Drag | null>(null);
  const suppressTap = useRef(false);
  const gallery = useRef<HTMLDialogElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const animal = puzzlePictures[state?.picture ?? 0];
  const image = "/learn/cards/" + animal.id + ".webp";
  const locale = language.startsWith("ko") ? "ko" : "en";
  const done = !!state && state.placed.length === state.size;

  useEffect(() => {
    let live = true;
    const img = new Image();
    img.src = image;
    img.decode().then(() => { if (live) setReady(image); }, () => { if (live) setReady("error"); });
    return () => { live = false; };
  }, [image]);

  useEffect(() => {
    if (!state || done || browsing || hint !== null || ready !== image) return;
    const timer = setTimeout(() => {
      setHint(selected ?? trayFor(state).find(piece => piece !== null) ?? null);
      say(words.here);
    }, 5500);
    return () => clearTimeout(timer);
  }, [state, selected, done, browsing, hint, ready, image, say, words]);

  useEffect(() => {
    if (!won || browsing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => { stop(); setMovie(true); setWon(false); }, 1400);
    return () => clearTimeout(timer);
  }, [won, browsing, stop]);

  useEffect(() => {
    if (ready === image && !done && state?.placed.length === 0 && !browsing) say(words.start);
  }, [ready, image, done, state?.placed.length, browsing, say, words]);

  if (!state) return null;
  const puzzle = state;
  const { columns, rows } = gridFor(puzzle.size);
  const slots = trayFor(puzzle);

  function reset(picture: number, size: Size) {
    stop();
    setMovie(false);
    setWon(false);
    setHint(null);
    setSelected(null);
    drag.current = null;
    playNext();
    update(previous => dealPuzzle(picture, size, previous.completed));
  }

  function showHint(id: number) {
    playTap();
    setHint(id);
    setSelected(id);
    say(words.here);
  }

  function place(piece: number, hole: number) {
    const next = fitPiece(puzzle, piece, hole);
    if (next === puzzle) { showHint(piece); return; }
    setSelected(null);
    setHint(null);
    stop();
    update(() => next);
    if (next.placed.length === puzzle.size) {
      markDiscovery("puzzle");
      setWon(true);
      playCelebrate();
    } else playPop();
  }

  function endDrag(e: PointerEvent<HTMLButtonElement>, id: number, drop: boolean) {
    const active = drag.current;
    if (!active || active.pointer !== e.pointerId) return;
    drag.current = null;
    const button = e.currentTarget;
    button.style.transform = "";
    button.removeAttribute("data-drag");
    if (!active.moved) return;
    suppressTap.current = true;
    if (!drop) return;
    const hole = board.current?.children[id];
    if (hole && nearSlot(e.clientX, e.clientY, hole.getBoundingClientRect())) place(id, id);
    else showHint(id);
  }

  return <main className="jig" data-scene={animal.scene} lang={language}>
    <header>
      <button className="jig-tool" onClick={onHome} aria-label={words.home}>←</button>
      <button className="jig-title" aria-label={words.gallery} onClick={() => {
        stop(); setMovie(false); setWon(false); setBrowsing(true); gallery.current?.showModal();
      }}>
        <span aria-hidden="true">🧩</span> {animal[locale]} <small>▾</small>
      </button>
      <button className="jig-tool" aria-label={done ? words.play : words.hint} onClick={() => {
        if (done) { setWon(false); setReplay(n => n + 1); setMovie(true); }
        else showHint(selected ?? slots.find(id => id !== null)!);
      }}>{done ? "▶" : "💡"}</button>
    </header>
    {ready === image ? <div className="jig-room" data-done={done} style={{
      "--cols": columns, "--rows": rows, "--slots": slots.length,
    } as CSSProperties}>
      <div className="jig-frame">
        <div className="jig-board" ref={board}>
          {Array.from({ length: puzzle.size }, (_, id) => {
            const fitted = puzzle.placed.includes(id);
            return <button key={id} disabled={fitted} className="jig-hole" aria-label={words.hole + " " + (id+1)}
              data-lit={id === hint || id === selected} data-slot={id} onClick={() => {
                if (selected !== null) place(selected,id);
                else if (slots.includes(id)) showHint(id);
                else showHint(slots.find(value => value !== null)!);
              }}>
              <PuzzlePiece id={id} image={image} size={puzzle.size} ghost={!fitted}/>
            </button>;
          })}
          {done && <div className="jig-picture" style={{ backgroundImage: `url("${image}")` }}>
            {movie && <LessonVideo key={replay} src={`/learn/films/${animal.id}.mp4`} label={animal[locale]}
              language={language} onPreviewEnd={() => setMovie(false)}/>}
          </div>}
        </div>
      </div>
      {done ? <section className="jig-finish" aria-live="polite">
        <h1>{words.complete}</h1>
        <div>
          <button className="jig-tool" aria-label={words.again} onClick={() => reset(puzzle.picture,puzzle.size)}>↻</button>
          <button className="jig-next" onClick={() => reset((puzzle.picture + 1) % puzzlePictures.length,puzzle.size)}>
            {words.next} ➜
          </button>
        </div>
      </section> : <section className="jig-tray" data-count={slots.length}>
        {slots.map((id,i) => id === null ? <span className="jig-check" key={"slot"+i}>✓</span> :
          <button key={id} data-piece={id} aria-label={words.piece + " " + (id+1)}
            aria-pressed={selected===id} data-lit={hint===id}
            onPointerDown={e => {
              if (!e.isPrimary || e.button !== 0 || drag.current) return;
              suppressTap.current = false;
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { pointer: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
            }}
            onPointerMove={e => {
              const active = drag.current;
              if (!active || active.pointer !== e.pointerId) return;
              const dx = e.clientX - active.x, dy = e.clientY - active.y;
              if (!active.moved) {
                if (Math.hypot(dx,dy) < 7) return;
                active.moved = true;
                setSelected(id);
                setHint(null);
                e.currentTarget.dataset.drag = "true";
              }
              e.currentTarget.style.transform = `translate(${dx}px,${dy}px)`;
            }}
            onPointerUp={e => endDrag(e,id,true)}
            onPointerCancel={e => endDrag(e,id,false)}
            onLostPointerCapture={e => endDrag(e,id,false)}
            onClick={e => {
              if (e.detail && suppressTap.current) { suppressTap.current = false; return; }
              playTap();
              setSelected(selected === id && hint !== id ? null : id);
              setHint(null);
            }}>
            <PuzzlePiece id={id} image={image} size={puzzle.size}/>
          </button>)}
      </section>}
    </div> : <div role="status">{ready === "error" ? words.gallery : "🧩"}</div>}
    <footer aria-label={puzzle.placed.length + " / " + puzzle.size}>
      {Array.from({ length: puzzle.size }, (_,i) => <span key={i} data-earned={i < puzzle.placed.length}>★</span>)}
    </footer>
    {won && <Confetti/>}
    <dialog ref={gallery} className="jig-gallery" aria-label={words.gallery} onClose={() => setBrowsing(false)}>
      <header><h2>{words.gallery}</h2>
        <button className="jig-tool" aria-label={words.close} onClick={() => gallery.current?.close()}>×</button>
      </header>
      <div className="jig-sizes">
        {puzzleSizes.map(size => <button key={size} aria-label={size + " " + words.count} aria-pressed={size === puzzle.size}
          onClick={() => {
            if (size !== puzzle.size) reset(puzzle.picture,size);
            gallery.current?.close();
          }}>{size}</button>)}
      </div>
      <section>
        {puzzlePictures.map((picture,i) => <button key={picture.id} aria-label={picture[locale]}
          onClick={() => {
            if (puzzle.picture !== i) reset(i,puzzle.size);
            gallery.current?.close();
          }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/learn/cards/${picture.id}.webp`} alt="" fetchPriority="low" draggable={false}/>
          {puzzle.completed.includes(i) && <span>★</span>}
        </button>)}
      </section>
    </dialog>
  </main>;
}
