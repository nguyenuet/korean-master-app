/**
 * Spaced review of words: each word climbs a ladder of growing gaps and falls back to the start when forgotten.
 * Used by the browser and by the /api/progress function, so keep it free of DOM and Workers APIs.
 */

/**
 * [step on the ladder, next day to review 'YYYY-MM-DD', time of the last change, day of the first answer].
 * The first answer day is kept only until the next answer: it is there to count the new words of a day on every device.
 */
export type Review = [step: number, due: string, at: number, first?: string];
/** Word key (see services/collections.ts) -> review */
export type Reviews = Record<string, Review>;

/** Days until the next review after remembering a word at each step */
export const GAPS = [1, 3, 7, 14, 30, 60, 120];
const MAX_WORDS = 6000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function cleanReviews(input: unknown): Reviews {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
  const out: Reviews = {};
  for (const [key, r] of Object.entries(input).slice(0, MAX_WORDS)) {
    if (!/^v:(s\d-u\d{1,2}|t\d-[a-z]{1,20}-\d{1,2}):.{1,60}$/u.test(key) || !Array.isArray(r)) continue;
    const [step, due, at, first] = r;
    if (!Number.isInteger(step) || step < 0 || step > GAPS.length) continue;
    if (typeof due !== 'string' || !DAY.test(due) || !Number.isSafeInteger(at) || at < 0) continue;
    if (first !== undefined && (typeof first !== 'string' || !DAY.test(first))) continue;
    out[key] = first === undefined ? [step, due, at] : [step, due, at, first];
  }
  return out;
}

/** The latest answer wins; on a tie the earlier review day */
export function mergeReviews(a: Reviews, b: Reviews): Reviews {
  const out = { ...a };
  for (const [key, theirs] of Object.entries(b)) {
    const mine = out[key];
    const newer = !mine || theirs[2] > mine[2] || (theirs[2] === mine[2] && `${theirs[1]}${theirs[0]}` < `${mine[1]}${mine[0]}`);
    if (newer) out[key] = theirs;
  }
  return out;
}
