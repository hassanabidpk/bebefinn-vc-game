export const pearlFrequencies = [392, 493.88, 587.33] as const;

// Add one note every two rounds. Adjacent notes always change shells so
// children can see each beat even with the device muted.
export function pearlPattern(round: number, random = Math.random) {
  const pattern: number[] = [];
  const length = Math.min(5, 1 + Math.floor(round / 2));
  for (let i = 0; i < length; i++) {
    const choices = pearlFrequencies.map((_, index) => index).filter(n => n !== pattern[i - 1]);
    pattern.push(choices[Math.floor(random() * choices.length)]);
  }
  return pattern;
}
