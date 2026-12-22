import { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { isAnswered, isCorrect, lessonPassed, percent, relaid, type Answer } from '../../lib/grading';
import { AudioService } from '../../services/audio';
import { exerciseKey, sourceOf } from '../../services/collections';
import type { Exercise } from '../../types';
import { SaveButton } from '../collections/SaveButton';
import { Mark } from './Mark';
import { Question } from './Question';
import { Result, type Action, type ResultTexts } from './Result';

const celebrate = () =>
  void confetti({
    particleCount: 100,
    spread: 75,
    origin: { y: 0.6 },
    colors: ['#f4623a', '#ffc23d', '#2f5bea', '#1c9a74', '#f59cba'],
    disableForReducedMotion: true,
  });

/** A set of questions answered freely and marked only when handed in: a lesson, a level exam or a collection */
export function Practice({
  exercises: all,
  initialAnswers = {},
  onAnswers,
  onSubmit,
  texts,
  isPass = lessonPassed,
  showSource,
  savable = true,
  restart: newRound,
  back,
  next,
}: {
  exercises: Exercise[];
  initialAnswers?: Record<number, Answer>;
  onAnswers?: (answers: Record<number, Answer>) => void;
  onSubmit: (score: number, passed: boolean) => void;
  texts: ResultTexts;
  /** Whether a score in percent passes */
  isPass?: (score: number) => boolean;
  /** Name the lesson each question comes from, once handed in */
  showSource?: boolean;
  /** Offer to keep questions in a collection; only questions of a lesson can be kept */
  savable?: boolean;
  /** Replaces starting the same questions over */
  restart?: Action;
  back: Action;
  next?: Action;
}) {
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Answer>>(initialAnswers);
  const [submitted, setSubmitted] = useState(false);
  const [view, setView] = useState<'quiz' | 'summary'>('quiz');
  const [confirming, setConfirming] = useState(false);
  /** Every retry lays the options out anew; `only` keeps the questions answered wrongly last time */
  const [round, setRound] = useState<{ no: number; only: number[] | null }>({ no: 0, only: null });
  const exercises = useMemo(() => {
    const list = round.only ? round.only.map((i) => all[i]) : all;
    return round.no ? list.map((e) => relaid(e, round.no)) : list;
  }, [all, round]);

  // A round of wrong answers is extra practice: no draft, no score kept
  useEffect(() => {
    if (!submitted && !round.only) onAnswers?.(answers);
  }, [answers]);

  const results = useMemo(() => exercises.map((e, i) => isCorrect(e, answers[i])), [exercises, answers]);
  const answeredCount = exercises.filter((e, i) => isAnswered(e, answers[i])).length;
  const score = percent(results.filter(Boolean).length, exercises.length);
  const passed = round.only ? results.every(Boolean) : isPass(score);

  const ex = exercises[idx];
  const correctHere = results[idx];
  const last = idx === exercises.length - 1;

  const setAnswer = (answer: Answer) => {
    if (!submitted) setAnswers((prev) => ({ ...prev, [idx]: answer }));
  };

  const goTo = (i: number) => {
    AudioService.stop();
    setConfirming(false);
    setIdx(Math.max(0, Math.min(exercises.length - 1, i)));
    setView('quiz');
  };

  const submit = () => {
    if (answeredCount < exercises.length && !confirming) return setConfirming(true);
    setConfirming(false);
    AudioService.stop();
    setSubmitted(true);
    setView('summary');
    if (!round.only) onSubmit(score, passed);
    if (passed) celebrate();
  };

  const play = (only: number[] | null) => {
    AudioService.stop();
    setRound((r) => ({ no: r.no + 1, only }));
    setAnswers({});
    setSubmitted(false);
    setView('quiz');
    setIdx(0);
  };
  const startOver = () => play(null);
  // Positions in the whole set, also when this round held only some of it
  const wrong = results.flatMap((ok, i) => (ok ? [] : [round.only ? round.only[i] : i]));

  // Keyboard: arrows move between questions, 1-4 pick an option
  useEffect(() => {
    if (view === 'summary') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, [role=dialog]')) return;
      if (e.key === 'ArrowRight') goTo(idx + 1);
      else if (e.key === 'ArrowLeft') goTo(idx - 1);
      else if ('options' in ex && ex.options[Number(e.key) - 1] !== undefined) setAnswer({ choice: Number(e.key) - 1 });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (submitted && view === 'summary') {
    return (
      <Result
        {...{ exercises, answers, results, passed, showSource, savable, back, next }}
        texts={round.only ? { pass: 'Đúng hết rồi', fail: 'Vẫn còn câu sai' } : texts}
        restart={round.only ? { label: 'Làm lại cả bài', run: startOver } : (newRound ?? { label: 'Làm lại', run: startOver })}
        retryWrong={wrong.length ? { label: `Làm lại ${wrong.length} câu sai`, run: () => play(wrong) } : undefined}
        onOpen={goTo}
      />
    );
  }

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
          {savable && <SaveButton itemKey={exerciseKey(ex.id)} label />}
        </div>

        <Question key={ex.id} exercise={ex} answer={answers[idx] ?? {}} submitted={submitted} onChange={setAnswer} />

        {submitted && (
          <div className={`flex gap-3 rounded-3xl p-5 ${correctHere ? 'bg-good-soft' : 'bg-bad-soft'}`}>
            <Mark ok={correctHere} />
            <div>
              <p className="font-semibold">{correctHere ? 'Đúng rồi' : isAnswered(ex, answers[idx]) ? 'Chưa đúng' : 'Bạn bỏ trống câu này'}</p>
              <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">{ex.explanation}</p>
              {showSource && <p className="mt-2 text-sm font-semibold text-ink-mute">{sourceOf(ex.id)}</p>}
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

      <div className="sticky bottom-[var(--nav,0px)] mt-8 flex items-center justify-between gap-3 border-t border-line bg-surface pb-[calc(0.75rem+var(--safe,0px))] pt-3">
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
