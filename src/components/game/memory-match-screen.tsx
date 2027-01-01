"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useFriendlySpeech } from "@/hooks/use-friendly-speech";
import { useGameAudio } from "@/hooks/use-game-audio";
import { useGameNarration } from "@/hooks/use-game-narration";
import {
  flipMemoryCard, getMemoryMatchPairPhrase, hideMismatchedCards, isBoardCleared,
  MEMORY_MATCH_PAIR_STEPS, themeForRound, type MemoryCard,
} from "@/lib/memory-match-data";
import {
  dealMemoryRun, MEMORY_SAVE, memoryArt, openTreasure, restoreMemoryRun, saveMemoryRun, twinHint,
} from "@/lib/memory-treasures";
import { memoryWords } from "@/lib/memory-words";
import { Confetti } from "./confetti";
import { MemoryShelf } from "./memory-shelf";
import "./memory-match.css";

function loadRun() {
  try { return restoreMemoryRun(localStorage.getItem(MEMORY_SAVE)); }
  catch { return dealMemoryRun(); }
}

interface MemoryMatchScreenProps {
  onHome: () => void;
  language: string;
}

export function MemoryMatchScreen({ onHome, language }: MemoryMatchScreenProps) {
  const [run, setRun] = useState(loadRun);
  const { board, toys, prize } = run;
  const { cards, matched, round, faceUp } = board;
  const theme = themeForRound(round);
  const words = memoryWords(language);
  const cleared = isBoardCleared(board);
  const [ready, setReady] = useState(false);
  const [preview, setPreview] = useState(!cleared);
  const [shelf, setShelf] = useState(false);
  const [misses, setMisses] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const [reward, setReward] = useState(cleared);
  const [pet, setPet] = useState(0);
  const [flight, setFlight] = useState<CSSProperties | null>(null);
  const meter = useRef<HTMLDivElement>(null);
  const { playAnimalSound, stopAnimalSound, playBoing, playCelebrate, playNext, playTap, playPop, playWhee, playPearl } = useGameAudio();
  const { speak, prefetch, stop } = useFriendlySpeech();
  const { say, stop: stopGuide } = useGameNarration(language);
  const previewMs = 2300 + cards.length * 170;
  const found = matched.length / 2;
  const selected = faceUp.length === 1 ? cards.find(card => card.id === faceUp[0]) : null;
  const hint = twinHint(board, misses, waiting);
  const title = preview ? words.look : cleared ? words.together :
    selected ? words.find : words.start;

  useEffect(() => {
    try { localStorage.setItem(MEMORY_SAVE, saveMemoryRun(run)); }
    catch { /* The toy box still works for this visit in private browsing. */ }
  }, [run]);

  useEffect(() => {
    let active = true;
    const names = new Set([theme.id, theme.id + "-tall", theme.back, "chest", ...cards.map(c => c.word)]);
    const images = [...names].map(name => {
      const img = new Image();
      img.src = memoryArt(name);
      return img.decode();
    });
    if (language === "en") {
      for (const word of new Set(cards.map(c => c.spokenWord))) prefetch(getMemoryMatchPairPhrase(word));
    }
    Promise.allSettled(images).then(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [cards, theme, language, prefetch]);

  useEffect(() => {
    if (!ready || shelf || !preview) return;
    say(words.look);
    const id = setTimeout(() => {
      setPreview(false);
      say(words.start);
    }, previewMs);
    return () => clearTimeout(id);
  }, [ready, preview, shelf, previewMs, say, words]);

  useEffect(() => {
    if (faceUp.length !== 2) return;
    const id = setTimeout(() => {
      setRun(current => ({ ...current, board: hideMismatchedCards(current.board) }));
    }, 1250);
    return () => clearTimeout(id);
  }, [faceUp]);

  useEffect(() => {
    if (!selected || preview || shelf) return;
    const id = setTimeout(() => setWaiting(true), 4800);
    return () => clearTimeout(id);
  }, [selected, preview, shelf]);

  useEffect(() => {
    if (!cleared || reward) return;
    const id = setTimeout(() => setReward(true), 1750);
    return () => clearTimeout(id);
  }, [cleared, reward]);

  useEffect(() => {
    if (!reward || !ready || prize) return;
    playCelebrate();
    say(words.treasure);
  }, [ready, prize, playCelebrate, say, words, reward]);

  function quiet() {
    stop();
    stopGuide();
    stopAnimalSound();
  }

  // Toys without a recorded or synthesized animal call get a playful squeak.
  function squeak(word: string) {
    switch (word) {
      case "Kangaroo": return playBoing();
      case "Unicorn": return playWhee();
      case "Alpaca": return playPearl(560);
      case "Panda": return playPearl(340);
      case "Quokka": return playPop();
      case "Vulture": return playPearl(720);
      case "Yak": return playPearl(220);
      default: playAnimalSound(word);
    }
  }

  function nameToy(word: string, sound = true) {
    quiet();
    const call = sound ? () => squeak(word) : undefined;
    if (language === "en") speak(getMemoryMatchPairPhrase(word), { onEnd: call });
    else say(words.name(word), call);
  }

  function deal(nextRound: number) {
    quiet();
    playNext();
    setReady(false);
    setReward(false);
    setMisses(0);
    setWaiting(false);
    setFlight(null);
    setPreview(true);
    setRun(dealMemoryRun(nextRound, toys));
  }

  function flip(card: MemoryCard, button: HTMLButtonElement) {
    if (!ready || cleared || shelf) return;
    if (matched.includes(card.id)) {
      nameToy(card.word);
      return;
    }
    const result = flipMemoryCard(board, card.id);
    if (result.outcome === "ignored") return;
    setPreview(false);
    setWaiting(false);
    setRun({ ...run, board: result.board });
    if (result.outcome === "flipped") {
      playTap();
      nameToy(card.word, false);
    } else if (result.outcome === "mismatched") {
      setMisses(n => n + 1);
      playBoing();
      nameToy(card.word, false);
    } else {
      setMisses(0);
      playPop();
      nameToy(card.word);
      const star = meter.current?.children[found];
      if (star) {
        const origin = button.getBoundingClientRect(), goal = star.getBoundingClientRect();
        const left = origin.left + origin.width / 2, top = origin.top + origin.height / 2;
        setFlight({ left, top, "--dx": goal.left + goal.width / 2 - left + "px",
          "--dy": goal.top + goal.height / 2 - top + "px" } as CSSProperties);
      }
    }
  }

  function open() {
    playWhee();
    const opened = openTreasure(run);
    setRun(opened);
    setPet(0);
    if (opened.prize) nameToy(opened.prize);
  }

  return (
    <main lang={language} className="match-screen" data-theme={theme.id}
      style={{ "--scene": `url(${memoryArt(theme.id)})`, "--tall": `url(${memoryArt(theme.id + "-tall")})`, "--patch": `url(${memoryArt(theme.back)})` } as CSSProperties}>
      <div className="match-scenery" aria-hidden="true">
        {Array.from({ length: 11 }, (_, i) => <i key={i} style={{ left: (i * 29 % 100) + "%",
          animationDelay: -i * 2.7 + "s", animationDuration: 8 + i % 5 + "s" }}/>)}
      </div>
      <header className="match-header">
        <button className="match-button match-home" onClick={() => { quiet(); onHome(); }} aria-label={words.home}>
          <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M16 9 5 20l11 11M6 20h29"/></svg>
        </button>
        {!reward && <>
          <h1 className="match-title" aria-live="polite">{ready ? title : words.loading}</h1>
          <button className="match-button match-peek" disabled={!ready || cleared || faceUp.length === 2}
            aria-label={preview ? words.hide : words.peek} aria-pressed={preview}
            onClick={() => { quiet(); playTap(); setPreview(!preview); }}>
            <span aria-hidden="true"><i/><i/></span>
            {preview && ready && !shelf && <b aria-hidden="true" style={{ animationDuration: previewMs + "ms" }}/>}
          </button>
        </>}
      </header>
      {ready && !reward && <>
        <div className="match-progress">
          <span className="match-round" aria-label={words.round + " " + (round + 1)}>{round + 1}</span>
          <div ref={meter} className="match-stars" aria-label={`${found} / ${cards.length / 2} ${words.pairs}`}>
            {Array.from({ length: cards.length / 2 }, (_, i) => <span key={i} data-earned={i < found} aria-hidden="true">★</span>)}
          </div>
          <button className="match-box" aria-label={words.toys} disabled={cleared} onClick={() => {
            quiet(); playPop(); setShelf(true);
          }}/>
        </div>
        <section className="match-board">
          <div className="match-grid" data-cards={cards.length} key={round}>
            {cards.map((card, i) => {
              const won = matched.includes(card.id);
              const up = preview || won || faceUp.includes(card.id);
              return <button key={card.id}
                className={`match-card${up ? " match-card-up" : ""}${won ? " match-card-matched" : ""}${hint === card.id && !up ? " pair-guide" : ""}`}
                onClick={event => flip(card, event.currentTarget)}
                disabled={cleared || faceUp.includes(card.id) || faceUp.length === 2}
                aria-label={up ? words.name(card.word) + (won ? ", " + words.matched : "") : words.hidden + " " + (i + 1)}>
                <span className="match-card-inner" aria-hidden="true">
                  <span className="match-card-back"/>
                  <span className="match-card-face" style={{ "--tint": card.color } as CSSProperties}>
                    <span className="plush-toy" style={{ backgroundImage: `url(${memoryArt(card.word)})` }}/>
                    {won && <span className="match-heart">♥</span>}
                  </span>
                </span>
              </button>;
            })}
          </div>
        </section>
        {flight && <span key={found} className="match-flight" style={flight} aria-hidden="true"
          onAnimationEnd={() => setFlight(null)}>★</span>}
      </>}
      {ready && reward && <section className="match-reward" aria-live="polite">
        <h2 className="match-title">{prize ? words.name(prize) : words.treasure}</h2>
        {prize ? <>
          <button className="match-prize" aria-label={words.name(prize)}
            onClick={() => { quiet(); squeak(prize); setPet(n => n + 1); }}>
            <span className="plush-toy" key={pet} style={{ backgroundImage: `url(${memoryArt(prize)})` }}/>
            {pet > 0 && <span key={"heart" + pet} className="pet-heart" aria-hidden="true">♥</span>}
          </button>
          <div className="match-actions">
            {round > 0 && <button className="match-button" aria-label={words.smaller}
              onClick={() => deal(Math.min(round, MEMORY_MATCH_PAIR_STEPS.length - 1) - 1)}>−</button>}
            <button className="match-button" onClick={() => deal(round)} aria-label={words.repeat}>↻</button>
            <button className="match-button match-next" onClick={() => deal(round + 1)}>{words.next} ➜</button>
          </div>
          <Confetti/>
        </> : <button className="match-chest" aria-label={words.treasure} onClick={open}>
          <span aria-hidden="true">☝</span>
        </button>}
      </section>}
      {shelf && <MemoryShelf language={language} toys={toys} onToy={nameToy}
        onClose={() => { quiet(); playTap(); setShelf(false); }}/>}
    </main>
  );
}
