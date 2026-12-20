import type { Dialogue, DialogueLine } from '../types';

/** A conversation to complete by ear. In `ko` the gaps stand in square brackets: "커피 [한 잔] 주세요." */
export interface Dictation extends Omit<Dialogue, 'context'> {
  titleKo: string;
  topic: string;
}

/** `theme` is the level whose colours are used */
export const DICTATION_LEVELS = [
  { id: 1, name: 'Sơ cấp', theme: 1 },
  { id: 2, name: 'Trung cấp', theme: 3 },
  { id: 3, name: 'Cao cấp', theme: 5 },
];

const files = import.meta.glob<Dictation[]>('./dictation/*.json', { import: 'default' });
export const loadDictations = (level: number) => files[`./dictation/${level}.json`]();

/** Key of the result in the learner's progress; `number` counts from 1, so new conversations go at the end of a file */
export const dictationId = (level: number, number: number) => `dictation-${level}-${number}`;

export interface Part {
  text: string;
  /** Position among the gaps of the whole conversation */
  gap?: number;
}

/** Cut every line into plain text and gaps */
export function partsOf(lines: DialogueLine[]): Part[][] {
  let gap = 0;
  return lines.map((line) =>
    line.ko
      .split(/(\[[^\]]+\])/)
      .filter(Boolean)
      .map((text) => (text.startsWith('[') ? { text: text.slice(1, -1), gap: gap++ } : { text })),
  );
}

export const spokenText = (ko: string) => ko.replace(/[[\]]/g, '');

const bare = (s = '') =>
  s
    .normalize('NFC')
    .replace(/[\s.,!?~]/g, '')
    .replace(/죠/g, '지요');
/** What cannot be heard does not count: spaces, punctuation, 죠 for 지요 */
export const sameByEar = (typed: string | undefined, right: string) => bare(typed) === bare(right);
