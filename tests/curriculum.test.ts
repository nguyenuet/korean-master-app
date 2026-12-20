import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { ALL_UNITS, LEVELS, loadUnit } from '../src/data/curriculum';
import type { UnitContent } from '../src/types';

test('six levels of twenty lessons', () => {
  expect(LEVELS.map((l) => l.units.length)).toEqual([20, 20, 20, 20, 20, 20]);
  expect(new Set(ALL_UNITS.map((u) => u.id)).size).toBe(120);
});

test('shuffling the options keeps the right answer right', async () => {
  let moved = 0;
  const units = await Promise.all(ALL_UNITS.map((u) => loadUnit(u.id)));
  for (const unit of units) {
    const raw = JSON.parse(readFileSync(`src/data/units/${unit.id}.json`, 'utf8')) as UnitContent;
    raw.exercises.forEach((e, i) => {
      const shown = unit.exercises[i];
      if (!('options' in e) || !('options' in shown)) return;
      expect(shown.options[shown.answer]).toBe(e.options[e.answer]);
      if (shown.answer !== e.answer) moved++;
    });
  }
  expect(moved).toBeGreaterThan(300);
});
