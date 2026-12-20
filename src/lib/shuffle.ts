/** FNV-1a hash: the same text always gives the same 32-bit number */
export function hash(text: string): number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h;
}

/** Swaps from the end; `random(n)` picks a whole number below n */
function shuffleWith<T>(list: T[], random: (n: number) => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const shuffleRandom = <T>(list: T[]) => shuffleWith(list, (n) => Math.floor(Math.random() * n));

/**
 * The same order every time for the same seed, so a question looks the same when it is reopened.
 * Unfinished exams store positions in this order: changing the algorithm needs a new draft key in services/exam.ts.
 */
export function shuffleSeeded<T>(list: T[], seed: string): T[] {
  let h = hash(seed);
  return shuffleWith(list, (n) => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    return (h >>> 0) % n;
  });
}
