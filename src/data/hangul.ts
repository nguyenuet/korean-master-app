import { shuffleRandom } from '../lib/shuffle.ts';
import type { Exercise } from '../types';

export interface Letter {
  ko: string;
  roman: string;
  /** Closest Vietnamese sound */
  hint: string;
  /** Syllable read aloud: single letters are not pronounced reliably */
  say: string;
}

const l = (ko: string, roman: string, hint: string, say: string): Letter => ({ ko, roman, hint, say });

export const GROUPS: { title: string; note?: string; letters: Letter[] }[] = [
  {
    title: 'Nguyên âm cơ bản',
    letters: [
      l('ㅏ', 'a', 'a', '아'),
      l('ㅑ', 'ya', 'ya', '야'),
      l('ㅓ', 'eo', 'ơ, miệng mở rộng hơn', '어'),
      l('ㅕ', 'yeo', 'yơ', '여'),
      l('ㅗ', 'o', 'ô, môi tròn', '오'),
      l('ㅛ', 'yo', 'yô', '요'),
      l('ㅜ', 'u', 'u', '우'),
      l('ㅠ', 'yu', 'yu', '유'),
      l('ㅡ', 'eu', 'ư', '으'),
      l('ㅣ', 'i', 'i', '이'),
    ],
  },
  {
    title: 'Phụ âm cơ bản',
    note: 'ㄱ, ㄷ, ㅂ, ㅈ đứng giữa hai nguyên âm đọc nhẹ thành g, đ, b, j.',
    letters: [
      l('ㄱ', 'g/k', 'giữa c và g', '가'),
      l('ㄴ', 'n', 'n', '나'),
      l('ㄷ', 'd/t', 'giữa t và đ', '다'),
      l('ㄹ', 'r/l', 'r nhẹ, cuối âm tiết là l', '라'),
      l('ㅁ', 'm', 'm', '마'),
      l('ㅂ', 'b/p', 'giữa p và b', '바'),
      l('ㅅ', 's', 'x; trước i gần như s', '사'),
      l('ㅇ', '-/ng', 'câm khi đứng đầu, cuối âm tiết là ng', '아'),
      l('ㅈ', 'j', 'gần ch, hơi nhẹ', '자'),
      l('ㅊ', 'ch', 'ch bật hơi', '차'),
      l('ㅋ', 'k', 'kh bật hơi, không khàn cổ', '카'),
      l('ㅌ', 't', 'th', '타'),
      l('ㅍ', 'p', 'p bật hơi, không phải ph', '파'),
      l('ㅎ', 'h', 'h', '하'),
    ],
  },
  {
    title: 'Phụ âm căng',
    note: 'Căng cổ họng, không bật hơi.',
    letters: [
      l('ㄲ', 'kk', 'c, căng', '까'),
      l('ㄸ', 'tt', 't, căng', '따'),
      l('ㅃ', 'pp', 'p, căng', '빠'),
      l('ㅆ', 'ss', 'x, căng', '싸'),
      l('ㅉ', 'jj', 'ch, căng', '짜'),
    ],
  },
  {
    title: 'Nguyên âm ghép',
    note: 'Ngày nay ㅐ và ㅔ đọc gần như nhau; ㅙ, ㅚ, ㅞ cũng vậy.',
    letters: [
      l('ㅐ', 'ae', 'e', '애'),
      l('ㅒ', 'yae', 'ye', '얘'),
      l('ㅔ', 'e', 'ê', '에'),
      l('ㅖ', 'ye', 'yê', '예'),
      l('ㅘ', 'wa', 'oa', '와'),
      l('ㅙ', 'wae', 'oe', '왜'),
      l('ㅚ', 'oe', 'uê', '외'),
      l('ㅝ', 'wo', 'uơ', '워'),
      l('ㅞ', 'we', 'uê', '웨'),
      l('ㅟ', 'wi', 'uy', '위'),
      l('ㅢ', 'ui', 'ưi', '의'),
    ],
  },
];

