"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { gameMessages } from "@/lib/game-messages";
import { useGameAudio } from "@/hooks/use-game-audio";
import { useSpeech } from "@/hooks/use-speech";
import { IpadShell } from "@/components/game/ipad-shell";
import { HomeScreen } from "@/components/game/home-screen";
import { LessonScreen, type LetterCase } from "@/components/game/lesson-screen";
import { ListenScreen } from "@/components/game/listen-screen";
import { PlayScreen } from "@/components/game/play-screen";
import { NotepadScreen } from "@/components/game/notepad-screen";
import { SpellingScreen } from "@/components/game/spelling-screen";
import { LetterRescueScreen } from "@/components/game/letter-rescue-screen";
import { StickerBookScreen } from "@/components/game/sticker-book-screen";
import { DanceScreen } from "@/components/game/dance-screen";
import { DrawScreen } from "@/components/game/draw-screen";
import { MemoryMatchScreen } from "@/components/game/memory-match-screen";
import { CountFeedScreen } from "@/components/game/count-feed-screen";
import { ColoringScreen } from "@/components/game/coloring-screen";
import { ShapeSortScreen } from "@/components/game/shape-sort-screen";

const PatternsScreen = dynamic(() => import("@/components/game/patterns-screen").then(m => m.PatternsScreen), {
  loading: () => <div className="thinking-loading" role="status">{gameMessages.loading}</div>,
});
const DashScreen = dynamic(() => import("@/components/game/dash-screen").then(m => m.DashScreen), {
  loading: () => <div className="thinking-loading" role="status">{gameMessages.loading}</div>,
});
const ReefBuilderScreen = dynamic(() => import("@/components/game/reef-builder-screen").then(m => m.ReefBuilderScreen), {
  loading: () => <div className="thinking-loading" role="status">{gameMessages.loading}</div>,
});

type Screen =
  | "home"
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
  | "stickers"
  | "patterns"
  | "builder"
  | "dash";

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
    startBackgroundMusic,
    stopBackgroundMusic,
    toggleBackgroundMusic,
  } = useGameAudio();
  const { warmUp } = useSpeech();

  const goHome = () => {
    stopBackgroundMusic();
    setRoute({ screen: "home", index: 0 });
  };
  const goLesson = (index = 0) => {
    playStart();
    warmUp();
    startBackgroundMusic();
    setRoute({ screen: "lesson", index });
  };
  const goListen = () => {
    playStart();
    warmUp();
    startBackgroundMusic();
    setRoute({ screen: "listen", index: 0 });
  };
  const goPlay = () => {
    playStart();
    warmUp();
    startBackgroundMusic();
    setRoute({ screen: "play", index: 0 });
  };
  const goNotepad = () => {
    playStart();
    warmUp();
    // No background music on notepad — letter speech needs to be clearly heard.
    setRoute({ screen: "notepad", index: 0 });
  };
  const goSpelling = () => {
    playStart();
    warmUp();
    // No background music — letter chant needs to be clearly heard.
    setRoute({ screen: "spelling", index: 0 });
  };
  const goStickers = () => {
    playStart();
    warmUp();
    // No background music — sticker names need to be clearly heard.
    setRoute({ screen: "stickers", index: 0 });
  };
  const goDance = () => {
    playStart();
    warmUp();
    // No background music — the dance song is the music.
    setRoute({ screen: "dance", index: 0 });
  };
  const goRescue = () => {
    playStart();
    warmUp();
    // Keep narration crisp while the child identifies each letter.
    setRoute({ screen: "rescue", index: 0 });
  };
  const goDraw = () => {
    playStart();
    warmUp();
    // No background music — step-by-step drawing narration needs to be clear.
    setRoute({ screen: "draw", index: 0 });
  };
  const goMatch = () => {
    playStart();
    warmUp();
    startBackgroundMusic();
    setRoute({ screen: "match", index: 0 });
  };
  const goCount = () => {
    playStart();
    warmUp();
    // No background music — each counted number needs to be clearly heard.
    setRoute({ screen: "count", index: 0 });
  };
  const goColor = () => {
    playStart();
    warmUp();
    startBackgroundMusic();
    setRoute({ screen: "color", index: 0 });
  };
  const goShapes = () => {
    playStart();
    warmUp();
    startBackgroundMusic();
    setRoute({ screen: "shapes", index: 0 });
  };

  const onMode = (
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
  ) => {
    if (mode === "patterns" || mode === "builder" || mode === "dash") {
      playStart(); warmUp(); stopBackgroundMusic(); setRoute({ screen: mode, index: 0 });
    }
    else if (mode === "lesson") goLesson(0);
    else if (mode === "listen") goListen();
    else if (mode === "play") goPlay();
    else if (mode === "spelling") goSpelling();
    else if (mode === "rescue") goRescue();
    else if (mode === "dance") goDance();
    else if (mode === "draw") goDraw();
    else if (mode === "match") goMatch();
    else if (mode === "count") goCount();
    else if (mode === "color") goColor();
    else if (mode === "shapes") goShapes();
    else goNotepad();
  };

  // New thinking games use native responsive dimensions so phone targets are not
  // shrunk or rotated by the legacy fixed-size iPad shell.
  if (route.screen === "patterns") return <PatternsScreen onHome={goHome} />;
  if (route.screen === "builder") return <ReefBuilderScreen onHome={goHome} />;
  if (route.screen === "dash") return <DashScreen onHome={goHome} />;

  return (
    <IpadShell>
      {route.screen === "home" ? (
        <HomeScreen onStart={() => goLesson(0)} onMode={onMode} onStickers={goStickers} />
      ) : null}
      {route.screen === "lesson" ? (
        <LessonScreen
          index={route.index}
          onIndex={(i) => setRoute((r) => ({ ...r, index: Math.max(0, Math.min(35, i)) }))}
          onHome={goHome}
          letterCase={letterCase}
          isMusicPlaying={isMusicPlaying}
          onToggleMusic={toggleBackgroundMusic}
        />
      ) : null}
      {route.screen === "listen" ? (
        <ListenScreen onHome={goHome} letterCase={letterCase} />
      ) : null}
      {route.screen === "play" ? (
        <PlayScreen onHome={goHome} letterCase={letterCase} />
      ) : null}
      {route.screen === "notepad" ? <NotepadScreen onHome={goHome} /> : null}
      {route.screen === "spelling" ? <SpellingScreen onHome={goHome} /> : null}
      {route.screen === "rescue" ? <LetterRescueScreen onHome={goHome} /> : null}
      {route.screen === "stickers" ? <StickerBookScreen onHome={goHome} /> : null}
      {route.screen === "dance" ? <DanceScreen onHome={goHome} /> : null}
      {route.screen === "draw" ? <DrawScreen onHome={goHome} /> : null}
      {route.screen === "match" ? <MemoryMatchScreen onHome={goHome} /> : null}
      {route.screen === "count" ? <CountFeedScreen onHome={goHome} /> : null}
      {route.screen === "color" ? <ColoringScreen onHome={goHome} /> : null}
      {route.screen === "shapes" ? <ShapeSortScreen onHome={goHome} /> : null}
    </IpadShell>
  );
}
