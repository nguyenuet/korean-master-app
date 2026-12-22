import type { Exercise } from '../types';
import { sameByEar } from './sameByEar';
import { shuffleSeeded } from './shuffle';

export interface Answer {
  /** Position of the chosen option */
  choice?: number;
  /** Positions in `wordChips`, in the order they were tapped */
  order?: number[];
  /** Index of a Korean word -> index of the pair whose meaning was joined to it */
  match?: Record<number, number>;
  /** What was typed */
  text?: string;
}

/** A lesson, a dictation or a word set is done from 80%: 8 of 10 */
export const lessonPassed = (score: number) => score >= 80;
/** A level exam needs more than 80%: 25 of 30 */
export const examPassed = (score = 0) => score > 80;

export const percent = (right: number, total: number) => Math.round((right / total) * 100);

/** Seed of the order things are shown in: fixed for a question, new on every retry */
export const layoutSeed = (e: Exercise) => (e.layout ? `${e.id}:${e.layout}` : e.id);

/** The words of a listen-and-arrange question, in the order shown */
export const wordChips = (e: Extract<Exercise, { type: 'listen-order' }>) => shuffleSeeded(e.words, layoutSeed(e));

/** The same question for retry number `n`, its options in another order */
export function relaid(e: Exercise, n: number): Exercise {
  if (!('options' in e)) return { ...e, layout: n };
  const order = shuffleSeeded([...e.options.keys()], `${e.id}:${n}`);
  return { ...e, layout: n, options: order.map((i) => e.options[i]), answer: order.indexOf(e.answer) };
}

export function isAnswered(e: Exercise, a?: Answer): boolean {
  if (!a) return false;
  if (e.type === 'listen-order') return a.order?.length === e.words.length;
  if (e.type === 'match') return Object.keys(a.match ?? {}).length === e.pairs.length;
  if (e.type === 'write') return !!a.text?.trim();
  return a.choice !== undefined;
}

export function isCorrect(e: Exercise, a?: Answer): boolean {
  if (!a) return false;
  if (e.type === 'listen-order') {
    const chips = wordChips(e);
    return (a.order ?? []).map((i) => chips[i]).join(' ') === e.words.join(' ');
  }
  if (e.type === 'match') return e.pairs.every((_, i) => a.match?.[i] === i);
  if (e.type === 'write') return sameByEar(a.text, e.answer);
  return a.choice === e.answer;
}
