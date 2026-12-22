import type { Collection } from './shared/collections';
import type { Reviews } from './shared/reviews';

// ===== Curriculum types =====

export type Voice = 'female' | 'male';

export interface Vocab {
  /** Hangul */
  ko: string;
  /** Vietnamese meaning */
  vi: string;
  /** Romanization (Revised Romanization); empty for the words of topics */
  roman: string;
  /** Pronunciation note / sound change, e.g. "[함니다] – biến âm mũi hóa" */
  note?: string;
  /** Short Korean example sentence, the word in [brackets] */
  example: string;
  /** Vietnamese translation of example */
  exampleVi: string;
}

export interface GrammarRule {
  /** e.g. "Danh từ có patchim" / "Động từ có nguyên âm ㅏ/ㅗ" */
  condition: string;
  /** e.g. "N + 이에요" */
  form: string;
  /** e.g. "학생 → 학생이에요" */
  sample: string;
}

export interface GrammarPoint {
  /** e.g. "N + 입니다 / 입니까?" */
  pattern: string;
  /** Short Vietnamese meaning, e.g. "Là ... (trang trọng)" */
  meaning: string;
  /** Clear Vietnamese explanation (Tiếng Hàn Tổng Hợp style) */
  explanation: string;
  rules: GrammarRule[];
  /** Common mistakes (Vietnamese) */
  mistakes: string[];
  /** `ko` has the grammar in [brackets] */
  examples: { ko: string; vi: string }[];
}

export interface DialogueLine {
  speaker: 'A' | 'B';
  ko: string;
  vi: string;
}

export interface Dialogue {
  title: string;
  /** Situation description in Vietnamese */
  context: string;
  speakers: {
    A: { name: string; nameKo: string; gender: Voice };
    B: { name: string; nameKo: string; gender: Voice };
  };
  lines: DialogueLine[];
}

interface ExerciseBase {
  id: string;
  /** Vietnamese explanation shown after answering */
  explanation: string;
  /** Set on a retry: options, chips and meanings are laid out anew for it */
  layout?: number;
}

/** Reading: choose word/particle/ending to fill the blank (use "___" in sentence) */
export interface FillBlankExercise extends ExerciseBase {
  type: 'fill';
  prompt: string;
  sentence: string;
  sentenceVi?: string;
  options: string[];
  answer: number;
}

/** Reading: match Korean sentences/words with Vietnamese meaning */
export interface MatchExercise extends ExerciseBase {
  type: 'match';
  prompt: string;
  pairs: { ko: string; vi: string }[];
}

/** Reading comprehension: short passage/message (3-5 sentences) + question */
export interface ReadingExercise extends ExerciseBase {
  type: 'reading';
  prompt: string;
  passage: string;
  passageVi?: string;
  question: string;
  options: string[];
  answer: number;
}

/** Listening: hear word/sentence (via TTS) and choose the correct option */
export interface ListenChoiceExercise extends ExerciseBase {
  type: 'listen-choice';
  prompt: string;
  audio: string;
  voice?: Voice;
  options: string[];
  answer: number;
}

/** Listening: hear sentence and arrange given word chips in correct order */
export interface ListenOrderExercise extends ExerciseBase {
  type: 'listen-order';
  prompt: string;
  audio: string;
  voice?: Voice;
  /** Chunks in correct order; joined with a space they must equal `audio` (without final punctuation differences) */
  words: string[];
  translation: string;
}

/** Writing: see the meaning, type the Korean word (made for word quizzes, not written in lesson files) */
export interface WriteExercise extends ExerciseBase {
  type: 'write';
  prompt: string;
  /** What is shown: the Vietnamese meaning */
  question: string;
  /** The Korean to type; spaces and punctuation do not count */
  answer: string;
}

export type Exercise = FillBlankExercise | MatchExercise | ReadingExercise | ListenChoiceExercise | ListenOrderExercise | WriteExercise;

/** Titles and place of a lesson, known without downloading it (data/curriculum.ts) */
export interface UnitOutline {
  /** e.g. "s1-u1" */
  id: string;
  level: number;
  /** Position inside the level, 1-20 */
  number: number;
  title: string;
  titleKo: string;
  /** Grammar taught, shown in search */
  description: string;
}

/** What a lesson file in data/units holds */
export interface UnitContent {
  vocab: Vocab[];
  grammar: GrammarPoint[];
  dialogue: Dialogue;
  exercises: Exercise[];
}

export type Unit = UnitOutline & UnitContent;

export interface Level {
  id: number;
  name: string;
  nameKo: string;
  description: string;
  units: UnitOutline[];
}

// ===== Progress types =====

export interface UnitProgress {
  unit_id: string;
  completed: boolean;
  best_score: number; // 0..100
}

export interface ProgressState {
  username: string | null;
  streak: number;
  last_active_date: string | null; // YYYY-MM-DD
  activity: string[]; // all YYYY-MM-DD active dates (full multi-year history)
  /** Lessons (s1-u3), level exams (s1-exam), dictations (dictation-1-3) and word sets (t1-travel-2) */
  units: Record<string, UnitProgress>;
  collections: Collection[];
  /** Spaced review of words, see shared/reviews.ts */
  reviews: Reviews;
  lastSyncedAt: string | null;
}
