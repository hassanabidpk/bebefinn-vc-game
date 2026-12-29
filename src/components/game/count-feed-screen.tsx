"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  buildCountFeedRound,
  getCountFeedCountPhrase,
  getCountFeedPromptPhrase,
  type CountFeedRound,
} from "@/lib/count-feed-data";
import { useFriendlySpeech } from "@/hooks/use-friendly-speech";
import { useGameAudio } from "@/hooks/use-game-audio";
import { BubbleBackground } from "./ocean-stage";
import { SillyBurst, isSurpriseWin } from "./silly-burst";
import { Confetti } from "./confetti";

const friendPosition: Record<string, string> = {
  Octopus: "0 0", Turtle: "50% 0", Whale: "100% 0", Fish: "0 100%", Shark: "50% 100%",
};

const PAUSE_AFTER_PRAISE_MS = 600;
const COUNT_SPEECH_FALLBACK_MS = 3500;
const CELEBRATION_FALLBACK_MS = 6000;

interface FedFood {
  dropped: boolean;
  id: number;
  /** Offset from the food to the friend, driving the fly-in animation. */
  dx: number;
  dy: number;
}

function layoutCenter(element: HTMLElement) {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

interface CountFeedScreenProps {
  onHome: () => void;
}

export function CountFeedScreen({ onHome }: CountFeedScreenProps) {
  const [round, setRound] = useState<CountFeedRound>(() => buildCountFeedRound(0));
  const [fed, setFed] = useState<FedFood[]>([]);
  const [counting, setCounting] = useState(false);
  const countingRef = useRef(false);
  const countRequestId = useRef(0);
  const countTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const drag = useRef<{ pointer: number; x: number; y: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const friendRef = useRef<HTMLDivElement | null>(null);
  const promptTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const celebrationId = useRef(0);
  const { speak, prefetch } = useFriendlySpeech();
  const { playCelebrate, playNext, playTap } = useGameAudio();

  const count = fed.length;
  const done = count >= round.target;
  const food = round.friend.food;
  const prompt = getCountFeedPromptPhrase(round.friend, round.target);

  const clearPromptTimer = useCallback(() => {
    if (!promptTimer.current) return;
    clearTimeout(promptTimer.current);
    promptTimer.current = null;
  }, []);

  // New round: prefetch its lines, then say who is hungry for how many.
  useEffect(() => {
    prefetch(prompt);
    for (let n = 1; n <= round.target; n += 1) prefetch(getCountFeedCountPhrase(n));
    promptTimer.current = setTimeout(() => {
      promptTimer.current = null;
      speak(prompt);
    }, 250);
    return clearPromptTimer;
  }, [clearPromptTimer, prefetch, prompt, round.index, round.target, speak]);

  useEffect(() => {
    return () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
      if (countTimer.current) clearTimeout(countTimer.current);
      celebrationId.current += 1;
    };
  }, []);

  const advance = useCallback(() => {
    celebrationId.current += 1;
    if (advanceTimer.current) {
      clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
    if (countTimer.current) clearTimeout(countTimer.current);
    countingRef.current = false;
    setCounting(false);
    setFed([]);
    setRound((previous) => buildCountFeedRound(previous.index + 1, previous.target));
  }, []);

  const celebrate = useCallback(
    (lastCountPhrase: string) => {
      const id = ++celebrationId.current;
      const goNext = () => {
        if (id === celebrationId.current) advance();
      };
      playCelebrate();

      // Final count, then a short pause — advance from real audio completion.
      speak(lastCountPhrase, {
        onEnd: () => {
          if (id !== celebrationId.current) return;
          if (advanceTimer.current) clearTimeout(advanceTimer.current);
          advanceTimer.current = setTimeout(goNext, PAUSE_AFTER_PRAISE_MS);
        },
      });

      // A stalled speech engine must never trap the child on a fed friend.
      advanceTimer.current = setTimeout(goNext, CELEBRATION_FALLBACK_MS);
    },
    [advance, playCelebrate, speak]
  );

  const onFood = useCallback(
    (id: number, button: HTMLButtonElement, dropped = false) => {
      // Extra taps once the friend is full are simply ignored — no "wrong" feedback.
      if (countingRef.current || done || fed.some((piece) => piece.id === id)) return;
      clearPromptTimer();
      const from = layoutCenter(button);
      const to = friendRef.current ? layoutCenter(friendRef.current) : from;
      const nextFed = [...fed, { id, dx: to.x - from.x, dy: to.y - from.y, dropped }];
      setFed(nextFed);
      playTap();

      const countPhrase = getCountFeedCountPhrase(nextFed.length);
      if (nextFed.length >= round.target) celebrate(countPhrase);
      else {
        // Let each number finish before accepting another piece. The ref also
        // guards a second pointer arriving before React renders disabled buttons.
        const roundId = celebrationId.current;
        const requestId = ++countRequestId.current;
        countingRef.current = true;
        setCounting(true);
        const release = () => {
          if (roundId !== celebrationId.current || requestId !== countRequestId.current) return;
          if (countTimer.current) clearTimeout(countTimer.current);
          countingRef.current = false;
          setCounting(false);
        };
        countTimer.current = setTimeout(release, COUNT_SPEECH_FALLBACK_MS);
        speak(countPhrase, { onEnd: release });
      }
    },
    [celebrate, clearPromptTimer, done, fed, playTap, round.target, speak]
  );

  const moveFood = (event: React.PointerEvent<HTMLButtonElement>) => {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    const x = event.clientX - current.x;
    const y = event.clientY - current.y;
    if (Math.hypot(x, y) > 8) current.moved = true;
    if (current.moved) event.currentTarget.style.translate = `${x}px ${y}px`;
  };

  const releaseFood = (id: number, event: React.PointerEvent<HTMLButtonElement>) => {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    drag.current = null;
    const button = event.currentTarget;
    button.style.translate = "";
    if (!current.moved || event.type !== "pointerup") return;
    suppressClick.current = true;
    const box = friendRef.current?.getBoundingClientRect();
    if (box && event.clientX >= box.left - 22 && event.clientX <= box.right + 22 &&
        event.clientY >= box.top - 22 && event.clientY <= box.bottom + 22) {
      onFood(id, button, true);
    } else playTap();
  };

  const repeatPrompt = () => {
    clearPromptTimer();
    speak(prompt);
  };

  // Alternating class names restart the gulp animation on every bite.
  const gulpClass = count ? (count % 2 ? "count-gulp-odd" : "count-gulp-even") : "";

  return (
    <div
      className="count-feed-screen"
      style={{ ["--count-friend" as string]: round.friend.color } as React.CSSProperties}
    >
      <BubbleBackground />

      <header className="lesson-header">
        <button className="sea-button text-3xl" onClick={onHome} aria-label="Back home">←</button>
        <div className="progress-pill">
          <div className="progress-pill-row">
            <span className="progress-letter">Count & Feed</span>
            <span className="progress-count">Round {round.index + 1}</span>
          </div>
        </div>
        <button
          className="sea-button text-3xl"
          onClick={repeatPrompt}
          aria-label="Say it again"
          disabled={done || counting}
        >
          🔊
        </button>
      </header>

      <div className="count-body">
        <div className={`count-friend ${done ? "count-friend-happy" : ""}`}>
          <div
            ref={friendRef}
            className={`count-friend-photo ${gulpClass}`}
            role="img"
            aria-label={round.friend.word}
            style={{ backgroundPosition: friendPosition[round.friend.word] }}
          />
          {count > 0 && <span className="bite-number" key={count} aria-hidden="true">{count}</span>}
          <div className="count-target">
            <span className="count-numeral" aria-label={`${count} of ${round.target}`}>
              <span className="count-current">{count}</span>
              <span className="count-goal">/ {round.target}</span>
            </span>
            <div
              className="count-dots"
              role="img"
              aria-label={`${count} of ${round.target} ${food.many}`}
            >
              {Array.from({ length: round.target }, (_, i) => (
                <span
                  key={`${round.index}-${i}`}
                  className={`count-dot ${i < count ? "count-dot-filled" : ""}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Positioned wrapper centres the Next button over the tray; it has no
            border, so layoutCenter() offsets for the food stay exact. */}
        <div className="count-tray-area">
          <div className="count-tray" key={`tray-${round.index}`}>
            {Array.from({ length: round.foodCount }, (_, i) => {
              const fedShell = fed.find((piece) => piece.id === i);
              return (
                <button
                  key={`${round.index}-${i}`}
                  className={`count-shell ${fedShell ? "count-shell-fed" : ""} ${fedShell?.dropped ? "delivered" : ""} ${
                    done && !fedShell ? "count-shell-resting" : ""
                  }`}
                  style={
                    fedShell
                      ? ({
                          ["--count-fly-x" as string]: `${fedShell.dx}px`,
                          ["--count-fly-y" as string]: `${fedShell.dy}px`,
                        } as React.CSSProperties)
                      : undefined
                  }
                  onPointerDown={event => {
                    if (!event.isPrimary || event.button !== 0) return;
                    suppressClick.current = false;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
                  }}
                  onPointerMove={moveFood}
                  onPointerUp={event => releaseFood(i, event)}
                  onLostPointerCapture={event => releaseFood(i, event)}
                  onPointerCancel={event => releaseFood(i, event)}
                  onClick={event => {
                    if (event.detail === 0 || !suppressClick.current) onFood(i, event.currentTarget);
                    suppressClick.current = false;
                  }}
                  disabled={done || counting || Boolean(fedShell)}
                  aria-label={`${food.one} ${i + 1}`}
                >
                  <span className="count-shell-emoji" aria-hidden>{food.emoji}</span>
                </button>
              );
            })}
          </div>
          {done ? (
            <button
              className="count-next"
              onClick={() => {
                playNext();
                advance();
              }}
              aria-label="Next friend"
            >
              ➡️
            </button>
          ) : null}
        </div>
      </div>

      {done ? <Confetti key={`confetti-${round.index}`} /> : null}
      {done && isSurpriseWin(round.index + 1) ? <SillyBurst key={`silly-${round.index}`} /> : null}
    </div>
  );
}
