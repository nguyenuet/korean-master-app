import { expect, test } from 'vitest';
import { LEVELS, loadUnit } from '../src/data/curriculum';
import { EXAM_SIZE, buildExam } from '../src/services/exam';

test.each(LEVELS)('exam papers of $name', async (level) => {
  const units = await Promise.all(level.units.map((u) => loadUnit(u.id)));
  for (let i = 0; i < 50; i++) {
    const paper = buildExam(units);
    const count = (type: string) => paper.filter((e) => e.type === type).length;
    expect(new Set(paper.map((e) => e.id)).size).toBe(EXAM_SIZE);
    expect(new Set(paper.map((e) => e.id.split('-')[0])).size).toBe(20);
    expect(['fill', 'match', 'reading', 'listen-choice', 'listen-order'].map(count)).toEqual([9, 3, 6, 6, 6]);
  }
});
