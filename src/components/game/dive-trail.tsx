"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { distance, glide, trail, type Point } from "@/lib/ocean-adventure";

interface Props {
  level: number;
  found: number;
  name: string;
  onArrive: (index: number) => void;
  onHint: () => void;
}

export function DiveTrail({ level, found, name, onArrive, onHint }: Props) {
  const area = useRef<HTMLDivElement>(null);
  const bounds = useRef({ width: 0, height: 0 });
  const steer = useRef<(p: Point) => void>(() => {});
  const sub = useRef<HTMLDivElement>(null);
  const [tall, setTall] = useState(false);
  const points = useMemo(() => trail(level, tall), [level, tall]);
  const here = useRef(points[found]);
  const goal = useRef(points[found]);
  const frame = useRef(0);
  const next = points[found + 1];
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      bounds.current = { width, height };
      setTall(height > width);
    });
    observer.observe(area.current!);
    return () => observer.disconnect();
  }, []);

  // Store the sub in field coordinates. A rotation snaps it to the last checkpoint.
  useEffect(() => {
    const ship = sub.current!;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const start = points[found];
    goal.current = here.current = start;
    ship.style.left = start.x + "%";
    ship.style.top = start.y + "%";
    ship.style.rotate = "0deg";
    const move = (target: Point) => {
      goal.current = target;
      if (frame.current) return;
      let previous = performance.now();
      const tick = (now: number) => {
        frame.current = 0;
        const dest = goal.current;
        const pos = glide(here.current, dest, now - previous, reduced.matches);
        previous = now;
        const dx = dest.x - pos.x;
        if (Math.abs(dx) > .5) ship.dataset.left = String(dx < 0);
        const tilt = Math.max(-18,Math.min(18,(dest.y - pos.y) * 1.2));
        ship.style.rotate = (ship.dataset.left === "true" ? -tilt : tilt) + "deg";
        ship.style.left = pos.x + "%";
        ship.style.top = pos.y + "%";
        here.current = pos;
        const { width, height } = bounds.current;
        const radius = Math.max(32, Math.min(width, height) * .087);
        if (width && height && distance(pos, next, width, height) <= radius) {
          onArrive(found);
          return;
        }
        if (pos !== dest) frame.current = requestAnimationFrame(tick);
      };
      frame.current = requestAnimationFrame(tick);
    };
    steer.current = move;
    return () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [points, found, next, onArrive]);

  const choose = useCallback((index: number) => {
    if (index === found) steer.current(next);
    else { setPulse(value => value + 1); onHint(); }
  }, [found, next, onHint]);

  function point(e: PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    steer.current({
      x: Math.min(91,Math.max(9,100 * (e.clientX - r.left) / r.width)),
      y: Math.min(90,Math.max(10,100 * (e.clientY - r.top) / r.height)),
    });
  }

  return <div className="dive-field" ref={area}
    onPointerDown={e => {
      if (!e.isPrimary || e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      const node = (e.target as Element).closest<HTMLButtonElement>("button[data-step]");
      if (node) choose(Number(node.dataset.step));
      else point(e);
    }}
    onPointerMove={e => {
      if (e.buttons && e.currentTarget.hasPointerCapture(e.pointerId)) point(e);
    }}>
    <svg className="dive-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {points.slice(1).map((to,i) => <line key={i} x1={points[i].x} y1={points[i].y} x2={to.x} y2={to.y}
        data-passed={i < found} data-lit={i === found} vectorEffect="non-scaling-stroke"/>)}
    </svg>
    {points.slice(1).map((p,i) => {
      const friend = i === points.length - 2;
      if (i < found) return null;
      return <button key={i} className={friend ? "dive-friend" : "dive-pearl"}
        data-step={i} aria-current={i === found ? "step" : undefined}
        aria-label={friend ? name : String(i+1)}
        style={{left:p.x+"%",top:p.y+"%"}}
        onClick={e => { if (e.detail === 0) choose(i); }}>
        <span>{friend ? null : i+1}</span>
        {i === found && <b key={pulse} aria-hidden="true">▼</b>}
      </button>;
    })}
    {found > 0 && <div key={found} className="dive-burst" aria-hidden="true"
      style={{left:points[found].x+"%",top:points[found].y+"%"}}>★</div>}
    <div className="dive-sub" ref={sub} aria-hidden="true">
      <span><i/><i/><i/></span>
    </div>
  </div>;
}
