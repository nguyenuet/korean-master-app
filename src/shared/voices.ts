/**
 * Who reads what. Recordings are made once (scripts/voices/) and found by their name, so this file decides both
 * the voice and the address of every recording: after a change here, record the affected lines again.
 */
export type VoiceId = 'F1' | 'F2' | 'F3' | 'F4' | 'F5' | 'M1' | 'M2' | 'M3' | 'M4' | 'M5';
type Gender = 'female' | 'male';
interface Speaker {
  nameKo: string;
  gender: Gender;
}

/*
 * F1 calm, a little low    M1 lively
 * F2 bright, young         M2 deep, serious
 * F3 news announcer        M3 confident, trustworthy
 * F4 crisp, confident      M4 soft, young
 * F5 gentle, warm          M5 warm storyteller
 */
const VOICES: Record<Gender, VoiceId[]> = { female: ['F1', 'F2', 'F3', 'F4', 'F5'], male: ['M1', 'M2', 'M3', 'M4', 'M5'] };

/** Characters who come back often, and roles whose voice should suit them; others get one by their name */
const CAST: Record<Gender, Partial<Record<VoiceId, string>>> = {
  female: {
    F1: '할머니 어머니 엄마 화 의사 집주인 주인아주머니 은행원 약사 수진 서 부장 윤미경',
    F2: '란 유나 민지 손녀 누나 투 소라 하은 점원 수아 판매자 학생',
    F3: '기자 진행자 면접관 아나운서 흐엉 윤 변호사 팀장 서연 교수 교수님',
    F4: '지영 직원 사장님 상담원 중개사 부동산 직원 린 은지 지수',
    F5: '마이 선생님 백 선생님 교사 간호사 상담사 사서 아내 호아 지은',
  },
  male: {
    M1: '민수 종업원 동생 아들 득 롱 가게 주인 식당 주인 미용사 지훈 성민',
    M2: '할아버지 사장님 경찰 교수 오 교수 부장 후이 주인 산림 감시원 행인',
    M3: '준호 박준호 기자 팀장 직원 최 대리 남편 선배 면접관 퐁',
    M4: '남 손자 학생 민 약사 데이비드 지호 민준',
    M5: '의사 수의사 선생님 김 선생님 박 선생님 아저씨 기사 버스 기사 양봉가 뚜언 현우 번역가',
  },
};

/** FNV-1a, 32 bits */
function hash(text: string, seed: number) {
  let h = seed;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  // the last characters would hardly reach the high bits without a final mix
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return (h ^ (h >>> 13)) >>> 0;
}

function castOne({ nameKo, gender }: Speaker): VoiceId {
  const cast = CAST[gender];
  const known = VOICES[gender].find((v) => ` ${cast[v]} `.includes(` ${nameKo} `));
  return known ?? VOICES[gender][hash(nameKo, 7) % 5];
}

/** A character keeps one voice everywhere, unless both people of a conversation would sound the same */
export function castDialogue(speakers: { A: Speaker; B: Speaker }): { A: VoiceId; B: VoiceId } {
  const A = castOne(speakers.A);
  const B = castOne(speakers.B);
  if (A !== B) return { A, B };
  const list = VOICES[speakers.B.gender];
  return { A, B: list[(list.indexOf(B) + 2) % 5] };
}

/** Listening questions of a lesson (`s2u5-e7`) go round the voices; the word quizzes use the word's own recording */
export function castExercise(id: string, gender: Gender = 'female'): VoiceId | undefined {
  const m = /^s(\d+)u(\d+)-e(\d+)$/.exec(id);
  return m ? VOICES[gender][(Number(m[1]) + Number(m[2]) + Number(m[3])) % 5] : undefined;
}

/** Words and examples: one voice per lesson, women and men in turn */
export function castLesson(n: number): { words: VoiceId; grammar: VoiceId } {
  const order: VoiceId[] = ['F2', 'M4', 'F5', 'M1', 'F1', 'M3', 'F4', 'M5', 'F3', 'M2'];
  return { words: order[n % 10], grammar: order[(n + 5) % 10] };
}

/** Word sets: a voice that suits the topic, another one for every set of it */
export const TOPIC_VOICES: Record<string, VoiceId[]> = {
  travel: ['M1', 'F2', 'M5'],
  food: ['F2', 'M1', 'F5'],
  shopping: ['F4', 'M4', 'F2'],
  health: ['F5', 'M5', 'F1'],
  home: ['F1', 'M5', 'F5'],
  people: ['M4', 'F5', 'F2'],
  leisure: ['F2', 'M4', 'M1'],
  nature: ['M5', 'F1', 'F3'],
  work: ['M3', 'F4', 'F3'],
  study: ['F5', 'M4', 'F1'],
  tech: ['M1', 'F4', 'M3'],
  society: ['F3', 'M2', 'M3'],
};

/** File of a recording. Without a voice it is the one recording of a word or an example, whoever reads it. */
export function recordingName(text: string, voice?: VoiceId) {
  const key = `${voice ?? ''}|${text.replace(/[[\]]/g, '').trim()}`;
  return [2166136261, 40503].map((seed) => hash(key, seed).toString(36).padStart(7, '0')).join('');
}
