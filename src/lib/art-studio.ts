import { treasures, worldDiscoveries, earnedDecorations } from "./world-rewards";
import { DASH_RIDERS } from "./dash-data";
import { NUMBER_FRIENDS } from "./lesson-adventure";
import { MEMORY_MATCH_ANIMALS } from "./memory-match-data";
import { MEMORY_SAVE, restoreMemoryRun } from "./memory-treasures";
import { loadProgress } from "./progress-store";

export const STUDIO_KEY = "ocean-buddy-studio-v1";
export const GALLERY_KEY = "ocean-buddy-sketches-v1";
export interface Cutout { art: string; x: number; y: number }
export const seaToys = NUMBER_FRIENDS.map(id => "/learn/sea/" + id + ".webp");
const allowed = new Set([
  ...seaToys, ...treasures.map(t => t.art), ...DASH_RIDERS.map(id => "/dash/baby-" + id + ".webp"),
  ...MEMORY_MATCH_ANIMALS.map(a => "/match/" + a.word.toLowerCase() + ".webp"),
]);

export function studioToys() {
  const { awards } = loadProgress();
  const drivers = DASH_RIDERS.filter(id => awards.includes("dash-" + id));
  let collected: string[] = [];
  try {
    const raw = localStorage.getItem(MEMORY_SAVE);
    if (raw) collected = restoreMemoryRun(raw).toys;
  } catch { /* Start with the sea friends. */ }
  const rewards = earnedDecorations(worldDiscoveries()).map(t => t.art).reverse();
  return [...rewards, ...drivers.map(id => "/dash/baby-" + id + ".webp"),
    ...collected.map(word => "/match/" + word.toLowerCase() + ".webp"), ...seaToys];
}

export function placeToy(art: string, x: number, y: number): Cutout {
  return { art, x: Math.max(10, Math.min(90,x)), y: Math.max(16,Math.min(84,y)) };
}

export function parseStudio(raw: string | null): Cutout[] {
  try {
    const items = JSON.parse(raw ?? "[]");
    if (!Array.isArray(items)) return [];
    return items.filter(item => allowed.has(item?.art) && Number.isFinite(item.x) && Number.isFinite(item.y))
      .slice(0,12).map(item => placeToy(item.art,item.x,item.y));
  } catch { return []; }
}

export function readSketches(raw: string | null): string[] {
  try {
    const images = JSON.parse(raw ?? "[]");
    return Array.isArray(images) ? images.filter(src => typeof src === "string" &&
      src.length < 250000 && /^data:image\/(png|webp);base64,[a-zA-Z0-9+/]+=*$/.test(src)).slice(0,12) : [];
  } catch { return []; }
}

export function keepSketch(canvas: HTMLCanvasElement, gallery: string[]) {
  const preview = document.createElement("canvas");
  const factor = 420 / Math.max(1,canvas.width,canvas.height);
  preview.width = Math.round(canvas.width * factor);
  preview.height = Math.round(canvas.height * factor);
  const ctx = preview.getContext("2d");
  if (!ctx) return gallery;
  ctx.drawImage(canvas, 0, 0, preview.width, preview.height);
  if (!ctx.getImageData(0,0,preview.width,preview.height).data.some((v,i) => i % 4 === 3 && v > 0)) return gallery;
  const src = preview.toDataURL("image/webp",.88);
  const next = [src,...gallery.filter(s => s !== src)].slice(0,12);
  try { localStorage.setItem(GALLERY_KEY,JSON.stringify(next)); } catch { /* In-memory gallery. */ }
  return next;
}
