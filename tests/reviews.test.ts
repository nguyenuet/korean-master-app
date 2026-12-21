import { expect, test } from 'vitest';
import { hangulQuiz } from '../src/data/hangul';
import { answerReview, dueKeys, enroll, NEW_PER_DAY, newSeenToday, restoreReview } from '../src/services/reviews';
import { cleanReviews, mergeReviews, type Review } from '../src/shared/reviews';

const today = '2026-12-20';

test('each time a word is remembered the gap grows, forgetting falls two steps back', () => {
  let r: Review = [0, today, 0];
  const days: string[] = [];
  for (let i = 0; i < 9; i++) {
    r = answerReview(r, true, today, 1000 + i);
    days.push(r[1]);
  }
  expect(days).toEqual([
    '2026-12-21',
    '2026-12-23',
    '2026-12-27',
    '2027-01-03',
    '2027-01-19',
    '2027-02-18',
    '2027-04-19',
    '2027-04-19',
    '2027-04-19',
  ]);
  expect(answerReview(r, false, today, 5000)).toEqual([5, '2026-12-21', 5000]);
  expect(answerReview([1, today, 9], false, today, 5000)).toEqual([0, '2026-12-21', 5000]);
});

test('an answer taken back wins over that answer on every device', () => {
  const before: Review = [3, today, 10];
  const answered = answerReview(before, false, today, 5000);
  const back = restoreReview(before, answered, 4000); // even if the clock went back
  expect(back.slice(0, 2)).toEqual([3, today]);
  expect(mergeReviews({ k: answered }, { k: back })).toEqual({ k: back });
});

test('a word is due from its day on', () => {
  expect(dueKeys({ 'v:s1-u1:저': [0, '2026-12-19', 1], 'v:s1-u1:제': [1, today, 1], 'v:s1-u1:씨': [1, '2026-12-21', 1] }, today)).toHaveLength(2);
});

test('only twenty new words a day, words already seen are all due', () => {
  const all: Record<string, Review> = { 'v:s1-u1:저': [2, '2026-12-01', 5] };
  for (let i = 0; i < 30; i++) all[`v:s1-u2:단어${i}`] = [0, '2026-12-01', 0];
  all['v:s1-u1:제'] = [0, today, 7]; // forgotten yesterday, not new
  const due = dueKeys(all, today, NEW_PER_DAY);
  expect(due).toHaveLength(22);
  expect(due.slice(0, 2)).toEqual(['v:s1-u1:저', 'v:s1-u1:제']);
  expect(due[2]).toBe('v:s1-u2:단어0');
  expect(dueKeys(all, today, 5)).toHaveLength(7);
  expect(dueKeys(all, today, -3)).toHaveLength(2);
});

test('new words answered on any device count for the day', () => {
  const fresh: Review = [0, today, 0];
  const phone = { 'v:s1-u1:저': answerReview(fresh, true, today, 10) };
  const laptop = { 'v:s1-u1:제': answerReview(fresh, false, today, 20) };
  expect(phone['v:s1-u1:저']).toEqual([1, '2026-12-21', 10, today]);
  expect(answerReview(phone['v:s1-u1:저'], true, '2026-12-21', 30)).toEqual([2, '2026-12-24', 30]);
  const both = cleanReviews(mergeReviews(phone, laptop));
  expect(newSeenToday(both, today)).toBe(2);
  expect(newSeenToday(both, '2026-12-21')).toBe(0);
  // Taken back: still counted, due today again
  const back = restoreReview(fresh, phone['v:s1-u1:저'], 40);
  expect(back).toEqual([0, today, 40, today]);
  expect(dueKeys({ a: back }, today, 0)).toEqual(['a']);
});

test('the latest answer wins whichever copy comes first', () => {
  const a = { k: [3, '2027-01-03', 20] as Review };
  const b = { k: [0, '2026-12-21', 30] as Review, other: [0, today, 0] as Review };
  expect(mergeReviews(a, b)).toEqual(b);
  expect(mergeReviews(b, a)).toEqual(b);
});

test('a word already in the review does not join twice', () => {
  const vocab = ['버스', '역'].map((ko) => ({ ko, vi: '', roman: '', example: '', exampleVi: '' }));
  const all = { 'v:s1-u1:버스': [2, today, 9] as Review };
  const next = enroll(all, [
    { id: 't1-travel-2', vocab },
    { id: 't2-travel-2', vocab },
  ]);
  expect(Object.keys(next)).toEqual(['v:s1-u1:버스', 'v:t1-travel-2:역']);
  expect(cleanReviews(next)).toEqual(next);
});

test('malformed reviews are dropped', () => {
  expect(cleanReviews([1])).toEqual({});
  expect(
    cleanReviews({
      'v:s1-u1:저': [1, today, 5],
      'v:s1-u2:저': [99, today, 5],
      'e:s1u1-e1': [1, today, 5],
      'v:s1-u3:저': [1, 'soon', 5],
      'v:s1-u4:저': [1, today, 5, today],
      'v:s1-u5:저': [1, today, 5, 7],
    }),
  ).toEqual({
    'v:s1-u1:저': [1, today, 5],
    'v:s1-u4:저': [1, today, 5, today],
  });
});

test('the alphabet quiz has ten answerable questions', () => {
  const quiz = hangulQuiz();
  expect(new Set(quiz.map((q) => q.id)).size).toBe(10);
  for (const q of quiz) {
    if (!('options' in q)) throw new Error('needs options');
    expect(new Set(q.options).size).toBe(4);
    expect(q.explanation).toContain(q.options[q.answer]);
  }
});
