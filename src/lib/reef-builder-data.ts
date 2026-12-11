import type { SeaSymbolId } from "./patterns-data";
export type ReefTargetId = "above" | "below" | "inside" | "beside" | "water";
export const REEF_TARGETS: Record<ReefTargetId, { x: number; y: number }> = {
  above: { x: 38, y: 16 }, below: { x: 38, y: 82 }, inside: { x: 38, y: 49 },
  beside: { x: 84, y: 65 }, water: { x: 78, y: 22 },
};
export interface ReefStep {
  symbol: SeaSymbolId; target: ReefTargetId; options: ReefTargetId[]; prompt: string;
}
const PLACES: Record<ReefTargetId, string> = {
  above: "above the rock", below: "below the rock", inside: "inside the cave",
  beside: "beside the seaweed", water: "up in the open water",
};
function step(symbol: SeaSymbolId, target: ReefTargetId, others: ReefTargetId[]): ReefStep {
  return { symbol, target, options: [target, ...others], prompt: `Put the ${symbol} ${PLACES[target]}.` };
}
/** Each reef asks for different friends in different places, in a fixed order so saves resume. */
export const REEF_SCENES = [
  { id: "sunny", name: "Sunny Reef", color: "#d9f6ff", icon: "☀️", steps: [
    step("fish", "above", ["below"]), step("starfish", "below", ["beside"]),
    step("crab", "inside", ["beside", "water"]), step("shell", "beside", ["water"]),
  ] },
  { id: "cove", name: "Shell Cove", color: "#fce9f2", icon: "🐚", steps: [
    step("shell", "inside", ["above"]), step("crab", "beside", ["below"]),
    step("turtle", "above", ["water"]), step("starfish", "below", ["water"]),
  ] },
  { id: "kelp", name: "Kelp Garden", color: "#d9fae7", icon: "🌿", steps: [
    step("turtle", "water", ["above"]), step("fish", "inside", ["below"]),
    step("starfish", "beside", ["above"]), step("crab", "below", ["above"]),
  ] },
] as const satisfies readonly { id: string; name: string; color: string; icon: string; steps: readonly ReefStep[] }[];
export function reefSteps(scene: number): readonly ReefStep[] { return REEF_SCENES[scene].steps; }
export interface ReefProgress { version: 1; scene: number; placed: number; earned: string[] }
export function emptyReef(): ReefProgress { return { version: 1, scene: 0, placed: 0, earned: [] }; }
export function placeReef(p: ReefProgress, target: ReefTargetId): ReefProgress {
  const steps = reefSteps(p.scene);
  if (p.placed >= steps.length || steps[p.placed].target !== target) return p;
  const placed = p.placed + 1;
  const id = REEF_SCENES[p.scene].id;
  return { ...p, placed, earned: placed === 4 ? [...new Set([...p.earned, id])] : p.earned };
}
export function visitReef(p: ReefProgress, scene: number): ReefProgress {
  if (!REEF_SCENES[scene] || (scene > 0 && !p.earned.includes(REEF_SCENES[scene - 1].id))) return p;
  return { ...p, scene, placed: 0 };
}
export function parseReef(raw: string | null): ReefProgress {
  try {
    const p = JSON.parse(raw ?? "null") as ReefProgress | null;
    if (!p || p.version !== 1 || !Number.isInteger(p.scene) || !REEF_SCENES[p.scene] ||
      !Number.isInteger(p.placed) || p.placed < 0 || p.placed > 4 || !Array.isArray(p.earned) ||
      !p.earned.every(id => REEF_SCENES.some(s => s.id === id))) return emptyReef();
    const earned = REEF_SCENES.filter(s => p.earned.includes(s.id)).map(s => s.id);
    if (earned.some((id, index) => id !== REEF_SCENES[index].id)) return emptyReef();
    // A later scene can only be visited after all previous scenes were earned.
    if (REEF_SCENES.slice(0, p.scene).some(s => !earned.includes(s.id))) return emptyReef();
    if (p.placed === 4 && !earned.includes(REEF_SCENES[p.scene].id)) return emptyReef();
    return { version: 1, scene: p.scene, placed: p.placed, earned };
  } catch { return emptyReef(); }
}
/** Client-space hit testing; stable option order resolves exact-distance ties. */
export function reefDropTarget(point: { x: number; y: number }, targets: readonly {
  id: ReefTargetId; left: number; top: number; width: number; height: number;
}[]): ReefTargetId | null {
  let result: ReefTargetId | null = null; let distance = Infinity;
  for (const t of targets) {
    const dx = point.x - t.left - t.width / 2; const dy = point.y - t.top - t.height / 2;
    if (Math.abs(dx) > t.width * .6 || Math.abs(dy) > t.height * .6) continue;
    const d = Math.hypot(dx, dy);
    if (d < distance) { result = t.id; distance = d; }
  }
  return result;
}
