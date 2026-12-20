import { expect, test } from 'vitest';
import { examPassed, isAnswered, isCorrect, lessonPassed, percent, wordChips } from '../src/lib/grading';
import type { Exercise } from '../src/types';

const base = { id: 's1u1-e1', prompt: '', explanation: '' };
const fill: Exercise = { ...base, type: 'fill', sentence: '저는 ___ 이에요.', options: ['a', 'b', 'c'], answer: 1 };
const match: Exercise = {
  ...base,
  type: 'match',
  pairs: [
    { ko: '물', vi: 'nước' },
    { ko: '밥', vi: 'cơm' },
  ],
};
const order: Exercise = { ...base, type: 'listen-order', audio: '저는 학교에 가요.', words: ['저는', '학교에', '가요.'], translation: '' };

test('pass marks: a lesson from 60%, an exam above 80%', () => {
  expect([59, 60].map(lessonPassed)).toEqual([false, true]);
  expect([24, 25].map((right) => examPassed(percent(right, 30)))).toEqual([false, true]);
  expect(examPassed(undefined)).toBe(false);
});

test('choosing an option', () => {
  expect(isAnswered(fill, undefined)).toBe(false);
  expect(isAnswered(fill, { choice: 0 })).toBe(true);
  expect(isCorrect(fill, { choice: 0 })).toBe(false);
  expect(isCorrect(fill, { choice: 1 })).toBe(true);
});

test('joining pairs', () => {
  expect(isAnswered(match, { match: { 0: 0 } })).toBe(false);
  expect(isCorrect(match, { match: { 0: 0 } })).toBe(false);
  expect(isCorrect(match, { match: { 0: 1, 1: 0 } })).toBe(false);
  expect(isCorrect(match, { match: { 0: 0, 1: 1 } })).toBe(true);
});

test('arranging words', () => {
  const chips = wordChips(order);
  const right = order.words.map((w) => chips.indexOf(w));
  expect(isCorrect(order, { order: right })).toBe(true);
  expect(isCorrect(order, { order: [...right].reverse() })).toBe(false);
  expect(isAnswered(order, { order: right.slice(1) })).toBe(false);
});
