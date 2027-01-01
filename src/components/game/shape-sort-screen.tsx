"use client";

import { markDiscovery } from "@/lib/world-rewards";

/**
 * Shape Sort — a sandy sorter board with one hole per shape, and the loose
 * shapes in a tray below. Drag a shape into its hole, or tap a shape and then
 * tap a hole. Wrong holes just send the shape swimming home: no fail states,
 * no timers, and every finished board is a celebration.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useFriendlySpeech } from "@/hooks/use-friendly-speech";
import { useGameAudio } from "@/hooks/use-game-audio";
import {
  buildShapeRound,
  findDropHole,
  getShapeNamePhrase,
  isCorrectDrop,
  SHAPE_SORT_PHRASES,
  SHAPE_SORT_PROMPT_PHRASE,
  SHAPE_VIEW_BOX,
  toLocalDelta,
  type DropTarget,
  type LinearTransform,
  type ShapeDef,
  type ShapeId,
} from "@/lib/shape-sort-data";
import { BubbleBackground } from "./ocean-stage";
import { SillyBurst, isSurpriseWin } from "./silly-burst";
import { Confetti } from "./confetti";

/** Finger travel (screen px) before a press becomes a drag instead of a tap. */
const DRAG_START_PX = 8;
const PAUSE_AFTER_PRAISE_MS = 700;
const CELEBRATION_FALLBACK_MS = 5000;

interface DragState {
  shape: ShapeDef;
  pointerId: number;
  startX: number;
  startY: number;
  /** Where the piece already sat (e.g. caught mid bounce-back) when pressed. */
  originX: number;
  originY: number;
  moved: boolean;
  frame: LinearTransform;
}

/** Convert pointer travel to local coordinates if a parent animates. */
function getAncestorTransform(element: Element): LinearTransform {
  let matrix = new DOMMatrix();
  for (let node = element.parentElement; node; node = node.parentElement) {
    const transform = getComputedStyle(node).transform;
    if (transform && transform !== "none") matrix = new DOMMatrix(transform).multiply(matrix);
  }
  return matrix;
}

interface ShapeGlyphProps {
  shape: ShapeDef;
  className: string;
}

/** One shape outline — the same path draws the loose piece and its hole. */
function ShapeGlyph({ shape, className }: ShapeGlyphProps) {
  return (
    <svg className={className} viewBox={SHAPE_VIEW_BOX} aria-hidden="true" focusable="false">
      {className !== "shapes-hole-svg" && <path d={shape.path} transform="translate(0 6)"
        fill="#814420" stroke="#814420" strokeWidth={5} strokeLinejoin="round"/>}
      <path
        d={shape.path}
        fill={shape.color}
        stroke="#fff"
        strokeWidth={5}
        strokeLinejoin="round"
      />
      {className !== "shapes-hole-svg" && <g transform={shape.id === "triangle" ? "translate(0 10)" : undefined}>
        <circle cx="41" cy="47" r="3.7" fill="#132d49"/><circle cx="59" cy="47" r="3.7" fill="#132d49"/>
        <path d="M44 55Q50 63 56 55" fill="none" stroke="#132d49" strokeWidth="3" strokeLinecap="round"/>
      </g>}
    </svg>
  );
}

interface ShapeSortScreenProps {
  onHome: () => void;
}

