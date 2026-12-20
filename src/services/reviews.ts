import { useEffect } from 'react';
import { loadUnit, OUTLINES } from '../data/curriculum';
import { addDays, dayOf } from '../lib/dates';
import { shuffleRandom } from '../lib/shuffle';
import { GAPS, type Review, type Reviews } from '../shared/reviews';
import { vocabKey } from './collections';
import { progressStore, useProgress } from './progress';

/** Words in one go */
export const SESSION = 20;

export const dueKeys = (reviews: Reviews, today = dayOf()) => Object.keys(reviews).filter((key) => reviews[key][1] <= today);

/** The longest overdue first, mixed within a day */
export const nextSession = (reviews: Reviews) =>
  shuffleRandom(dueKeys(reviews))
    .sort((a, b) => (reviews[a][1] < reviews[b][1] ? -1 : reviews[a][1] > reviews[b][1] ? 1 : 0))
    .slice(0, SESSION);

/** Remembered: wait longer. Forgotten: start over tomorrow. */
export function answerReview([step, , at]: Review, remembered: boolean, today = dayOf(), now = Date.now()): Review {
  const time = Math.max(now, at + 1);
  return remembered ? [Math.min(step + 1, GAPS.length), addDays(today, GAPS[Math.min(step, GAPS.length - 1)]), time] : [0, addDays(today, 1), time];
}

export const saveAnswer = (key: string, remembered: boolean) =>
  progressStore.updateReviews((all) => (all[key] ? { ...all, [key]: answerReview(all[key], remembered) } : all));

/** Take an answer back: as it was before, but newer than the answer so other devices follow */
export const restoreReview = ([step, due]: Review, [, , at]: Review, now = Date.now()): Review => [step, due, Math.max(now, at + 1)];

export const undoAnswer = (key: string, before: Review) =>
  progressStore.updateReviews((all) => (all[key] ? { ...all, [key]: restoreReview(before, all[key]) } : all));

/** Words of every lesson whose exercises were handed in join the review. Runs once, in App. */
export function useEnrollWords() {
  const { progress } = useProgress();
  const enrolled = new Set(Object.keys(progress.reviews).map((key) => key.split(':')[1]));
  const missing = Object.keys(progress.units)
    .filter((id) => OUTLINES.has(id) && !enrolled.has(id))
    .join(',');

  useEffect(() => {
    if (!missing) return;
    void Promise.all(missing.split(',').map(loadUnit)).then(
      (units) =>
        progressStore.updateReviews((all) => ({
          // time 0: an answer given on any device counts for more than joining
          ...Object.fromEntries(units.flatMap((u) => u.vocab.map((v): [string, Review] => [vocabKey(u.id, v.ko), [0, dayOf(), 0]]))),
          ...all,
        })),
      () => {}, // offline: tried again on the next visit
    );
  }, [missing]);
}
