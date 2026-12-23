import { expect, test } from 'vitest';
import { castDialogue, castExercise, recordingName, TOPIC_VOICES } from '../src/shared/voices';
import { TOPIC_GROUPS } from '../src/data/topics';
import type { Dialogue } from '../src/types';

const units = import.meta.glob<{ dialogue: Dialogue }>('../src/data/units/*.json', { eager: true, import: 'default' });
const dictations = import.meta.glob<Dialogue[]>('../src/data/dictation/*.json', { eager: true, import: 'default' });

test('two people never share a voice, and a voice has the gender of its speaker', () => {
  const all = [...Object.values(units).map((u) => u.dialogue), ...Object.values(dictations).flat()];
  expect(all.length).toBeGreaterThan(200);
  for (const { speakers } of all) {
    const cast = castDialogue(speakers);
    expect(cast.A).not.toBe(cast.B);
    for (const who of ['A', 'B'] as const) expect(cast[who][0]).toBe(speakers[who].gender === 'male' ? 'M' : 'F');
  }
});

test('a character keeps the same voice', () => {
  const nam = { nameKo: '남', gender: 'male' } as const;
  expect(castDialogue({ A: nam, B: { nameKo: '란', gender: 'female' } }).A).toBe(castDialogue({ A: { nameKo: '지영', gender: 'female' }, B: nam }).B);
});

test('lesson questions have a voice, word quizzes use the recording of the word', () => {
  expect(castExercise('s1u1-e7', 'male')).toMatch(/^M/);
  expect(castExercise('word-1-사과')).toBeUndefined();
});

test('marks do not change the recording, the voice does', () => {
  expect(recordingName('[사과]를 먹어요.')).toBe(recordingName('사과를 먹어요.'));
  expect(recordingName('사과', 'F1')).not.toBe(recordingName('사과'));
  expect(recordingName('사과')).toMatch(/^[0-9a-z]{14}$/);
});

test('every topic has voices', () => {
  for (const t of TOPIC_GROUPS.flatMap((g) => g.topics)) expect(TOPIC_VOICES[t.id]?.length).toBeGreaterThan(0);
});
