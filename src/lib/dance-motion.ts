import type { DanceCue, DanceMove } from "./dance-cues";

export type DemonstratedMove = DanceMove | "idle" | "groove";

// Approximate pulse and beat offsets measured from the bundled tracks.
// Keep this separate from the generated song manifest and lyric timing.
const rhythm: Record<string, { bpm: number; offset: number }> = {
  "abc-dance": { bpm: 120, offset: 0.025 },
  "animal-dance": { bpm: 120, offset: 0.29 },
  "counting-dance": { bpm: 124, offset: 0.03 },
  "color-dance": { bpm: 115.08, offset: 0 },
};

export function phraseStart(cues: readonly DanceCue[], index: number) {
  while (index > 0 && cues[index - 1].move === cues[index].move) index--;
  return cues[index]?.start ?? 0;
}

/** One cycle is two beats. Anchor the first movement to the closest beat
 * so late renders, repeat taps and adjacent lines never reset the step. */
export function danceCycles(songId: string, seconds: number, start: number) {
  const { bpm, offset } = rhythm[songId] ?? rhythm["abc-dance"];
  const beatsPerSecond = bpm / 60;
  const firstBeat = Math.round((start - offset) * beatsPerSecond);
  return ((seconds - offset) * beatsPerSecond - firstBeat) / 2;
}

export function smoothStep(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

export function pulse(phase: number, from: number, to: number) {
  if (phase <= from || phase >= to) return 0;
  return Math.sin(Math.PI * (phase - from) / (to - from)) ** 2;
}

/** The knees load, extend, then absorb the landing. Lead the peak slightly
 * so the filtered body reaches its highest point on the beat. */
export function jumpPose(phase: number) {
  const crouch = pulse(phase, 0, 0.27);
  const launch = pulse(phase, 0.15, 0.385);
  const t = Math.max(0, Math.min(1, (phase - 0.22) / 0.47));
  const flight = 4 * t * (1 - t);
  const landing = pulse(phase, 0.675, 0.95);
  const armsUp = smoothStep((phase - 0.085) / 0.32) * (1 - smoothStep((phase - 0.59) / 0.37));
  return { crouch, flight, launch, landing, armsUp };
}
