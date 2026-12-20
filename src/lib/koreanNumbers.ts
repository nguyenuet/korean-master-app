const DIGITS = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];

/** 9500 -> 구천오백, 35000 -> 삼만오천 */
export function sinoNumber(digits: string): string {
  const n = Number(digits);
  if (n === 0 || n >= 1e8) return n === 0 ? '영' : digits;
  const below10000 = (x: number) =>
    ['천', '백', '십', '']
      .map((unit, i) => {
        const d = Math.floor(x / 10 ** (3 - i)) % 10;
        return d ? (d === 1 && unit ? '' : DIGITS[d]) + unit : '';
      })
      .join('');
  const high = Math.floor(n / 10000);
  return (high ? `${high === 1 ? '' : below10000(high)}만` : '') + below10000(n % 10000);
}

const ONES = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];
const TENS = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];

/** As before a counter: 4 -> 네, 20 -> 스무, 21 -> 스물한 */
export function nativeNumber(digits: string): string {
  const n = Number(digits);
  if (n < 1 || n > 99) return digits;
  return n === 20 ? '스무' : TENS[Math.floor(n / 10)] + ONES[n % 10];
}
