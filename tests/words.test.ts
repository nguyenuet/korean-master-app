import { expect, test } from 'vitest';
import { STAGES, TOPIC_GROUPS } from '../src/data/topics';
import { loadWordSet, loadWordSets, SET_ID, wordQuiz } from '../src/data/words';
import { isCorrect } from '../src/lib/grading';

const topics = TOPIC_GROUPS.flatMap((g) => g.topics.map((t) => t.id));

test('every topic has words on every stage', async () => {
  for (const { id } of STAGES) {
    const sets = await loadWordSets(id);
    expect(new Set(sets.map((s) => s.topic))).toEqual(new Set(topics));
    expect(new Set(sets.map((s) => s.id)).size).toBe(sets.length);
    for (const topic of topics) {
      const words = sets.filter((s) => s.topic === topic).flatMap((s) => s.vocab);
      // Options of a question are taken from the whole topic, so nothing may appear twice there
      expect(new Set(words.map((w) => w.ko)).size, topic).toBe(words.length);
      expect(new Set(words.map((w) => w.vi)).size, topic).toBe(words.length);
    }
    for (const s of sets) {
      expect(s.id).toMatch(SET_ID);
      expect(s.vocab, s.title).toHaveLength(10);
      for (const w of s.vocab) {
        expect(w.ko).toMatch(/^[가-힣 ]+$/);
        expect(w.example).toMatch(/^[^[\]]*\[[가-힣 ]+\][^[\]]*$/);
        expect(w.vi + w.exampleVi).not.toMatch(/[가-힣]/);
      }
    }
  }
  expect((await loadWordSet('t2-food-2')).topic).toBe('food');
});

test('the quiz asks for each word once and can be answered', async () => {
  const sets = (await loadWordSets(1)).filter((s) => s.topic === 'food');
  const quiz = wordQuiz(
    sets[0].vocab,
    sets.flatMap((s) => s.vocab),
  );
  expect(new Set(quiz.map((q) => q.id.split('-')[2]))).toEqual(new Set(sets[0].vocab.map((v) => v.ko)));
  expect(quiz.filter((q) => q.type === 'write').length).toBeGreaterThanOrEqual(2);
  for (const q of quiz) {
    if (q.type === 'write') {
      expect(isCorrect(q, { text: ` ${q.answer} ` })).toBe(true);
      expect(isCorrect(q, { text: q.answer.slice(1) })).toBe(false);
      expect(q.explanation).toContain(q.answer);
      continue;
    }
    if (!('options' in q)) throw new Error('needs options');
    expect(new Set(q.options).size).toBe(4);
    expect(q.explanation).toContain(q.options[q.answer]);
  }
});
