import { DASH_COLORS, type DashCategory } from "@/lib/dash-data";

/** A second cue for children who can't distinguish the paint colors. */
export function DashBadge({ category, value }: { category: DashCategory; value: string }) {
  const color = category === "color" && DASH_COLORS.find(c => c.id === value);
  return <span className="rally-badge" aria-hidden="true" data-value={value}
    style={color ? { backgroundColor: color.hex } : undefined}>
    {color ? color.symbol : value}
  </span>;
}
