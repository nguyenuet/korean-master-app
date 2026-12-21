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

// How many new words this device has brought in today. Kept per device: it only paces the queue.
const NEW_TODAY = 'km_new_today';
const isNew = (r: Review) => r[2] === 0;

export function newSeenToday(today = dayOf()): number {
  try {
    const [day, count] = JSON.parse(localStorage.getItem(NEW_TODAY) ?? '[]') as [string, number];
    return day === today && Number.isInteger(count) ? count : 0;
  } catch {
    return 0;
  }
}

function countNew(today = dayOf()) {
  try {
    localStorage.setItem(NEW_TODAY, JSON.stringify([today, newSeenToday(today) + 1]));
  } catch {
    // private mode: no pacing
  }
}

/** Words to review today: every word that is due, but only as many new words as are left for the day, in the order they joined */
export function dueKeys(reviews: Reviews, today = dayOf(), newLeft = NEW_PER_DAY - newSeenToday(today)) {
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

/** Remembered: wait longer. Forgotten: two steps back, again tomorrow. */
export function answerReview([step, , at]: Review, remembered: boolean, today = dayOf(), now = Date.now()): Review {
  const time = Math.max(now, at + 1);
  return remembered
    ? [Math.min(step + 1, GAPS.length), addDays(today, GAPS[Math.min(step, GAPS.length - 1)]), time]
    : [Math.max(0, step - FALL), addDays(today, 1), time];
}

export function saveAnswer(key: string, remembered: boolean) {
  const r = progressStore.get().progress.reviews[key];
  if (!r) return;
  if (isNew(r)) countNew();
  progressStore.updateReviews((all) => (all[key] ? { ...all, [key]: answerReview(all[key], remembered) } : all));
}

/** Take an answer back: as it was before, but newer than the answer so other devices follow */
export const restoreReview = ([step, due]: Review, [, , at]: Review, now = Date.now()): Review => [step, due, Math.max(now, at + 1)];

/** A new word taken back stays counted for today: it comes back as an answered word, still due today */
export function undoAnswer(key: string, before: Review) {
  progressStore.updateReviews((all) => (all[key] ? { ...all, [key]: restoreReview(before, all[key]) } : all));
}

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
