"use client";

import { useEffect, useState } from "react";
import { useGameAudio } from "@/hooks/use-game-audio";

const FRIENDS = ["🦖", "🚒", "🐙", "🦕", "🚀", "🐳", "🚜", "🦈"];

/** Every few wins a goofy friend zooms across the screen with a slide whistle. */
export function SillyBurst() {
  const { playWhee } = useGameAudio();
  const [friend, setFriend] = useState<string | null>(null);
  useEffect(() => {
    // Picked after mount so server and client markup match.
    setFriend(FRIENDS[Math.floor(Math.random() * FRIENDS.length)]);
    playWhee();
  }, [playWhee]);
  if (!friend) return null;
  return (
    <div className="silly-burst" aria-hidden="true">
      <span className="silly-burst-friend">{friend}</span>
      <span className="silly-burst-trail">✨</span>
    </div>
  );
}

/** Show the burst on every third win. */
export function isSurpriseWin(wins: number) {
  return wins > 0 && wins % 3 === 0;
}