/** How letters stack into one block */
export const BLOCKS = [
  { parts: ['ㄴ', 'ㅏ'], ko: '나', roman: 'na', rule: 'Nguyên âm đứng: đặt bên phải' },
  { parts: ['ㄴ', 'ㅗ'], ko: '노', roman: 'no', rule: 'Nguyên âm nằm: đặt bên dưới' },
  { parts: ['ㅇ', 'ㅏ'], ko: '아', roman: 'a', rule: 'Không có phụ âm đầu: thêm ㅇ câm' },
  { parts: ['ㅅ', 'ㅏ', 'ㄴ'], ko: '산', roman: 'san', rule: 'Phụ âm cuối (patchim): đặt dưới cùng' },
];

/** Many final letters, only seven final sounds */
export const FINALS = [
  { sound: 'ㄱ', letters: 'ㄱ ㄲ ㅋ', hint: 'c', word: '책', roman: 'chaek', vi: 'sách' },
  { sound: 'ㄴ', letters: 'ㄴ', hint: 'n', word: '눈', roman: 'nun', vi: 'mắt, tuyết' },
  { sound: 'ㄷ', letters: 'ㄷ ㅌ ㅅ ㅆ ㅈ ㅊ ㅎ', hint: 't', word: '옷', roman: 'ot', vi: 'quần áo' },
  { sound: 'ㄹ', letters: 'ㄹ', hint: 'l, cong lưỡi', word: '물', roman: 'mul', vi: 'nước' },
  { sound: 'ㅁ', letters: 'ㅁ', hint: 'm', word: '밤', roman: 'bam', vi: 'đêm, hạt dẻ' },
  { sound: 'ㅂ', letters: 'ㅂ ㅍ', hint: 'p', word: '집', roman: 'jip', vi: 'nhà' },
  { sound: 'ㅇ', letters: 'ㅇ', hint: 'ng', word: '강', roman: 'gang', vi: 'sông' },
];

/** Words whose options differ by one letter, for reading practice */
const SETS: [string, string][][] = [
  [
    ['나무', 'namu'],
    ['너무', 'neomu'],
    ['나비', 'nabi'],
    ['노루', 'noru'],
  ],
  [
    ['바다', 'bada'],
    ['바지', 'baji'],
    ['부두', 'budu'],
    ['보다', 'boda'],
  ],
  [
    ['우유', 'uyu'],
    ['이유', 'iyu'],
    ['여유', 'yeoyu'],
    ['아이', 'ai'],
  ],
  [
    ['고기', 'gogi'],
    ['거기', 'geogi'],
    ['아기', 'agi'],
    ['모기', 'mogi'],
  ],
  [
    ['커피', 'keopi'],
    ['코피', 'kopi'],
    ['카드', 'kadeu'],
    ['치마', 'chima'],
  ],
  [
    ['산', 'san'],
    ['손', 'son'],
    ['선', 'seon'],
    ['신', 'sin'],
  ],
  [
    ['밤', 'bam'],
    ['방', 'bang'],
    ['반', 'ban'],
    ['발', 'bal'],
  ],
  [
    ['곰', 'gom'],
    ['공', 'gong'],
    ['강', 'gang'],
    ['김', 'gim'],
  ],
  [
    ['어머니', 'eomeoni'],
    ['아버지', 'abeoji'],
    ['오빠', 'oppa'],
    ['누나', 'nuna'],
  ],
  [
    ['회사', 'hoesa'],
    ['의사', 'uisa'],
    ['과자', 'gwaja'],
    ['사과', 'sagwa'],
  ],
  [
    ['물', 'mul'],
    ['문', 'mun'],
    ['말', 'mal'],
    ['무', 'mu'],
  ],
  [
    ['학교', 'hakgyo'],
    ['한국', 'hanguk'],
    ['친구', 'chingu'],
    ['가방', 'gabang'],
  ],
];

/** Ten questions: hear a word and find it, or read a word and find its sound */
export function hangulQuiz(): Exercise[] {
  return shuffleRandom(SETS)
    .slice(0, 10)
    .map((set, i): Exercise => {
      const options = shuffleRandom(set);
      const answer = Math.floor(Math.random() * options.length);
      const [ko, roman] = options[answer];
      const common = { id: `hangul-${i}-${ko}`, answer, explanation: `${ko} đọc là ${roman}.` };
      return i % 2
        ? { ...common, type: 'fill', prompt: 'Từ này đọc thế nào?', sentence: ko, options: options.map((o) => o[1]) }
        : { ...common, type: 'listen-choice', prompt: 'Nghe và chọn từ đúng.', audio: ko, options: options.map((o) => o[0]) };
    });
}
