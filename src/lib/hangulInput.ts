/** Put Hangul letters together the way a Korean keyboard does (two-set layout) */

const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
const PAIRS: Record<string, string> = {
  ...{ ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ' },
  ...{ ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' },
};
const join = (a: string, b: string) => Object.keys(PAIRS).find((k) => PAIRS[k] === a + b);

export const KEYS = ['ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ', 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ', 'ㅋㅌㅊㅍㅠㅜㅡ'].map((row) => [...row]);
export const SHIFTED: Record<string, string> = { ㅂ: 'ㅃ', ㅈ: 'ㅉ', ㄷ: 'ㄸ', ㄱ: 'ㄲ', ㅅ: 'ㅆ', ㅐ: 'ㅒ', ㅔ: 'ㅖ' };

const LATIN = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
/** The Hangul letter printed on a Latin key */
export function letterOfKey(key: string): string | undefined {
  const low = key.toLowerCase();
  const row = LATIN.findIndex((r) => r.includes(low));
  if (key.length !== 1 || row < 0) return undefined;
  const letter = KEYS[row][LATIN[row].indexOf(low)];
  return key === low ? letter : (SHIFTED[letter] ?? letter);
}

const block = (cho: string, jung: string, jong = '') =>
  String.fromCharCode(0xac00 + (CHO.indexOf(cho) * 21 + JUNG.indexOf(jung)) * 28 + JONG.indexOf(jong));

function split(ch: string): [string, string, string] | null {
  const n = ch.charCodeAt(0) - 0xac00;
  return n >= 0 && n < 11172 ? [CHO[Math.floor(n / 588)], JUNG[Math.floor((n % 588) / 28)], JONG[n % 28]] : null;
}

/** Type one letter at the end of the text */
export function typeLetter(text: string, letter: string): string {
  const last = text.slice(-1);
  const rest = text.slice(0, -1);
  const s = last ? split(last) : null;
  if (JUNG.includes(letter)) {
    if (!s) return CHO.includes(last) ? rest + block(last, letter) : text + letter;
    const [cho, jung, jong] = s;
    if (!jong) {
      const both = join(jung, letter);
      return both ? rest + block(cho, both) : text + letter;
    }
    // The final consonant moves on to the new syllable
    const [stays, moves] = PAIRS[jong] ? [...PAIRS[jong]] : ['', jong];
    return rest + block(cho, jung, stays) + block(moves, letter);
  }
  if (!s) return text + letter;
  const [cho, jung, jong] = s;
  const final = jong ? join(jong, letter) : letter;
  return final && JONG.includes(final) ? rest + block(cho, jung, final) : text + letter;
}

/** Take back one letter, not the whole syllable */
export function eraseLetter(text: string): string {
  const s = text ? split(text.slice(-1)) : null;
  const rest = text.slice(0, -1);
  if (!s) return rest;
  const [cho, jung, jong] = s;
  if (jong) return rest + block(cho, jung, PAIRS[jong]?.[0] ?? '');
  return rest + (PAIRS[jung] ? block(cho, PAIRS[jung][0]) : cho);
}
