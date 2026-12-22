import type { Answer } from '../lib/grading';
import { shuffleRandom } from '../lib/shuffle';
import type { Exercise, Unit } from '../types';

export const EXAM_SIZE = 30;
/** Results are stored next to the lessons, under this id */
export const examId = (level: number) => `s${level}-exam`;
/** Same mix as a lesson's own exercises, times three */
const MIX: Record<Exercise['type'], number> = { fill: 9, match: 3, reading: 6, 'listen-choice': 6, 'listen-order': 6, write: 0 };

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

interface Draft {
  ids: string[];
  answers: Record<number, Answer>;
}

const draftKey = (level: number) => `km_exam_draft2_${level}`;

export function loadDraft(level: number): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(draftKey(level)) ?? 'null');
    return Array.isArray(d?.ids) && d.answers ? d : null;
  } catch {
    return null;
  }
}

export const saveDraft = (level: number, d: Draft) => localStorage.setItem(draftKey(level), JSON.stringify(d));
export const clearDraft = (level: number) => localStorage.removeItem(draftKey(level));
