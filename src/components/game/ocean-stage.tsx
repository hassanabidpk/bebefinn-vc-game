"use client";

import { useEffect, useState } from "react";

interface BubbleSpec {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
}

/** Background bubbles rising up the screen. Random values are seeded after
 *  mount so SSR / client markup stay identical (no hydration mismatch). */
export function BubbleBackground() {
  const [bubbles, setBubbles] = useState<BubbleSpec[]>([]);

  useEffect(() => {
    setBubbles(
      Array.from({ length: 15 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 8 + Math.random() * 24,
        duration: 6 + Math.random() * 10,
        delay: -Math.random() * 12,
        opacity: 0.15 + Math.random() * 0.25,
      }))
    );
  }, []);

  return (
    <div
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden", zIndex: 1 }}
    >
      {bubbles.map((b) => (
        <div
          key={b.id}
          className="bubble"
          style={{
            left: `${b.left}%`,
            width: b.size,
            height: b.size,
            opacity: b.opacity,
            animationDuration: `${b.duration}s`,
            animationDelay: `${b.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
