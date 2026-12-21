import { useEffect } from 'react';
import { OUTLINES } from '../data/curriculum';
import { SET_ID } from '../data/words';
import { addDays, dayOf } from '../lib/dates';
import { shuffleRandom } from '../lib/shuffle';
import { GAPS, type Review, type Reviews } from '../shared/reviews';
import { unitIdOf, vocabKey } from './collections';
import { progressStore, useProgress } from './progress';
import { loadSource, type Source } from './useUnits';

/** Words in one go */
export const SESSION = 20;

/** New words (never answered) brought in a day; the rest wait for the next days */
export const NEW_PER_DAY = 20;
/** Steps a forgotten word falls back on the ladder */
const FALL = 2;

const isNew = (r: Review) => r[2] === 0;

/** New words first answered today, on any device: the day of the first answer is synced with the review */
export const newSeenToday = (reviews: Reviews, today = dayOf()) => Object.values(reviews).filter((r) => r[3] === today).length;

/** Words to review today: every word that is due, but only as many new words as are left for the day, in the order they joined */
export function dueKeys(reviews: Reviews, today = dayOf(), newLeft = NEW_PER_DAY - newSeenToday(reviews, today)) {
  const seen: string[] = [];
  const fresh: string[] = [];
  for (const key of Object.keys(reviews)) if (reviews[key][1] <= today) (isNew(reviews[key]) ? fresh : seen).push(key);
  return [...seen, ...fresh.slice(0, Math.max(0, newLeft))];
}

/** The longest overdue first, mixed within a day */
export const nextSession = (reviews: Reviews) =>
  shuffleRandom(dueKeys(reviews))
    .sort((a, b) => (reviews[a][1] < reviews[b][1] ? -1 : reviews[a][1] > reviews[b][1] ? 1 : 0))
    .slice(0, SESSION);

/** Remembered: wait longer. Forgotten: two steps back, again tomorrow. The first answer of a new word notes its day. */
export function answerReview(r: Review, remembered: boolean, today = dayOf(), now = Date.now()): Review {
  const [step, , at] = r;
  const time = Math.max(now, at + 1);
  const [nextStep, due] = remembered
    ? [Math.min(step + 1, GAPS.length), addDays(today, GAPS[Math.min(step, GAPS.length - 1)])]
    : [Math.max(0, step - FALL), addDays(today, 1)];
  return isNew(r) ? [nextStep, due, time, today] : [nextStep, due, time];
}

export const saveAnswer = (key: string, remembered: boolean) =>
  progressStore.updateReviews((all) => (all[key] ? { ...all, [key]: answerReview(all[key], remembered) } : all));

/**
 * Take an answer back: as it was before, but newer than the answer so other devices follow.
 * A new word keeps its first day, so it still counts for today and comes back as a word due today.
 */
export const restoreReview = ([step, due]: Review, [, , at, first]: Review, now = Date.now()): Review =>
  first ? [step, due, Math.max(now, at + 1), first] : [step, due, Math.max(now, at + 1)];

export const undoAnswer = (key: string, before: Review) =>
  progressStore.updateReviews((all) => (all[key] ? { ...all, [key]: restoreReview(before, all[key]) } : all));

/** Words of every lesson and word set whose exercises were handed in join the review. Runs once, in App. */
export function useEnrollWords() {
  const { progress } = useProgress();
  const enrolled = new Set(Object.keys(progress.reviews).map(unitIdOf));
  const missing = Object.keys(progress.units)
    .filter((id) => (OUTLINES.has(id) || SET_ID.test(id)) && !enrolled.has(id))
    .join(',');

  useEffect(() => {
    if (!missing) return;
    void Promise.all(missing.split(',').map(loadSource)).then(
      (sources) => progressStore.updateReviews((all) => enroll(all, sources)),
      () => {}, // offline: tried again on the next visit
    );
  }, [missing]);
}

/** A word taught in two places is reviewed only once */
export function enroll(all: Reviews, sources: Pick<Source, 'id' | 'vocab'>[]): Reviews {
  const known = new Set(Object.keys(all).map(wordOf));
  const next = { ...all };
  for (const { id, vocab } of sources) {
    for (const { ko } of vocab) {
      if (known.has(ko)) continue;
      known.add(ko);
      next[vocabKey(id, ko)] = [0, dayOf(), 0]; // time 0: an answer given on any device counts for more than joining
    }
  }
  return next;
}

const wordOf = (key: string) => key.split(':')[2];
