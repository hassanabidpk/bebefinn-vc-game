"use client";

import { useEffect, useState } from "react";
import { countStickers, loadProgress } from "@/lib/progress-store";
import { gameMessages as m } from "@/lib/game-messages";
import { Mascot } from "./mascot";
import { BubbleBackground, FloorWaves, Drifters } from "./ocean-stage";

interface HomeScreenProps {
  onStart: () => void;
  onStickers: () => void;
  onMode: (
    mode:
      | "lesson"
      | "listen"
      | "play"
      | "notepad"
      | "spelling"
      | "rescue"
      | "dance"
      | "draw"
      | "match"
      | "count"
      | "color"
      | "shapes"
      | "patterns"
      | "builder"
      | "dash"
  ) => void;
}

export function HomeScreen({ onStart, onMode, onStickers }: HomeScreenProps) {
  // Count loads after mount so the server render stays deterministic.
  const [stickerCount, setStickerCount] = useState(0);
  const [page, setPage] = useState(0);
  useEffect(() => {
    setStickerCount(countStickers(loadProgress()));
  }, []);

  return (
    <div className="home home-with-library">
      <BubbleBackground />
      <FloorWaves />
      <Drifters />

      <button className="home-stickers-btn" onClick={onStickers} aria-label="Open my sticker book">
        ⭐
        {stickerCount > 0 ? <span className="home-stickers-count">{stickerCount}</span> : null}
      </button>

      <div className="home-title-block">
        <p className="home-eyebrow">ABC Ocean</p>
        <h1 className="home-title">Ocean Buddy</h1>
        <p className="home-subtitle">Alphabet Adventure!</p>
      </div>

      <div className="home-mascot">
        <div className="home-mascot-shadow" />
        <Mascot size={140} animation="idle" />
      </div>

      <div className="home-cta-block">
        <button className="start-btn" onClick={onStart} aria-label="Start alphabet adventure">
          <span className="play-pip">▶</span>
          Start
        </button>
        <div className={`home-chips home-library ${page === 1 ? "home-library-more" : ""}`} role="group" aria-label={`Games page ${page + 1} of 2`}>
          {/* Page 1: big picture buttons for the action favourites; no reading needed. */}
          {page === 0 ? <>
            <button className="home-chip home-tile home-chip-dash" onClick={() => onMode("dash")}><span className="home-tile-emoji" aria-hidden="true">🦖🚒</span><span>Dash</span></button>
            <button className="home-chip home-tile home-chip-rescue" onClick={() => onMode("rescue")}><span className="home-tile-emoji" aria-hidden="true">🫧</span><span>Rescue</span></button>
            <button className="home-chip home-tile home-chip-match" onClick={() => onMode("match")}><span className="home-tile-emoji" aria-hidden="true">🃏</span><span>Match</span></button>
            <button className="home-chip home-tile home-chip-count" onClick={() => onMode("count")}><span className="home-tile-emoji" aria-hidden="true">🐙</span><span>Feed</span></button>
            <button className="home-chip home-tile home-chip-dance" onClick={() => onMode("dance")}><span className="home-tile-emoji" aria-hidden="true">🕺</span><span>Dance</span></button>
            <button className="home-chip home-tile home-chip-color" onClick={() => onMode("color")}><span className="home-tile-emoji" aria-hidden="true">🖍️</span><span>Color</span></button>
          </> : <>
            <button className="home-chip home-chip-shapes" onClick={() => onMode("shapes")}>🔷 Shapes</button>
            <button className="home-chip home-chip-draw" onClick={() => onMode("draw")}>🎨 Draw</button>
            <button className="home-chip home-chip-patterns" onClick={() => onMode("patterns")}>{m.patternsChip}</button>
            <button className="home-chip home-chip-builder" onClick={() => onMode("builder")}>{m.builderChip}</button>
            <button className="home-chip" onClick={() => onMode("play")}>🐾 Play</button>
            <button className="home-chip" onClick={() => onMode("spelling")}>🔤 Spell</button>
            <button className="home-chip" onClick={() => onMode("lesson")}>A-Z</button>
            <button className="home-chip" onClick={() => onMode("listen")}>👂 Listen</button>
            <button className="home-chip" onClick={() => onMode("notepad")}>📝 Notepad</button>
          </>}
          <button className="home-chip home-library-page" onClick={() => setPage(value => 1 - value)} aria-label={page === 0 ? m.more : m.previous}>
            <span aria-hidden="true">{page === 0 ? "➜" : "←"}</span><span>{page === 0 ? m.more : m.previous}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
