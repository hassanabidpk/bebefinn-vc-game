"use client";

import { useEffect, useRef, useState } from "react";
import { countStickers, loadProgress } from "@/lib/progress-store";
import { allGames, gamePages, getLibraryMessages, type Game } from "@/lib/game-library";
import { earnedDecorations, worldDiscoveries } from "@/lib/world-rewards";
import { ReefStudio } from "./reef-studio";
import { BubbleBackground } from "./ocean-stage";
import "./home-screen.css";

interface HomeScreenProps {
  page: number;
  language: string;
  music: boolean;
  onPage: (page: number) => void;
  onMode: (mode: Game) => void;
  onMusic: () => void;
}

export function HomeScreen({ page, language, music, onMode, onPage, onMusic }: HomeScreenProps) {
  const [studio, setStudio] = useState(false);
  const [played, setPlayed] = useState<Game[]>([]);
  const rewards = earnedDecorations(played);
  const newest = rewards.at(-1);
  const [stickers, setStickers] = useState(0);
  const swipe = useRef<number | null>(null);
  const m = getLibraryMessages(language);
  useEffect(() => {
    setPlayed(worldDiscoveries());
    setStickers(countStickers(loadProgress()));
  }, []);

  // Warm the other menu pages without competing with the visible covers.
  useEffect(() => {
    const portrait = window.matchMedia("(orientation: portrait)").matches;
    const pages = ["/assets/images/games-2.webp", "/assets/images/games-3.webp",
      portrait ? "/match/ocean-tall.webp" : "/match/ocean.webp",
      portrait ? "/learn/lagoon-tall.webp" : "/learn/lagoon-wide.webp"];
    for (const src of pages) {
      const image = new Image();
      image.fetchPriority = "low";
      image.src = src;
    }
  }, []);

  const turn = (delta: number) => onPage((page + delta + gamePages.length) % gamePages.length);
  const surprise = () => {
    const games = allGames.filter(game => game !== "stickers");
    onMode(games[Math.floor(Math.random() * games.length)]);
  };

  return (
    <main className="lagoon" lang={language} data-island={page}
      onTouchStart={event => { if (studio) return; swipe.current = event.touches[0].clientX; }}
      onTouchEnd={event => {
        if (studio || swipe.current === null) return;
        const dx = event.changedTouches[0].clientX - swipe.current;
        swipe.current = null;
        if (Math.abs(dx) > 55) turn(dx < 0 ? 1 : -1);
      }}
    >
      <BubbleBackground />
      {studio && <ReefStudio language={language} onClose={() => setStudio(false)}/>}
      <div className="lagoon-life" aria-hidden="true">
        <i style={{ backgroundImage: `url(${newest?.art ?? "/learn/sea/turtle.webp"})` }}/>
        <i/>
      </div>
      <div className="lagoon-tools">
        <button className="sea-button sticker-link" onClick={() => onMode("stickers")} aria-label={m.games.stickers}>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#ffcf24" stroke="#f88d0b" strokeWidth="3" d="M20 6Q24-2 28 6L33 15 43 17Q50 19 44 26L37 33 38 42Q38 48 31 44L24 40 16 44Q9 48 10 40L11 32 4 25Q-1 19 6 17L16 15Z"/>
            <path stroke="white" strokeWidth="3" strokeLinecap="round" d="M24 8l-4 8"/>
          </svg>
          <span>{m.stickers}</span>
          {stickers > 0 && <b>{stickers}</b>}
        </button>
        <button className="sea-button shuffle" onClick={surprise} aria-label={m.surprise}>
          <svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">
            <rect x="4" y="4" width="32" height="32" rx="8"/>
            {[12,28].map(x => [12,28].map(y => <circle key={x + "-" + y} cx={x} cy={y} r="3.3" fill="white"/>))}
            <circle cx="20" cy="20" r="3.3" fill="white"/>
          </svg>
        </button>
        <button className="sea-button" onClick={onMusic} aria-label={m.music} aria-pressed={music}>
          <svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">
            <path d="M11 10Q11 7 14 6L32 2Q36 1 36 5V27C36 34 22 37 22 29Q22 23 31 23V12L16 15V31C16 39 2 41 2 33Q2 27 11 27Z"/>
            {!music && <path d="M4 4L36 36" stroke="#f74364" strokeWidth="5" strokeLinecap="round"/>}
          </svg>
        </button>
      </div>

      <h1 className="buddy-logo" lang="en">
        <button className="logo-otter" data-cheer={played.length > 0}
          aria-label={language === "ko" ? "나의 바다" : "Open my world"} onClick={() => setStudio(true)}>
          {newest && <i style={{ backgroundImage: `url(${newest.art})` }}/>}
        </button>
        <span>Ocean</span> <span>Buddy</span>
        <svg aria-hidden="true" viewBox="0 0 64 80" fill="#ffef54" stroke="#fff" strokeWidth="3" strokeLinejoin="round">
          <path d="M22 3Q24 26 41 27Q25 29 22 52Q19 30 3 27Q19 25 22 3Z"/>
          <path d="M49 35Q50 50 62 52Q50 54 49 69Q47 54 36 52Q47 50 49 35Z"/>
        </svg>
      </h1>

      <div className="game-covers" role="group" aria-label={m.page + " " + (page + 1)}>
        {gamePages[page].map((game, i) => (
          <button key={game} className="game-cover" data-game={game} onClick={() => onMode(game)}>
            <span className="cover-art" aria-hidden="true">
              <span style={{
                backgroundImage: "url(/assets/images/games-" + (page + 1) + ".webp)",
                backgroundPosition: (i % 2 ? "100%" : "0%") + " " + Math.floor(i / 2) * 50 + "%",
              }} />
              {["match", "dash", "patterns"].includes(game) && <i className="cover-toys"><b/><b/></i>}
            </span>
            {played.includes(game) && <span className="cover-medal" aria-label={language === "ko" ? "별 획득" : "Star earned"}>★</span>}
            <span className="cover-name">{m.games[game]}</span>
          </button>
        ))}
      </div>

      <nav className="lagoon-pages" aria-label={m.page}>
        <button className="sea-button" onClick={() => turn(-1)} aria-label={m.previous}>
          <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M25 7L12 20 25 33"/></svg>
        </button>
        <button className="dive-link" data-game="dive" onClick={() => onMode("dive")} aria-label={m.games.dive}>
          <span aria-hidden="true"/>
          <b>{m.games.dive}</b>
        </button>
        <button className="jigsaw-link" data-game="puzzle" onClick={() => onMode("puzzle")} aria-label={m.games.puzzle}>
          <span aria-hidden="true">🧩</span>
          <b>{m.games.puzzle}</b>
        </button>
        <div aria-live="polite">
          <span className="sr-only">{m.page} {page + 1} / {gamePages.length}</span>
          {gamePages.map((_, i) => <i key={i} className={page === i ? "active" : ""} />)}
        </div>
        <button className="sea-button" onClick={() => turn(1)} aria-label={m.next}>
          <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M15 7L28 20 15 33"/></svg>
        </button>
      </nav>
    </main>
  );
}
