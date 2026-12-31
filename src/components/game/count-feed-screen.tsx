"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import {
  COUNT_FEED_FRIENDS, buildCountFeedRound, getCountFeedCountPhrase, getCountFeedPromptPhrase,
  mealProgress, mealsServed, plateColumns, saveMeals,
} from "@/lib/count-feed-data";
import { earnSticker } from "@/lib/progress-store";
import { getLibraryMessages } from "@/lib/game-library";
import { useFriendlySpeech } from "@/hooks/use-friendly-speech";
import { useGameAudio } from "@/hooks/use-game-audio";
import { BubbleBackground } from "./ocean-stage";
import { Confetti } from "./confetti";
import { FeedFriendStage, type FeedMotion } from "./feed-friend-stage";
import { FeedSnack } from "./feed-snack";
import "./count-feed-screen.css";

interface Bite {
  id: number;
  dx: number;
  dy: number;
  startX: number;
  startY: number;
}

interface Drag {
  pointer: number;
  x: number;
  y: number;
  moved: boolean;
}

export function CountFeedScreen({ language, onHome }: { language: string; onHome: () => void }) {
  const m = getLibraryMessages(language);
  const [round, setRound] = useState(() => buildCountFeedRound(mealsServed()));
  const [fed, setFed] = useState<Bite[]>([]);
  const [counting, setCounting] = useState(false);
  const [hint, setHint] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [rinsed, setRinsed] = useState<number[]>([]);
  const [prize, setPrize] = useState(false);
  const [ready, setReady] = useState(false);
  const locked = useRef(false);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const motion = useRef<FeedMotion>({ biteAt: -2000, aim: 0, dragging: false, full: false });
  const friend = useRef<HTMLDivElement>(null);
  const promptTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const unlockTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const nextTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const request = useRef(0);
  const { speak, prefetch, stop } = useFriendlySpeech();
  const { playCelebrate, playNext, playTap, playPop } = useGameAudio();
  const count = fed.length;
  const done = count === round.target;
  const { stars } = mealProgress(round.index,done);
  const { word, food } = round.friend;
  const prompt = getCountFeedPromptPhrase(round.friend,round.target);

  // Decode the cafe before asking for the first order. The CSS ocean is the offline fallback.
  useEffect(() => {
    let live = true;
    const image = new Image();
    image.src = window.matchMedia("(orientation: portrait)").matches
      ? "/assets/images/feed-tall.webp" : "/assets/images/feed-wide.webp";
    const fallback = setTimeout(() => setReady(true), 2000);
    image.decode().catch(() => {}).then(() => {
      clearTimeout(fallback);
      if (live) setReady(true);
    });
    return () => { clearTimeout(fallback); live = false; };
  }, []);

  useEffect(() => {
    if (!ready) return;
    prefetch(prompt);
    for (let i = 1; i <= round.target; i++) prefetch(getCountFeedCountPhrase(i));
    promptTimer.current = setTimeout(() => speak(prompt), 250);
    return () => clearTimeout(promptTimer.current);
  }, [prefetch, prompt, ready, round.target, speak]);

  useEffect(() => {
    if (counting || done || dragging) return;
    const timer = setTimeout(() => setHint(true), 4300);
    return () => clearTimeout(timer);
  }, [counting,done,dragging,round.index]);

  const cancel = useCallback(() => {
    request.current++;
    clearTimeout(promptTimer.current);
    clearTimeout(unlockTimer.current);
    clearTimeout(nextTimer.current);
    stop();
  }, [stop]);
  useEffect(() => cancel, [cancel]);

  const advance = useCallback(() => {
    cancel();
    locked.current = false;
    motion.current = { biteAt: -2000, aim: 0, dragging: false, full: false };
    setHint(false);
    setCounting(false);
    setPrize(false);
    setFed([]);
    setRinsed([]);
    setRound(previous => buildCountFeedRound(previous.index + 1, previous.target));
  }, [cancel]);

  const feed = (id: number, button: HTMLButtonElement, startX = 0, startY = 0) => {
    if (locked.current || done || fed.some(b => b.id === id) || !friend.current) return;
    locked.current = true;
    const ticket = ++request.current;
    clearTimeout(promptTimer.current);
    setHint(false);
    setCounting(true);
    const box = friend.current.getBoundingClientRect();
    const from = button.getBoundingClientRect();
    const dx = box.left + box.width * .5 - (from.left + from.width / 2);
    const dy = box.top + box.height * .60 - (from.top + from.height / 2);
    setFed([...fed, { id,dx,dy,startX,startY }]);
    const n = count + 1;
    const full = n === round.target;
    const started = performance.now();
    motion.current = { biteAt: started, full, aim: 0, dragging: false };
    playPop();
    const won = mealProgress(round.index,full).award;
    if (full) saveMeals(round.index + 1);
    if (won) earnSticker("awards", "chef");

    // Keep the visual bite and the spoken number together, even if speech is late or unavailable.
    let ended = false;
    const release = () => {
      if (ended || ticket !== request.current) return;
      ended = true;
      clearTimeout(unlockTimer.current);
      unlockTimer.current = setTimeout(() => {
        if (ticket !== request.current) return;
        if (!full) {
          locked.current = false;
          setCounting(false);
          return;
        }
        playCelebrate();
        if (won) setPrize(true);
        nextTimer.current = setTimeout(advance, won ? 4300 : 1550);
      }, Math.max(0, 940 - (performance.now() - started)));
    };
    unlockTimer.current = setTimeout(release, 3400);
    speak(getCountFeedCountPhrase(n), {onEnd: release});
  };

  // Bubbles wash the snacks on arrival. One tap pops and serves, or a swipe
  // rinses several portions without counting any that missed the friend.
  const rinse = (id: number) => {
    if (round.index === 0 || rinsed.includes(id) || count > 0) return;
    setRinsed(previous => previous.includes(id) ? previous : [...previous,id]);
    playTap();
  };

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId || !friend.current) return;
    const dx = event.clientX-current.x;
    const dy = event.clientY-current.y;
    if (!current.moved && Math.hypot(dx,dy) < 8) return;
    if (!current.moved) {
      setDragging(true);
      setHint(false);
      current.moved = true;
      motion.current.dragging = true;
    }
    if (count === 0 && round.index > 0) {
      const tray = event.currentTarget.closest(".cafe-tray");
      tray?.querySelectorAll(".cafe-plate").forEach((plate,i) => {
        const rect = plate.getBoundingClientRect();
        if (event.clientX >= rect.left && event.clientX <= rect.right &&
            event.clientY >= rect.top && event.clientY <= rect.bottom) rinse(i);
      });
    }
    const box = friend.current.getBoundingClientRect();
    const aim = (event.clientX-box.left) / box.width * 2 - 1;
    motion.current.aim = Math.max(-1,Math.min(1,aim));
    event.currentTarget.style.translate = `${dx}px ${dy}px`;
  };

  const releaseFood = (id: number, event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    drag.current = null;
    const button = event.currentTarget;
    button.style.translate = "";
    motion.current.dragging = false;
    setDragging(false);
    if (!current.moved || event.type !== "pointerup") return;
    suppressClick.current = true;
    const box = friend.current?.getBoundingClientRect();
    if (box && event.clientX >= box.left - 20 && event.clientX <= box.right + 20 &&
        event.clientY >= box.top - 20 && event.clientY <= box.bottom + 20) {
      feed(id, button, event.clientX-current.x, event.clientY-current.y);
    } else playTap();
  };

  const guide = hint ? Array.from({length: round.foodCount}, (_,i) => i).find(i => !fed.some(b => b.id === i)) : -1;

  return <main className="count-feed-screen" lang={language} data-ready={ready}>
    <BubbleBackground/>
    <header className="cafe-header">
      <button className="cafe-control" onClick={onHome} aria-label={m.home}>
        <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M18 7 5 20l13 13M7 20h28"/></svg>
      </button>
      <div className="cafe-sign">
        <h1>{m.games.count}</h1>
        <div className="meal-stars" role="img" aria-label={`${m.cafe.served} ${stars}/${COUNT_FEED_FRIENDS.length}`}>
          {COUNT_FEED_FRIENDS.map((f,i) => <svg key={f.word} data-won={stars>i} viewBox="0 0 40 40" aria-hidden="true">
            <path d="M20 4 25 14 37 16 28 24 30 35 20 30 10 35 12 24 3 16 15 14Z"/>
          </svg>)}
        </div>
      </div>
      <button className="cafe-control" disabled={done || counting} onClick={() => {
        clearTimeout(promptTimer.current);
        speak(prompt);
      }} aria-label={m.cafe.again}>
        <svg viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" d="M4 15h6l10-8v26l-10-8H4Z"/><path d="M26 14q6 6 0 12M31 8q12 12 0 24" strokeWidth="3.5"/></svg>
      </button>
    </header>

    <section className="cafe-service" aria-label={m.cafe[word]}>
      <div className="cafe-order" key={round.index} aria-label={`${round.target} ${m.cafe[food.one]}`}>
        <div className="cafe-request"><strong>{round.target}</strong><FeedSnack food={food.one}/></div>
        <div className="meal-progress" role="status" aria-live="polite">
          <span className="sr-only">{m.cafe[food.one]} {count} / {round.target}</span>
          {Array.from({length:round.target}, (_,i) => <i key={i} data-filled={i<count} aria-hidden="true"/>)}
        </div>
      </div>
      <div className="cafe-guest" ref={friend} data-drag={dragging}>
        <FeedFriendStage word={word} motion={motion}/>
        {count>0 && <span className="bite-count" key={count} aria-hidden="true">{count}</span>}
        {done && <div className="meal-love" aria-hidden="true"><b>♥</b><b>♥</b><b>♥</b></div>}
      </div>
    </section>

    <div className="cafe-counter" style={{
      "--wide": plateColumns(round.foodCount,6), "--tall": plateColumns(round.foodCount,4)
    } as CSSProperties}>
      <div className="cafe-tray" key={round.index}>
        {Array.from({length:round.foodCount}, (_,id) => {
          const bite = fed.find(piece => piece.id === id);
          return <div className="cafe-plate" key={id} data-empty={!!bite} data-guide={guide===id}>
            {round.index>0 && <i aria-hidden="true" className="rinse-bubble" data-pop={rinsed.includes(id) || count>0} />}
            <button className="cafe-serving" aria-label={`${m.cafe[food.one]} ${id+1}`}
              disabled={!!bite || done || counting || !ready}
              style={bite ? { "--x": bite.dx+"px", "--y": bite.dy+"px", "--start-x": bite.startX+"px", "--start-y": bite.startY+"px" } as CSSProperties : undefined}
              onPointerDown={event => {
                if (!event.isPrimary || event.button !== 0 || drag.current) return;
                suppressClick.current = false;
                rinse(id);
                event.currentTarget.setPointerCapture(event.pointerId);
                drag.current = { pointer:event.pointerId,x:event.clientX,y:event.clientY,moved:false };
              }}
              onPointerMove={move} onPointerUp={e=>releaseFood(id,e)}
              onPointerCancel={e=>releaseFood(id,e)} onLostPointerCapture={e=>releaseFood(id,e)}
              onClick={event => {
                if (!suppressClick.current || event.detail===0) feed(id,event.currentTarget);
                suppressClick.current = false;
              }}>
              <FeedSnack food={food.one}/>
            </button>
          </div>;
        })}
      </div>
      {done && !prize && <button className="cafe-control meal-next" onClick={() => {playNext();advance();}} aria-label={m.cafe.next}>➜</button>}
    </div>
    {done && <Confetti/>}
    {prize && <div className="chef-prize">
      <h2>{m.cafe.award}</h2>
      <div role="img" aria-label={m.cafe.Octopus}/>
      <button className="cafe-control" aria-label={m.cafe.next} onClick={() => {playNext();advance();}}>➜</button>
    </div>}
  </main>;
}
