import { nativeNumber, sinoNumber } from './koreanNumbers';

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
