import { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Trophy,
  Headphones,
  BookOpenCheck,
  Send,
  ListChecks,
  Undo2,
} from 'lucide-react';
import type { Exercise } from '../types';
import { SpeakButton } from './SpeakButton';
import { AudioService } from '../services/audio';
import { progressStore } from '../services/progress';

interface Answer {
  choice?: number;
  order?: number[]; // indices into shuffled word list
  match?: Record<number, number>; // ko index -> original vi index
}

function shuffle<T>(arr: T[], seed: string): T[] {
  const out = [...arr];
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    const j = Math.abs(h) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function isAnswered(ex: Exercise, a?: Answer): boolean {
  if (!a) return false;
  if (ex.type === 'listen-order') return (a.order?.length ?? 0) === ex.words.length;
  if (ex.type === 'match') return Object.keys(a.match ?? {}).length === ex.pairs.length;
  return a.choice !== undefined;
}

function isCorrect(ex: Exercise, a: Answer | undefined, words: { w: string }[]): boolean {
  if (!a) return false;
  if (ex.type === 'listen-order') {
    const built = (a.order ?? []).map((i) => words[i].w).join(' ');
    return built.trim() === ex.words.join(' ').trim();
  }
  if (ex.type === 'match') {
    const m = a.match ?? {};
    return ex.pairs.every((_, i) => m[i] === i);
  }
  return a.choice === ex.answer;
}

export function PracticeTab({
  exercises,
  unitId,
  onFinish,
}: {
  exercises: Exercise[];
  unitId: string;
  onFinish?: () => void;
}) {
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [submitted, setSubmitted] = useState(false);
  const [view, setView] = useState<'quiz' | 'summary'>('quiz');
  const [matchSel, setMatchSel] = useState<number | null>(null);

  // Deterministic shuffles per exercise
  const shuffled = useMemo(
    () =>
      exercises.map((ex) => ({
        words: ex.type === 'listen-order' ? shuffle(ex.words.map((w, i) => ({ w, orig: i })), ex.id) : [],
        right: ex.type === 'match' ? shuffle(ex.pairs.map((p, i) => ({ vi: p.vi, orig: i })), ex.id) : [],
      })),
    [exercises],
  );

  const results = useMemo(
    () => exercises.map((ex, i) => isCorrect(ex, answers[i], shuffled[i].words)),
    [exercises, answers, shuffled],
  );
  const correctCount = results.filter(Boolean).length;
  const score = Math.round((correctCount / exercises.length) * 100);
  const answeredCount = exercises.filter((ex, i) => isAnswered(ex, answers[i])).length;

  const ex = exercises[idx];
  const ans = answers[idx] ?? {};
  const sh = shuffled[idx];

  const setAns = (patch: Partial<Answer>) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [idx]: { ...prev[idx], ...patch } }));
  };

  const goTo = (i: number) => {
    AudioService.stop();
    setMatchSel(null);
    setIdx(Math.max(0, Math.min(exercises.length - 1, i)));
    setView('quiz');
  };

  const submit = () => {
    const missing = exercises.length - answeredCount;
    if (missing > 0 && !window.confirm(`Bạn còn ${missing} câu chưa trả lời. Vẫn nộp bài?`)) return;
    AudioService.stop();
    setSubmitted(true);
    setView('summary');
    progressStore.completeUnit(unitId, score);
    if (score >= 60) {
      try {
        void confetti({ particleCount: 100, spread: 75, origin: { y: 0.6 } });
      } catch {
        /* ignore */
      }
    }
  };

  const restart = () => {
    AudioService.stop();
    setAnswers({});
    setSubmitted(false);
    setView('quiz');
    setIdx(0);
    setMatchSel(null);
  };

  // ---------------- Summary after submission ----------------
  if (submitted && view === 'summary') {
    const passed = score >= 60;
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="bg-white rounded-3xl border border-slate-200 p-7 text-center shadow-sm animate-pop">
          <div
            className={`w-16 h-16 rounded-3xl mx-auto flex items-center justify-center mb-3 ${
              passed ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-500'
            }`}
          >
            <Trophy className="w-8 h-8" />
          </div>
          <h3 className="text-2xl font-extrabold text-slate-900">
            {passed ? 'Hoàn thành bài học! 🎉' : 'Cố lên! Hãy làm lại để đạt từ 60% nhé'}
          </h3>
          <p className="text-sm text-slate-600 mt-1">
            Đúng <b>{correctCount}</b> / {exercises.length} câu • Điểm: <b className="text-brand-600">{score}%</b>
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-5">
            <button
              onClick={restart}
              className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 font-semibold text-sm inline-flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" /> Làm lại
            </button>
            {onFinish && (
              <button
                onClick={onFinish}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm"
              >
                Về trang chính
              </button>
            )}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-sm">
          <div className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
            <ListChecks className="w-4 h-4" /> Kết quả từng câu – bấm để xem đáp án & giải thích
          </div>
          <div className="space-y-2">
            {exercises.map((e, i) => (
              <button
                key={e.id}
                onClick={() => goTo(i)}
                className={`w-full text-left p-3 rounded-2xl border flex items-center gap-3 transition hover:shadow-sm ${
                  results[i] ? 'bg-emerald-50/60 border-emerald-200' : 'bg-rose-50/60 border-rose-200'
                }`}
              >
                {results[i] ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                )}
                <span className="text-xs font-bold text-slate-500 w-12 shrink-0">Câu {i + 1}</span>
                <span className="text-sm text-slate-800 truncate flex-1">{e.prompt}</span>
                {!isAnswered(e, answers[i]) && (
                  <span className="text-[11px] font-semibold text-slate-400 shrink-0">Bỏ trống</span>
                )}
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const correctHere = results[idx];

  return (
    <div className="max-w-2xl mx-auto">
      {/* Question navigator */}
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {exercises.map((e, i) => {
          const answered = isAnswered(e, answers[i]);
          let cls = 'bg-white border-slate-200 text-slate-500 hover:border-brand-300';
          if (submitted) cls = results[i] ? 'bg-emerald-500 border-emerald-500 text-white' : 'bg-rose-500 border-rose-500 text-white';
          else if (answered) cls = 'bg-brand-100 border-brand-200 text-brand-800';
          return (
            <button
              key={e.id}
              onClick={() => goTo(i)}
              className={`w-9 h-9 rounded-xl border text-xs font-bold transition ${cls} ${
                i === idx ? 'ring-2 ring-offset-1 ring-slate-900' : ''
              }`}
            >
              {i + 1}
            </button>
          );
        })}
        {submitted && (
          <button
            onClick={() => setView('summary')}
            className="ml-auto px-3 h-9 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ListChecks className="w-4 h-4" /> Bảng kết quả
          </button>
        )}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-sm space-y-5">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold">
          {ex.skill === 'listening' ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700">
              <Headphones className="w-3.5 h-3.5" /> Nghe
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-700">
              <BookOpenCheck className="w-3.5 h-3.5" /> Đọc
            </span>
          )}
          <span className="text-slate-500">
            Câu {idx + 1} / {exercises.length}
          </span>
        </div>

        <div className="text-sm font-bold text-slate-600">{ex.prompt}</div>

        {/* Fill in the blank */}
        {ex.type === 'fill' && (
          <>
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="font-ko text-xl sm:text-2xl font-bold text-slate-900">{ex.sentence}</div>
              {ex.sentenceVi && <div className="text-xs sm:text-sm text-slate-500 mt-1">{ex.sentenceVi}</div>}
            </div>
            <OptionGrid options={ex.options} choice={ans.choice} answer={ex.answer} submitted={submitted} onSelect={(c) => setAns({ choice: c })} />
          </>
        )}

        {/* Reading comprehension */}
        {ex.type === 'reading' && (
          <>
            <div className="p-5 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-2">
              <p className="font-ko text-base sm:text-lg font-medium text-slate-900 leading-relaxed whitespace-pre-line">
                {ex.passage}
              </p>
              {submitted && ex.passageVi && (
                <p className="text-xs text-slate-600 pt-2 border-t border-amber-200/70">{ex.passageVi}</p>
              )}
            </div>
            <div className="font-bold text-slate-900 text-base">❓ {ex.question}</div>
            <OptionGrid options={ex.options} choice={ans.choice} answer={ex.answer} submitted={submitted} onSelect={(c) => setAns({ choice: c })} />
          </>
        )}

        {/* Listen & choose */}
        {ex.type === 'listen-choice' && (
          <>
            <div className="p-6 rounded-2xl bg-gradient-to-br from-brand-50 to-indigo-50 border border-brand-100 flex flex-col items-center text-center gap-3">
              <SpeakButton text={ex.audio} id={`lc:${ex.id}`} voice={ex.voice} size="lg" label="Bấm để nghe" showSpeedToggle />
              {submitted && <div className="font-ko text-lg font-bold text-brand-800">{ex.audio}</div>}
            </div>
            <OptionGrid options={ex.options} choice={ans.choice} answer={ex.answer} submitted={submitted} onSelect={(c) => setAns({ choice: c })} />
          </>
        )}

        {/* Listen & order */}
        {ex.type === 'listen-order' && (
          <>
            <div className="p-5 rounded-2xl bg-gradient-to-br from-brand-50 to-indigo-50 border border-brand-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-slate-600">
                Nghĩa gợi ý: <b className="text-slate-900">“{ex.translation}”</b>
              </div>
              <SpeakButton text={ex.audio} id={`lo:${ex.id}`} voice={ex.voice} size="md" label="Nghe câu" showSpeedToggle />
            </div>

            <div
              className={`min-h-[64px] p-3.5 rounded-2xl border-2 border-dashed flex flex-wrap items-center gap-2 ${
                submitted ? (correctHere ? 'border-emerald-300 bg-emerald-50/50' : 'border-rose-300 bg-rose-50/50') : 'border-slate-300 bg-slate-50'
              }`}
            >
              {(ans.order ?? []).length === 0 ? (
                <span className="text-xs text-slate-400">
                  {submitted ? 'Bạn chưa sắp xếp câu này.' : 'Bấm các từ bên dưới theo đúng thứ tự bạn nghe được…'}
                </span>
              ) : (
                (ans.order ?? []).map((sIdx, pos) => (
                  <button
                    key={pos}
                    disabled={submitted}
                    onClick={() => setAns({ order: (ans.order ?? []).filter((_, i) => i !== pos) })}
                    className="font-ko px-3.5 py-2 rounded-xl bg-brand-600 text-white font-bold text-base shadow-sm hover:bg-brand-700 transition disabled:hover:bg-brand-600"
                  >
                    {sh.words[sIdx].w}
                  </button>
                ))
              )}
              {!submitted && (ans.order ?? []).length > 0 && (
                <button
                  onClick={() => setAns({ order: [] })}
                  className="ml-auto p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white"
                  title="Xóa hết"
                >
                  <Undo2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {!submitted && (
              <div className="flex flex-wrap gap-2">
                {sh.words.map((item, sIdx) => {
                  const used = (ans.order ?? []).includes(sIdx);
                  return (
                    <button
                      key={sIdx}
                      disabled={used}
                      onClick={() => setAns({ order: [...(ans.order ?? []), sIdx] })}
                      className={`font-ko px-4 py-2.5 rounded-xl font-bold text-base border transition ${
                        used
                          ? 'bg-slate-100 border-slate-200 text-slate-300 cursor-not-allowed'
                          : 'bg-white border-slate-200 text-slate-900 hover:border-brand-400 hover:bg-brand-50'
                      }`}
                    >
                      {item.w}
                    </button>
                  );
                })}
              </div>
            )}

            {submitted && !correctHere && (
              <div className="font-ko text-sm font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
                Đáp án đúng: {ex.words.join(' ')}
              </div>
            )}
          </>
        )}

        {/* Match pairs */}
        {ex.type === 'match' && (
          <MatchBoard
            pairs={ex.pairs}
            right={sh.right}
            match={ans.match ?? {}}
            submitted={submitted}
            selected={matchSel}
            onSelectKo={(i) => setMatchSel((s) => (s === i ? null : i))}
            onPick={(koIdx, viOrig) => {
              const next = { ...(ans.match ?? {}) };
              for (const k of Object.keys(next)) if (next[Number(k)] === viOrig) delete next[Number(k)];
              next[koIdx] = viOrig;
              setAns({ match: next });
              setMatchSel(null);
            }}
            onUnpair={(koIdx) => {
              const next = { ...(ans.match ?? {}) };
              delete next[koIdx];
              setAns({ match: next });
            }}
          />
        )}

        {/* Result + explanation (only after submit) */}
        {submitted && (
          <div
            className={`p-4 rounded-2xl border flex items-start gap-3 ${
              correctHere ? 'bg-emerald-50 border-emerald-200 text-emerald-950' : 'bg-rose-50 border-rose-200 text-rose-950'
            }`}
          >
            {correctHere ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="text-sm">
              <div className="font-bold">
                {correctHere ? 'Chính xác!' : isAnswered(ex, answers[idx]) ? 'Chưa đúng' : 'Bạn đã bỏ trống câu này'}
              </div>
              <div className="text-xs sm:text-sm mt-1 leading-relaxed opacity-90">{ex.explanation}</div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="pt-2 flex items-center justify-between gap-3">
          <button
            disabled={idx === 0}
            onClick={() => goTo(idx - 1)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40 font-semibold text-sm inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Câu trước
          </button>

          {!submitted && (
            <span className="hidden sm:inline text-xs text-slate-400">
              Đã trả lời {answeredCount}/{exercises.length}
            </span>
          )}

          {idx < exercises.length - 1 ? (
            <button
              onClick={() => goTo(idx + 1)}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm inline-flex items-center gap-1.5"
            >
              Câu sau <ArrowRight className="w-4 h-4" />
            </button>
          ) : submitted ? (
            <button
              onClick={() => setView('summary')}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm inline-flex items-center gap-1.5"
            >
              <ListChecks className="w-4 h-4" /> Bảng kết quả
            </button>
          ) : (
            <button
              onClick={submit}
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm inline-flex items-center gap-1.5 shadow-lg shadow-brand-500/20"
            >
              <Send className="w-4 h-4" /> Nộp bài
            </button>
          )}
        </div>
      </div>

      {!submitted && idx < exercises.length - 1 && (
        <div className="mt-4 text-center">
          <button onClick={submit} className="text-xs font-semibold text-brand-700 hover:underline">
            Nộp bài ngay ({answeredCount}/{exercises.length} câu đã trả lời)
          </button>
        </div>
      )}
    </div>
  );
}

function OptionGrid({
  options,
  choice,
  answer,
  submitted,
  onSelect,
}: {
  options: string[];
  choice: number | undefined;
  answer: number;
  submitted: boolean;
  onSelect: (i: number) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {options.map((opt, i) => {
        const selected = choice === i;
        const isAnswer = i === answer;
        let style = 'bg-white border-slate-200 hover:border-brand-300 text-slate-900';
        if (!submitted && selected) style = 'bg-brand-50 border-brand-500 text-brand-900 ring-2 ring-brand-200';
        else if (submitted) {
          if (isAnswer) style = 'bg-emerald-50 border-emerald-500 text-emerald-950';
          else if (selected) style = 'bg-rose-50 border-rose-400 text-rose-900';
          else style = 'bg-slate-50 border-slate-200 text-slate-400';
        }
        return (
          <button
            key={i}
            disabled={submitted}
            onClick={() => onSelect(i)}
            className={`p-4 rounded-2xl border-2 text-left font-ko font-semibold text-base transition flex items-center justify-between gap-2 ${style}`}
          >
            <span>{opt}</span>
            {submitted && isAnswer && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
            {submitted && selected && !isAnswer && <XCircle className="w-5 h-5 text-rose-500 shrink-0" />}
          </button>
        );
      })}
    </div>
  );
}

function MatchBoard({
  pairs,
  right,
  match,
  submitted,
  selected,
  onSelectKo,
  onPick,
  onUnpair,
}: {
  pairs: { ko: string; vi: string }[];
  right: { vi: string; orig: number }[];
  match: Record<number, number>;
  submitted: boolean;
  selected: number | null;
  onSelectKo: (i: number) => void;
  onPick: (koIdx: number, viOrig: number) => void;
  onUnpair: (koIdx: number) => void;
}) {
  const koOfVi = (viOrig: number) => {
    const k = Object.keys(match).find((key) => match[Number(key)] === viOrig);
    return k === undefined ? null : Number(k);
  };

  if (submitted) {
    return (
      <div className="space-y-2">
        {pairs.map((p, i) => {
          const picked = match[i];
          const ok = picked === i;
          return (
            <div
              key={i}
              className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 ${
                ok ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'
              }`}
            >
              <span className="font-ko font-bold text-slate-900 sm:w-2/5">{p.ko}</span>
              <span className="text-sm flex-1">
                {picked !== undefined ? (
                  <span className={ok ? 'text-emerald-800 font-semibold' : 'text-rose-700 line-through'}>{pairs[picked].vi}</span>
                ) : (
                  <span className="text-slate-400">(chưa nối)</span>
                )}
                {!ok && <span className="block text-emerald-800 font-semibold">✓ {p.vi}</span>}
              </span>
              {ok ? <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" /> : <XCircle className="w-5 h-5 text-rose-500 shrink-0" />}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="space-y-2">
        <div className="text-xs font-bold uppercase text-slate-400 px-1">Tiếng Hàn – chọn 1 mục</div>
        {pairs.map((p, i) => {
          const paired = match[i] !== undefined;
          const active = selected === i;
          return (
            <button
              key={i}
              onClick={() => onSelectKo(i)}
              className={`w-full text-left p-3.5 rounded-2xl border font-ko font-bold text-base transition flex items-center gap-2 ${
                active
                  ? 'bg-brand-600 border-brand-600 text-white shadow-md'
                  : paired
                    ? 'bg-brand-50 border-brand-200 text-slate-900'
                    : 'bg-white border-slate-200 hover:border-brand-300 text-slate-900'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-lg text-xs flex items-center justify-center shrink-0 ${
                  active ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {i + 1}
              </span>
              <span className="flex-1">{p.ko}</span>
              {paired && !active && (
                <span
                  role="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUnpair(i);
                  }}
                  className="text-[11px] font-sans font-semibold text-slate-400 hover:text-rose-600"
                >
                  Bỏ nối
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="space-y-2">
        <div className="text-xs font-bold uppercase text-slate-400 px-1">Nghĩa tiếng Việt – chọn nghĩa tương ứng</div>
        {right.map((r) => {
          const k = koOfVi(r.orig);
          return (
            <button
              key={r.orig}
              disabled={selected === null}
              onClick={() => selected !== null && onPick(selected, r.orig)}
              className={`w-full text-left p-3.5 rounded-2xl border text-sm font-semibold transition flex items-center gap-2 ${
                k !== null ? 'bg-brand-50 border-brand-200 text-slate-900' : 'bg-white border-slate-200 text-slate-800'
              } ${selected !== null ? 'hover:border-brand-400 cursor-pointer' : 'cursor-default'}`}
            >
              <span
                className={`w-6 h-6 rounded-lg text-xs flex items-center justify-center shrink-0 ${
                  k !== null ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-300'
                }`}
              >
                {k !== null ? k + 1 : '–'}
              </span>
              <span>{r.vi}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
