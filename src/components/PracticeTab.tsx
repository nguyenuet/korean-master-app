import { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, ArrowRight, Bookmark, ChevronRight, RotateCcw, Undo2 } from 'lucide-react';
import type { Exercise } from '../types';
import { Mark, MatchBoard, OptionGrid } from './PracticeParts';
import { SaveButton } from './SaveButton';
import { SpeakButton } from './SpeakButton';
import { AudioService } from '../services/audio';
import { exerciseKey, outlineOf, saveUi } from '../services/collections';

export interface Answer {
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

const sourceOf = (ex: Exercise) => {
  const u = outlineOf(exerciseKey(ex.id));
  return u ? `Bài ${u.number}: ${u.title}` : '';
};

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

interface Action {
  label: string;
  run: () => void;
}

/** A set of questions answered freely and marked only when handed in: a lesson, a level exam or a collection */
export function PracticeTab({
  exercises,
  initialAnswers = {},
  onAnswers,
  onSubmit,
  texts,
  showSource,
  restart: newRound,
  back,
  next,
}: {
  exercises: Exercise[];
  initialAnswers?: Record<number, Answer>;
  onAnswers?: (answers: Record<number, Answer>) => void;
  onSubmit: (score: number) => void;
  /** Result headings, and the line shown below a failed one */
  texts: { pass: string; fail: string; need: string };
  /** Name the lesson each question comes from, once handed in */
  showSource?: boolean;
  /** Replaces starting the same questions over */
  restart?: Action;
  back: Action;
  next?: Action;
}) {
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Answer>>(initialAnswers);
  const [submitted, setSubmitted] = useState(false);
  const [view, setView] = useState<'quiz' | 'summary'>('quiz');
  const [matchSel, setMatchSel] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!submitted) onAnswers?.(answers);
  }, [answers]);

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
    setConfirming(false);
    setIdx(Math.max(0, Math.min(exercises.length - 1, i)));
    setView('quiz');
  };

  const submit = () => {
    if (answeredCount < exercises.length && !confirming) {
      setConfirming(true);
      return;
    }
    setConfirming(false);
    AudioService.stop();
    setSubmitted(true);
    setView('summary');
    onSubmit(score);
    if (score >= 60) {
      try {
        void confetti({ particleCount: 100, spread: 75, origin: { y: 0.6 }, colors: ['#f4623a', '#ffc23d', '#2f5bea', '#1c9a74', '#f59cba'], disableForReducedMotion: true });
      } catch {
        /* ignore */
      }
    }
  };

  const restart = () => {
    AudioService.stop();
    if (newRound) return newRound.run();
    setAnswers({});
    setSubmitted(false);
    setView('quiz');
    setIdx(0);
    setMatchSel(null);
  };

  // Keyboard: arrows move between questions, 1-4 pick an option
  useEffect(() => {
    if (view === 'summary') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, [role=dialog]')) return;
      if (e.key === 'ArrowRight') goTo(idx + 1);
      else if (e.key === 'ArrowLeft') goTo(idx - 1);
      else if ('options' in ex && ex.options[Number(e.key) - 1] !== undefined) setAns({ choice: Number(e.key) - 1 });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ---------------- Summary after submission ----------------
  if (submitted && view === 'summary') {
    const passed = score >= 60;
    const wrong = exercises.filter((_, i) => !results[i]);
    return (
      <div className="animate-pop">
        <div className={`rounded-[28px] px-6 py-10 text-center ${passed ? 'bg-accent-soft' : 'bg-canvas'}`}>
          <p className={'text-7xl font-extrabold tabular-nums tracking-tight'}>
            {correctCount}/{exercises.length}
          </p>
          <h2 className="mt-3 text-2xl font-extrabold">{passed ? texts.pass : texts.fail}</h2>
          <p className="mt-1 text-sm text-ink-mute">
            {correctCount === exercises.length
              ? 'Đúng hết tất cả.'
              : passed
                ? 'Bấm vào câu sai để xem đáp án và giải thích.'
                : texts.need}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <button onClick={restart} className={passed ? 'btn-quiet' : 'btn-primary'}>
              <RotateCcw className="h-4 w-4" /> {newRound?.label ?? 'Làm lại'}
            </button>
            {passed && next ? (
              <button onClick={next.run} className="btn-primary">
                {next.label} <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button onClick={back.run} className="btn-quiet">
                {back.label}
              </button>
            )}
          </div>
        </div>

        {wrong.length > 0 && (
          <div className="mt-4 flex justify-end">
            <button
              onClick={() => saveUi.pick(wrong.map((e) => exerciseKey(e.id)))}
              className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold text-accent-text hover:text-ink"
            >
              <Bookmark className="h-5 w-5" /> Lưu {wrong.length} câu sai để ôn lại
            </button>
          </div>
        )}

        <ul className="mt-2 divide-y divide-line border-y border-line">
          {exercises.map((e, i) => (
            <li key={e.id}>
              <button
                onClick={() => goTo(i)}
                className="flex min-h-[56px] w-full items-center gap-3 px-2 text-left transition-colors hover:bg-canvas"
              >
                <Mark ok={results[i]} />
                <span className="w-14 shrink-0 text-sm font-semibold">Câu {i + 1}</span>
                <span className="flex-1 truncate text-sm text-ink-mute">{showSource ? sourceOf(e) : isAnswered(e, answers[i]) ? e.prompt : 'Bỏ trống'}</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-mute" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const correctHere = results[idx];
  const last = idx === exercises.length - 1;
  const order = ans.order ?? [];

  return (
    <div>
      {/* Question navigator */}
      <nav className="grid grid-cols-10 gap-1 sm:gap-1.5" aria-label="Chọn câu hỏi">
        {exercises.map((e, i) => {
          let bar = 'bg-ink/10';
          if (submitted) bar = results[i] ? 'bg-good' : 'bg-bad';
          else if (isAnswered(e, answers[i])) bar = 'bg-accent';
          return (
            <button
              key={e.id}
              onClick={() => goTo(i)}
              aria-label={`Câu ${i + 1}`}
              aria-current={i === idx ? 'step' : undefined}
              className={`flex min-h-[44px] flex-col items-center justify-end gap-1.5 rounded-lg pb-1 text-sm tabular-nums ${
                i === idx ? 'font-bold text-ink' : 'text-ink-mute hover:text-ink'
              }`}
            >
              {i + 1}
              <span className="flex h-2 w-full items-end">
                <span className={`w-full rounded-full ${bar} ${i === idx ? 'h-2' : 'h-1'}`} />
              </span>
            </button>
          );
        })}
      </nav>

      <div className="mt-7 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <p className="pt-2 text-lg font-bold">{ex.prompt}</p>
          <SaveButton itemKey={exerciseKey(ex.id)} label />
        </div>

        {ex.type === 'fill' && (
          <>
            <div>
              <p className="font-ko text-2xl font-semibold leading-relaxed sm:text-[28px]">
                {ex.sentence.split('___').map((part, i) => (
                  <span key={i}>
                    {i > 0 && (
                      <span
                        className={`mx-0.5 inline-block min-w-[4rem] border-b-2 px-1 text-center ${
                          ans.choice === undefined ? 'border-ink/25' : 'border-accent text-accent-text'
                        }`}
                      >
                        {ans.choice === undefined ? '\u00a0' : ex.options[ans.choice]}
                      </span>
                    )}
                    {part}
                  </span>
                ))}
              </p>
              {ex.sentenceVi && <p className="mt-2 text-base text-ink-mute">{ex.sentenceVi}</p>}
            </div>
            <OptionGrid options={ex.options} choice={ans.choice} answer={ex.answer} submitted={submitted} onSelect={(c) => setAns({ choice: c })} />
          </>
        )}

        {ex.type === 'reading' && (
          <>
            <div className="rounded-3xl bg-canvas p-5 sm:p-7">
              <p className="whitespace-pre-line font-ko text-lg leading-loose">{ex.passage}</p>
              {submitted && ex.passageVi && (
                <p className="mt-3 border-t border-line pt-3 text-sm leading-relaxed text-ink-soft">{ex.passageVi}</p>
              )}
            </div>
            <p className="text-lg font-semibold">{ex.question}</p>
            <OptionGrid options={ex.options} choice={ans.choice} answer={ex.answer} submitted={submitted} onSelect={(c) => setAns({ choice: c })} />
          </>
        )}

        {ex.type === 'listen-choice' && (
          <>
            <div className="flex flex-col items-center gap-3 rounded-3xl bg-canvas px-4 py-12 text-center">
              <SpeakButton text={ex.audio} id={`lc:${ex.id}`} voice={ex.voice} label="Nghe" />
              {submitted && <p className="font-ko text-lg font-semibold">{ex.audio}</p>}
            </div>
            <OptionGrid options={ex.options} choice={ans.choice} answer={ex.answer} submitted={submitted} onSelect={(c) => setAns({ choice: c })} />
          </>
        )}

        {ex.type === 'listen-order' && (
          <>
            <div className="flex flex-col items-center gap-3 rounded-3xl bg-canvas px-4 py-8 text-center">
              <SpeakButton text={ex.audio} id={`lo:${ex.id}`} voice={ex.voice} label="Nghe" />
              <p className="text-base text-ink-soft">{ex.translation}</p>
            </div>

            <div className="flex min-h-[60px] flex-wrap items-center gap-2 border-b-2 border-ink/15 pb-3">
              {order.length === 0 && (
                <span className="text-sm text-ink-mute">
                  {submitted ? 'Bạn chưa xếp câu này.' : 'Bấm các từ bên dưới theo thứ tự nghe được.'}
                </span>
              )}
              {order.map((sIdx, pos) => (
                <button
                  key={pos}
                  disabled={submitted}
                  onClick={() => setAns({ order: order.filter((_, i) => i !== pos) })}
                  className="min-h-[44px] rounded-2xl bg-accent px-4 font-ko text-lg font-medium text-white"
                >
                  {sh.words[sIdx].w}
                </button>
              ))}
              {!submitted && order.length > 0 && (
                <button
                  onClick={() => setAns({ order: [] })}
                  className="ml-auto grid h-11 w-11 place-items-center rounded-full text-ink-mute hover:bg-ink/5"
                  aria-label="Xếp lại từ đầu"
                >
                  <Undo2 className="h-5 w-5" />
                </button>
              )}
            </div>

            {!submitted && (
              <div className="flex flex-wrap gap-2">
                {sh.words.map((item, sIdx) => {
                  const used = order.includes(sIdx);
                  return (
                    <button
                      key={sIdx}
                      disabled={used}
                      onClick={() => setAns({ order: [...order, sIdx] })}
                      className={`min-h-[44px] rounded-2xl border-2 px-4 font-ko text-lg font-medium transition-colors ${
                        used ? 'border-line bg-canvas text-transparent' : 'border-line bg-white hover:border-ink/30'
                      }`}
                    >
                      {item.w}
                    </button>
                  );
                })}
              </div>
            )}

            {submitted && !correctHere && (
              <p className="text-base">
                Đáp án: <span className="font-ko font-semibold text-good">{ex.words.join(' ')}</span>
              </p>
            )}
          </>
        )}

        {ex.type === 'match' && (
          <MatchBoard
            pairs={ex.pairs}
            right={sh.right}
            match={ans.match ?? {}}
            submitted={submitted}
            selected={matchSel}
            onSelectKo={(i) => {
              // Tapping a joined word again frees it
              if (ans.match?.[i] !== undefined) {
                const next = { ...ans.match };
                delete next[i];
                setAns({ match: next });
              }
              setMatchSel((s) => (s === i ? null : i));
            }}
            onPick={(koIdx, viOrig) => {
              const next = { ...(ans.match ?? {}) };
              for (const k of Object.keys(next)) if (next[Number(k)] === viOrig) delete next[Number(k)];
              next[koIdx] = viOrig;
              setAns({ match: next });
              setMatchSel(null);
            }}
          />
        )}

        {submitted && (
          <div className={`flex gap-3 rounded-3xl p-5 ${correctHere ? 'bg-good-soft' : 'bg-bad-soft'}`}>
            <Mark ok={correctHere} />
            <div>
              <p className="font-semibold">
                {correctHere ? 'Đúng rồi' : isAnswered(ex, answers[idx]) ? 'Chưa đúng' : 'Bạn bỏ trống câu này'}
              </p>
              <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">{ex.explanation}</p>
              {showSource && <p className="mt-2 text-sm font-semibold text-ink-mute">{sourceOf(ex)}</p>}
            </div>
          </div>
        )}
      </div>

      {confirming && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-accent-soft p-4 pl-6">
          <p className="text-sm font-medium">Còn {exercises.length - answeredCount} câu chưa trả lời. Vẫn nộp bài?</p>
          <div className="flex gap-2">
            <button onClick={() => setConfirming(false)} className="btn-quiet">
              Làm tiếp
            </button>
            <button onClick={submit} className="btn-primary">
              Vẫn nộp
            </button>
          </div>
        </div>
      )}

      <div className="sticky bottom-0 mt-8 flex items-center justify-between gap-3 border-t border-line bg-white py-3">
        <button disabled={idx === 0} onClick={() => goTo(idx - 1)} className="btn-quiet">
          <ArrowLeft className="h-4 w-4" /> Câu trước
        </button>
        {!last && (
          <button
            onClick={submitted ? () => setView('summary') : submit}
            className="min-h-[44px] whitespace-nowrap px-1 text-[15px] font-semibold text-ink-soft hover:text-ink"
          >
            {submitted ? 'Kết quả' : 'Nộp bài'}
          </button>
        )}
        {!last ? (
          <button onClick={() => goTo(idx + 1)} className="btn-primary">
            Câu sau <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button onClick={submitted ? () => setView('summary') : submit} className="btn-primary">
            {submitted ? 'Xem kết quả' : 'Nộp bài'}
          </button>
        )}
      </div>
    </div>
  );
}
