import type { Exercise, Unit } from '../types';

export const EXAM_SIZE = 30;
export const examId = (level: number) => `s${level}-exam`;
/** The exam needs more than 80% (25 of 30); a lesson only 60% */
export const examPassed = (score = 0) => score > 80;

/** Same mix as a lesson's own exercises, times three */
const MIX: Record<Exercise['type'], number> = { fill: 9, match: 3, reading: 6, 'listen-choice': 6, 'listen-order': 6 };

export function shuffleRandom<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A new paper: every lesson of the level appears once, ten of them twice with another kind of question */
export function buildExam(units: Unit[]): Exercise[] {
  const types = (Object.keys(MIX) as Exercise['type'][]).flatMap((t) => Array<Exercise['type']>(MIX[t]).fill(t));
  const slots = [...shuffleRandom(units), ...shuffleRandom(units)].slice(0, EXAM_SIZE);

  let order = shuffleRandom(types);
  const clash = () => new Set(slots.map((u, i) => u.id + order[i])).size < slots.length;
  for (let tries = 0; tries < 2000 && clash(); tries++) order = shuffleRandom(types);

  const used = new Set<string>();
  const paper = slots.flatMap((u, i) => {
    const free = shuffleRandom(u.exercises).filter((e) => !used.has(e.id));
    const pick = free.find((e) => e.type === order[i]) ?? free[0];
    if (!pick) return [];
    used.add(pick.id);
    return [pick];
  });
  return shuffleRandom(paper);
}

// ---------------- Unfinished paper, so a reload does not lose it ----------------

export interface Draft<A> {
  ids: string[];
  answers: Record<number, A>;
}

const draftKey = (level: number) => `km_exam_draft_${level}`;

export function loadDraft<A>(level: number): Draft<A> | null {
  try {
    const d = JSON.parse(localStorage.getItem(draftKey(level)) ?? 'null');
    return Array.isArray(d?.ids) && d.answers ? d : null;
  } catch {
    return null;
  }
}

export const saveDraft = <A>(level: number, d: Draft<A>) => localStorage.setItem(draftKey(level), JSON.stringify(d));
export const clearDraft = (level: number) => localStorage.removeItem(draftKey(level));
