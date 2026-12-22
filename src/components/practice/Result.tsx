import { ArrowRight, Bookmark, ChevronRight, RotateCcw } from 'lucide-react';
import { isAnswered, type Answer } from '../../lib/grading';
import { exerciseKey, sourceOf } from '../../services/collections';
import { saveDialog } from '../../services/saveDialog';
import type { Exercise } from '../../types';
import { Mark } from './Mark';

export interface Action {
  label: string;
  run: () => void;
}

/** Result headings, and the line shown below a failed one */
export interface ResultTexts {
  pass: string;
  fail: string;
  need?: string;
}

/** Score and the list of questions, shown once everything is handed in */
export function Result({
  exercises,
  answers,
  results,
  passed,
  texts,
  showSource,
  savable,
  restart,
  retryWrong,
  back,
  next,
  onOpen,
}: {
  exercises: Exercise[];
  answers: Record<number, Answer>;
  results: boolean[];
  passed: boolean;
  texts: ResultTexts;
  showSource?: boolean;
  savable: boolean;
  restart: Action;
  /** Only the questions answered wrongly, laid out anew */
  retryWrong?: Action;
  back: Action;
  next?: Action;
  onOpen: (index: number) => void;
}) {
  const wrong = exercises.filter((_, i) => !results[i]);
  return (
    <div className="animate-pop">
      <div className={`rounded-[28px] px-6 py-10 text-center ${passed ? 'bg-accent-soft' : 'bg-canvas'}`}>
        <p className="text-7xl font-extrabold tabular-nums tracking-tight">
          {exercises.length - wrong.length}/{exercises.length}
        </p>
        <h2 className="mt-3 text-2xl font-extrabold">{passed ? texts.pass : texts.fail}</h2>
        {!passed && texts.need && <p className="mt-1 text-sm text-ink-mute">{texts.need}</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          {retryWrong && (
            <button onClick={retryWrong.run} className={passed ? 'btn-quiet' : 'btn-primary'}>
              <RotateCcw className="h-4 w-4" /> {retryWrong.label}
            </button>
          )}
          <button onClick={restart.run} className={passed || retryWrong ? 'btn-quiet' : 'btn-primary'}>
            {!retryWrong && <RotateCcw className="h-4 w-4" />} {restart.label}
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

      {savable && wrong.length > 0 && (
        <div className="mt-4 flex justify-end">
          <button
            onClick={() => saveDialog.open(wrong.map((e) => exerciseKey(e.id)))}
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
              onClick={() => onOpen(i)}
              className="flex min-h-[56px] w-full items-center gap-3 px-2 text-left transition-colors hover:bg-canvas"
            >
              <Mark ok={results[i]} />
              <span className="w-14 shrink-0 text-sm font-semibold">Câu {i + 1}</span>
              <span className="flex-1 truncate text-sm text-ink-mute">
                {showSource ? sourceOf(e.id) : isAnswered(e, answers[i]) ? e.prompt : 'Bỏ trống'}
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-ink-mute" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
