import { nativeNumber, sinoNumber } from '../lib/koreanNumbers';
import type { Dialogue, DialogueLine } from '../types';

/** A conversation to complete by ear. In `ko` the gaps stand in square brackets: "커피 [한 잔] 주세요." */
export interface Dictation extends Omit<Dialogue, 'context'> {
  titleKo: string;
  /** Id in data/topics.ts */
  topic: string;
}

const files = import.meta.glob<Dictation[]>('./dictation/*.json', { import: 'default' });
export const loadDictations = (stage: number) => files[`./dictation/${stage}.json`]();

/** Key of the result in the learner's progress; `number` is the place in the file from 1, so new conversations go at its end */
export const dictationId = (stage: number, number: number) => `dictation-${stage}-${number}`;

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

/** What cannot be heard does not count: spaces, punctuation, 죠 for 지요, digits for number words */
export function sameByEar(typed: string | undefined, right: string): boolean {
  const heard = bare(typed);
  return [heard, heard.replace(/\d+/g, sinoNumber), heard.replace(/\d+/g, nativeNumber)].includes(bare(right));
}
