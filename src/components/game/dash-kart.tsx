import type { CSSProperties } from "react";
import type { DashCategory, DashRider, Rider } from "@/lib/dash-data";
import { DashBadge } from "./dash-badge";

// Each hub rotates over its own tire. Centers and radii use a 360 × 270 artboard.
const hubs: Record<Rider, [number, number, number][]> = {
  red: [[101,210,26], [256,211,26]],
  blue: [[85,207,30], [275,207,30]],
  yellow: [[93,211,27], [268,212,27]],
  green: [[86,206,31], [278,206,31]],
  purple: [[94,207,29], [265,210,29]],
  orange: [[99,209,26], [264,209,26]],
};

export function DashKart({ entry, category }: { entry: DashRider; category?: DashCategory }) {
  return <span className="kart-art" aria-hidden="true"
    style={{ "--kart": `url("/dash/kart-${entry.rider}.webp")` } as CSSProperties}>
    <span className="kart-jet"/>
    <span className="kart-dust"><i/><i/><i/></span>
    <span className="kart-body">
      {hubs[entry.rider].map(([x,y,r]) => (
        <span className="kart-wheel" key={x} style={{
          width: `${200*r/360}%`, left: `${100*(x-r)/360}%`, top: `${100*(y-r)/270}%`,
          backgroundSize: `${18000/r}% auto`,
          backgroundPosition: `${100*(x-r)/(360-2*r)}% ${100*(y-r)/(270-2*r)}%`,
        }}/>
      ))}
    </span>
    {category && <DashBadge category={category} value={entry.value} />}
  </span>;
}
