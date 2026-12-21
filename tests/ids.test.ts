import { expect, test } from 'vitest';
import { ALL_UNITS, LEVELS } from '../src/data/curriculum';
import { dictationId, loadDictations } from '../src/data/dictation';
import { STAGES } from '../src/data/topics';
import { loadWordSets } from '../src/data/words';
import { examId } from '../src/services/exam';
import { RESULT_ID } from '../src/shared/ids';

test('the server keeps the result of every lesson, exam, word set and dictation', async () => {
  const ids = [...ALL_UNITS.map((u) => u.id), ...LEVELS.map((l) => examId(l.id))];
  for (const { id } of STAGES) {
    ids.push(...(await loadWordSets(id)).map((s) => s.id));
    ids.push(...(await loadDictations(id)).map((_, i) => dictationId(id, i + 1)));
  }
  for (const id of ids) expect(id).toMatch(RESULT_ID);
  for (const id of ['s7-u1', 's1-u21', 'x'.repeat(30), 'dictation-4-1', 's1-u1 ', '']) expect(id).not.toMatch(RESULT_ID);
});
