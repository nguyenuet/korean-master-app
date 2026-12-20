/** Days are kept as local 'YYYY-MM-DD' text, which also sorts by time */
export function dayOf(d = new Date()): string {
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return dayOf(new Date(y, m - 1, d + n));
}

/** Longest run of consecutive days in the whole history */
export function longestStreak(activity: string[]): number {
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const day of [...new Set(activity)].sort()) {
    run = prev && addDays(prev, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  }
  return best;
}
