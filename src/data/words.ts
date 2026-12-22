import { shuffleRandom } from '../lib/shuffle';
import type { Exercise, Vocab } from '../types';

/** Ten words of a topic, as written in data/words/<stage>.json */
interface WordFile {
  topic: string;
  title: string;
  words: Omit<Vocab, 'roman'>[];
}

export interface WordSet {
  /** e.g. "t1-travel-2": stage, topic, position inside the topic. New sets go after the others of their topic. */
  id: string;
  topic: string;
  title: string;
  vocab: Vocab[];
}

const files = import.meta.glob<WordFile[]>('./words/*.json', { import: 'default' });

export const SET_ID = /^t([1-3])-([a-z]+)-(\d{1,2})$/;

export async function loadWordSets(stage: number): Promise<WordSet[]> {
  const count: Record<string, number> = {};
  return (await files[`./words/${stage}.json`]()).map(({ topic, title, words }) => {
    count[topic] = (count[topic] ?? 0) + 1;
    return { id: `t${stage}-${topic}-${count[topic]}`, topic, title, vocab: words.map((w) => ({ ...w, roman: '' })) };
  });
}

export async function loadWordSet(id: string): Promise<WordSet> {
  const set = (await loadWordSets(Number(id.match(SET_ID)?.[1]))).find((s) => s.id === id);
  if (!set) throw new Error(`No word set ${id}`);
  return set;
}

/** One question for each word: what it means, how it sounds, how to say it, how to write it. Wrong options come from the whole topic. */
export function wordQuiz(words: Vocab[], topicWords: Vocab[]): Exercise[] {
  return shuffleRandom(words).map((word, i): Exercise => {
    const others = shuffleRandom(topicWords.filter((w) => w.ko !== word.ko)).slice(0, 3);
    const options = shuffleRandom([word, ...others]);
    const common = { id: `word-${i}-${word.ko}`, answer: options.indexOf(word), explanation: `${word.ko}: ${word.vi}.` };
    if (i % 4 === 3) return { ...common, type: 'write', prompt: 'Gõ từ tiếng Hàn.', question: word.vi, answer: word.ko };
    if (i % 4 === 0) return { ...common, type: 'fill', prompt: 'Từ này nghĩa là gì?', sentence: word.ko, options: options.map((o) => o.vi) };
    if (i % 4 === 1)
      return { ...common, type: 'listen-choice', prompt: 'Nghe và chọn nghĩa đúng.', audio: word.ko, options: options.map((o) => o.vi) };
    return { ...common, type: 'fill', prompt: 'Chọn từ tiếng Hàn.', sentence: word.vi, options: options.map((o) => o.ko) };
  });
}