export function ShapeSortScreen({ onHome }: ShapeSortScreenProps) {
  const retries = useRef(0);
  const [round, setRound] = useState(() => ({ number: 1, ...buildShapeRound(1) }));
  const [placed, setPlaced] = useState<ShapeId[]>([]);
  const [selectedHole, setSelectedHole] = useState<ShapeId | null>(null);
  const [selectedId, setSelectedId] = useState<ShapeId | null>(null);
  const [wrongHoleId, setWrongHoleId] = useState<ShapeId | null>(null);
  const [celebrating, setCelebrating] = useState(false);

  const holeRefs = useRef(new Map<ShapeId, HTMLButtonElement>());
  const dragRef = useRef<DragState | null>(null);
  // A finished drag still fires a click on the piece; swallow that one click.
  const suppressClickRef = useRef<ShapeId | null>(null);
  // Bumped on every new round (and unmount) so stale speech callbacks die.
  const roundToken = useRef(0);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrongTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { speak, prefetch } = useFriendlySpeech();
  const { playBoing, playCelebrate, playTap } = useGameAudio();

  useEffect(() => {
    for (const phrase of SHAPE_SORT_PHRASES) prefetch(phrase);
  }, [prefetch]);

  // New round: tell the child what to do — no reading required.
  useEffect(() => {
    const timer = setTimeout(() => speak(SHAPE_SORT_PROMPT_PHRASE), 300);
    return () => clearTimeout(timer);
  }, [round.number, speak]);

  useEffect(() => {
    return () => {
      roundToken.current += 1;
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
      if (wrongTimer.current) clearTimeout(wrongTimer.current);
    };
  }, []);

  const advance = useCallback(() => {
    roundToken.current += 1;
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    if (wrongTimer.current) clearTimeout(wrongTimer.current);
    dragRef.current = null;
    suppressClickRef.current = null;
    const change = retries.current >= 2 ? -1 : retries.current === 1 ? 0 : 1;
    retries.current = 0;
    setRound(current => {
      const level = Math.max(1, Math.min(3, current.holes.length - 2 + change));
      return { number: current.number + 1, ...buildShapeRound(level) };
    });
    setPlaced([]);
    setSelectedId(null);
    setSelectedHole(null);
    setWrongHoleId(null);
    setCelebrating(false);
  }, []);

  const celebrate = (lastShape: ShapeDef) => {
    markDiscovery("shapes");
    const token = roundToken.current;
    setCelebrating(true);
    playCelebrate();

    const scheduleAdvance = (delay: number) => {
      if (token !== roundToken.current) return;
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
      advanceTimer.current = setTimeout(advance, delay);
    };

    // Name the last shape, then praise, and advance from real audio completion.
    speak(getShapeNamePhrase(lastShape), {
      onEnd: () => {
        scheduleAdvance(PAUSE_AFTER_PRAISE_MS);
      },
    });
    // A stalled speech engine must never trap the child on a finished board.
    scheduleAdvance(CELEBRATION_FALLBACK_MS);
  };

  const place = (shape: ShapeDef) => {
    if (placed.includes(shape.id) || celebrating) return;
    const nextPlaced = [...placed, shape.id];
    setPlaced(nextPlaced);
    setSelectedId(null);
    setSelectedHole(null);
    if (nextPlaced.length >= round.holes.length) {
      celebrate(shape);
      return;
    }
    playTap();
    speak(getShapeNamePhrase(shape));
  };

  const tryAgain = (holeId: ShapeId) => {
    retries.current += 1;
    setWrongHoleId(holeId);
    playBoing();
    if (wrongTimer.current) clearTimeout(wrongTimer.current);
    wrongTimer.current = setTimeout(() => setWrongHoleId(null), 550);
  };

  const onPieceClick = (shape: ShapeDef) => {
    if (suppressClickRef.current === shape.id) {
      suppressClickRef.current = null;
      return;
    }
    if (celebrating || placed.includes(shape.id)) return;
    if (selectedHole === shape.id) { place(shape); return; }
    setSelectedHole(null);
    setSelectedId(selectedId === shape.id ? null : shape.id);
    speak(getShapeNamePhrase(shape));
  };

  const onHoleClick = (hole: ShapeDef) => {
    if (celebrating) return;
    const piece = round.pieces.find((candidate) => candidate.id === selectedId);
    if (!piece && !placed.includes(hole.id)) {
      setSelectedHole(selectedHole === hole.id ? null : hole.id);
    }
    if (!piece || placed.includes(hole.id)) {
      speak(getShapeNamePhrase(hole));
      return;
    }
    if (isCorrectDrop(piece.id, hole.id)) place(piece);
    else tryAgain(hole.id);
  };

  const openHoles = (): DropTarget[] =>
    round.holes
      .filter((hole) => !placed.includes(hole.id))
      .flatMap((hole) => {
        const node = holeRefs.current.get(hole.id);
        return node ? [{ id: hole.id, rect: node.getBoundingClientRect() }] : [];
      });

  const startDrag = (shape: ShapeDef, event: React.PointerEvent<HTMLButtonElement>) => {
    suppressClickRef.current = null;
    if (celebrating || dragRef.current) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const piece = event.currentTarget;
    piece.setPointerCapture(event.pointerId);
    // Freeze a piece caught mid bounce-back right where it is.
    const transform = getComputedStyle(piece).transform;
    const current = transform && transform !== "none" ? new DOMMatrix(transform) : new DOMMatrix();
    piece.style.transition = "none";
    piece.style.transform = `translate(${current.e}px, ${current.f}px)`;
    dragRef.current = {
      shape,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: current.e,
      originY: current.f,
      moved: false,
      frame: getAncestorTransform(piece),
    };
  };

  const moveDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < DRAG_START_PX) return;
      drag.moved = true;
      setSelectedHole(null);
      setSelectedId(drag.shape.id);
      speak(getShapeNamePhrase(drag.shape));
    }
    const local = toLocalDelta(dx, dy, drag.frame);
    event.currentTarget.style.transform =
      `translate(${drag.originX + local.x}px, ${drag.originY + local.y}px)`;
  };

  const endDrag = (event: React.PointerEvent<HTMLButtonElement>, dropped: boolean) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    const piece = event.currentTarget;
    const bounds = piece.getBoundingClientRect();
    // Glide home via the CSS transition (instant under reduced motion). A
    // correct drop unmounts the piece, so its return trip is never seen.
    piece.style.transition = "";
    piece.style.transform = "";
    if (!drag.moved) return; // a plain tap — onClick picks it up
    suppressClickRef.current = drag.shape.id;
    if (!dropped) return;
    const holeId = findDropHole(
      { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 },
      openHoles()
    );
    if (!holeId) return; // open water: just swim home, no words needed
    if (isCorrectDrop(drag.shape.id, holeId)) place(drag.shape);
    else tryAgain(holeId);
  };

  const next = () => {
    playTap();
    advance();
  };

  return (
    <div className={`shapes-screen ${celebrating ? "celebrating" : ""}`}>
      <BubbleBackground />

      <header className="lesson-header">
        <button className="icon-btn" onClick={onHome} aria-label="Back home">←</button>
        <div className="progress-pill" aria-label={`${placed.length} of ${round.holes.length} shapes sorted`}>
          <div className="progress-pill-row">
            <span className="progress-letter">🔷 Shapes</span>
            <span className="progress-count">{placed.length} / {round.holes.length}</span>
          </div>
        </div>
        <div />
        <button
          className="icon-btn"
          onClick={() => speak(SHAPE_SORT_PROMPT_PHRASE)}
          aria-label="Say it again"
          disabled={celebrating}
        >
          🔊
        </button>
      </header>

      <div className="shapes-body" data-count={round.holes.length}>
        <div
          className={`shapes-board ${selectedId && !celebrating ? "picking" : ""}`}
          role="group"
          aria-label="Shape holes"
        >
          {round.holes.map((hole) => {
            const filled = placed.includes(hole.id);
            return (
              <button
                key={`${round.number}-${hole.id}`}
                ref={(node) => {
                  if (node) holeRefs.current.set(hole.id, node);
                  else holeRefs.current.delete(hole.id);
                }}
                className={`shapes-hole ${filled ? "filled" : ""} ${
                  wrongHoleId === hole.id ? "try-again" : (selectedId === hole.id || selectedHole === hole.id) && !filled ? "shape-hint" : ""
                }`}
                onClick={() => onHoleClick(hole)}
                aria-label={filled ? `${hole.word}, sorted` : `${hole.word} hole`}
              >
                <ShapeGlyph shape={hole} className="shapes-hole-svg" />
                {filled ? <ShapeGlyph shape={hole} className="shapes-hole-piece" /> : null}
              </button>
            );
          })}
          <div className="shape-wheels" aria-hidden="true"><i/><i/></div>
        </div>
        <div className="shapes-tray" role="group" aria-label="Shapes to sort">
          {celebrating ? (
            <button className="shapes-next-btn" onClick={next} aria-label="Next shapes">
              <svg className="shapes-next-icon" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                <path
                  d="M 36 24 L 76 50 L 36 76 Z"
                  fill="currentColor"
                  stroke="currentColor"
                  strokeWidth={12}
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          ) : (
            round.pieces.map((piece) => (
              <div key={`${round.number}-${piece.id}`} className="shapes-tray-slot">
                {placed.includes(piece.id) ? null : (
                  <button
                    className={`shapes-piece ${selectedId === piece.id || selectedHole === piece.id ? "selected" : ""}`}
                    onClick={() => onPieceClick(piece)}
                    onPointerDown={(event) => startDrag(piece, event)}
                    onPointerMove={moveDrag}
                    onPointerUp={(event) => endDrag(event, true)}
                    onPointerCancel={(event) => endDrag(event, false)}
                    aria-label={piece.word}
                    aria-pressed={selectedId === piece.id}
                  >
                    <ShapeGlyph shape={piece} className="shapes-piece-svg" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {celebrating ? <Confetti key={`confetti-${round.number}`} /> : null}
      {celebrating && isSurpriseWin(round.number) ? <SillyBurst key={`silly-${round.number}`} /> : null}
    </div>
  );
}
