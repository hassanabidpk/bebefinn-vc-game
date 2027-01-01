"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import type { Game } from "@/lib/game-library";
import { gameMessages } from "@/lib/game-messages";
import { useGameAudio } from "@/hooks/use-game-audio";
import { useSpeech } from "@/hooks/use-speech";
import "./activities.css";
import "./learning.css";
import "./discovery.css";
import "./creative.css";
import { HomeScreen } from "@/components/game/home-screen";
import { LessonScreen, type LetterCase } from "@/components/game/lesson-screen";
import { ListenScreen } from "@/components/game/listen-screen";
import { PlayScreen } from "@/components/game/play-screen";
import { NotepadScreen } from "@/components/game/notepad-screen";
import { SpellingScreen } from "@/components/game/spelling-screen";
import { ColoringScreen } from "@/components/game/coloring-screen";
import { StickerBookScreen } from "@/components/game/sticker-book-screen";
import { ShapeSortScreen } from "@/components/game/shape-sort-screen";

const MemoryMatchScreen = dynamic(() => import("@/components/game/memory-match-screen").then(m => m.MemoryMatchScreen), {
  loading: () => <div className="thinking-loading" role="status">{gameMessages.loading}</div>,
});

const CountFeedScreen = dynamic(() => import("@/components/game/count-feed-screen").then(m => m.CountFeedScreen), {
  loading: () => <div className="thinking-loading" role="status">{gameMessages.loading}</div>,
});

const LetterRescueScreen = dynamic(() => import("@/components/game/letter-rescue-screen").then(m => m.LetterRescueScreen), {
  loading: () => <div className="thinking-loading" role="status">{gameMessages.loading}</div>,
});

const DrawScreen = dynamic(() => import("@/components/game/draw-screen").then(m => m.DrawScreen), {
  loading: () => <div className="thinking-loading" role="status">{gameMessages.loading}</div>,
});

const DanceScreen = dynamic(() => import("@/components/game/dance-screen").then(m => m.DanceScreen), {
  loading: () => <div className="thinking-loading" role="status">{gameMessages.loading}</div>,
});
const PatternsScreen = dynamic(() => import("@/components/game/patterns-screen").then(m => m.PatternsScreen), {
  loading: () => <div className="thinking-loading" role="status">{gameMessages.loading}</div>,
});
const DashScreen = dynamic(() => import("@/components/game/dash-screen").then(m => m.DashScreen), {
  loading: () => <div className="thinking-loading" role="status">{gameMessages.loading}</div>,
});
const ReefBuilderScreen = dynamic(() => import("@/components/game/reef-builder-screen").then(m => m.ReefBuilderScreen), {
  loading: () => <div className="thinking-loading" role="status">{gameMessages.loading}</div>,
});

const PuzzleTime = dynamic(() => import("@/components/game/puzzle-time").then(m => m.PuzzleTime), {
  loading: () => <div className="thinking-loading" role="status">{gameMessages.loading}</div>,
});

const OceanAdventure = dynamic(() => import("@/components/game/ocean-adventure").then(m => m.OceanAdventure), {
  loading: () => <div className="thinking-loading" role="status">{gameMessages.loading}</div>,
});

const PearlEchoScreen = dynamic(() => import("@/components/game/pearl-echo-screen").then(m => m.PearlEchoScreen), {
  loading: () => <div className="thinking-loading" role="status">{gameMessages.loading}</div>,
});

type Screen = "home" | Exclude<Game, "numbers">;

interface Route {
  screen: Screen;
  index: number;
}

export default function Home() {
  const [route, setRoute] = useState<Route>({ screen: "home", index: 0 });
  // Letter case ships fixed to upper case for kids; design's tweaks panel is
  // dev-only and not surfaced in production.
  const [letterCase] = useState<LetterCase>("upper");

  const {
    isMusicPlaying,
    playStart,
    playPearl,
    playTap,
    startBackgroundMusic,
    stopBackgroundMusic,
  } = useGameAudio();
  const { warmUp } = useSpeech();

  const [page, setPage] = useState(0);
  const [language, setLanguage] = useState("en");
  const [music, setMusic] = useState(true);
  useEffect(() => setLanguage(navigator.language.startsWith("ko") ? "ko" : "en"), []);

  const goHome = () => {
    stopBackgroundMusic();
    setRoute({ screen: "home", index: 0 });
  };

  const onMode = (mode: Game) => {
    warmUp();
    playStart();
    const screen = mode === "numbers" ? "lesson" : mode;
    // Other modes use narration, isolated notes or their own song.
    const withMusic = ["lesson", "listen", "play", "match", "color", "shapes"].includes(screen);
    if (music && withMusic) {
      if (!isMusicPlaying) startBackgroundMusic();
    } else stopBackgroundMusic();
    setRoute({ screen, index: mode === "numbers" ? 26 : 0 });
  };

  const toggleMusic = () => {
    setMusic(!music);
    if (music) stopBackgroundMusic();
    else startBackgroundMusic();
    playTap();
  };

  const handleMovie = (open: boolean) => {
    if (open) stopBackgroundMusic();
    else if (music) startBackgroundMusic();
  };

  if (route.screen === "home") return (
    <HomeScreen
      language={language}
      page={page}
      onPage={next => { playTap(); setPage(next); }}
      onMode={onMode}
      music={music}
      onMusic={toggleMusic}
    />
  );
  if (route.screen === "puzzle") return <PuzzleTime language={language} onHome={goHome} />;
  if (route.screen === "dive") return <OceanAdventure language={language} onHome={goHome} />;
  if (route.screen === "color") return <ColoringScreen language={language} onHome={goHome} />;
  if (route.screen === "dance") return <DanceScreen onHome={goHome} />;
  if (route.screen === "echo") return <PearlEchoScreen language={language} onHome={goHome} playPearl={playPearl} />;
  if (route.screen === "match") return <MemoryMatchScreen language={language} onHome={goHome} />;
  if (route.screen === "count") return <CountFeedScreen language={language} onHome={goHome} />;
  if (route.screen === "patterns") return <PatternsScreen onHome={goHome} />;
  if (route.screen === "builder") return <ReefBuilderScreen language={language} onHome={goHome} />;
  if (route.screen === "dash") return <DashScreen language={language} onHome={goHome} />;

  if (route.screen === "lesson") return (
    <LessonScreen
      language={language}
      index={route.index}
      onIndex={(i) => setRoute((r) => ({ ...r, index: Math.max(0, Math.min(35, i)) }))}
      onHome={goHome}
      letterCase={letterCase}
      isMusicPlaying={isMusicPlaying}
      onToggleMusic={toggleMusic}
      onMovie={handleMovie}
    />
  );

  return (
    <main className="activities">
      {route.screen === "listen" ? (
        <ListenScreen onMovie={handleMovie} language={language} onHome={goHome} letterCase={letterCase} />
      ) : null}
      {route.screen === "play" ? (
        <PlayScreen language={language} onHome={goHome} letterCase={letterCase} />
      ) : null}
      {route.screen === "notepad" ? <NotepadScreen language={language} onHome={goHome} /> : null}
      {route.screen === "spelling" ? <SpellingScreen onHome={goHome} /> : null}
      {route.screen === "rescue" ? <LetterRescueScreen onHome={goHome} /> : null}
      {route.screen === "stickers" ? <StickerBookScreen language={language} onMode={onMode} onHome={goHome} /> : null}
      {route.screen === "draw" ? <DrawScreen language={language} onHome={goHome} /> : null}
      {route.screen === "shapes" ? <ShapeSortScreen onHome={goHome} /> : null}
    </main>
  );
}
