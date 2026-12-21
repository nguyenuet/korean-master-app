import { expect, test } from 'vitest';
import { addDays, longestStreak } from '../src/lib/dates';
import { shuffleSeeded } from '../src/lib/shuffle';
import { parentOf, parseRoute, paths } from '../src/routes';

test('days cross months and leap years', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
});

test('longest streak, out of order and with repeats', () => {
  expect(longestStreak([])).toBe(0);
  expect(longestStreak(['2026-01-05', '2026-01-01', '2026-01-02', '2026-01-02', '2026-01-03'])).toBe(3);
});

// Unfinished exams store positions in this order. If this fails on purpose, change the draft key in services/exam.ts.
test('the seeded order never changes', () => {
  expect(shuffleSeeded(['a', 'b', 'c', 'd', 'e'], 's1u1-e9')).toMatchInlineSnapshot(`
    [
      "b",
      "e",
      "a",
      "c",
      "d",
    ]
  `);
});

test('addresses', () => {
  expect(parseRoute('')).toEqual({ name: 'home' });
  expect(parseRoute('nonsense')).toEqual({ name: 'home' });
  expect(parseRoute('level-7')).toEqual({ name: 'home' });
  expect(parseRoute(paths.level(3))).toEqual({ name: 'level', level: 3 });
  expect(parseRoute(paths.exam(6))).toEqual({ name: 'exam', level: 6 });
  expect(parseRoute(paths.unit('s4-u12'))).toEqual({ name: 'unit', level: 4, id: 's4-u12' });
  expect(parseRoute(paths.review)).toEqual({ name: 'review' });
  expect(parseRoute(paths.hangul)).toEqual({ name: 'hangul' });
  expect(parseRoute(paths.dictation(2))).toEqual({ name: 'dictation', stage: 2 });
  expect(parseRoute(paths.dictation(3, 'food', 10))).toEqual({ name: 'dictation', stage: 3, topic: 'food', number: 10 });
  expect(parseRoute(paths.words(1, 'travel'))).toEqual({ name: 'words', stage: 1, topic: 'travel' });
  expect(parseRoute('tu-vung-1-nothing')).toEqual({ name: 'home' });
  expect(parseRoute('nghe-chep-4')).toEqual({ name: 'home' });
  expect(parseRoute(paths.collections)).toEqual({ name: 'collections' });
  expect(parseRoute(paths.settings)).toEqual({ name: 'settings' });
  expect(parseRoute(paths.collection('mabc123xyz'))).toEqual({ name: 'collection', id: 'mabc123xyz' });
  expect(parentOf(parseRoute('s4-u12')).path).toBe('level-4');
});
