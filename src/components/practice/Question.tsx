import { Undo2 } from 'lucide-react';
import { isCorrect, wordChips, type Answer } from '../../lib/grading';
import { castExercise } from '../../shared/voices';
import type { Exercise } from '../../types';
import { KoreanInput } from '../ui/KoreanInput';
import { SpeakButton } from '../ui/SpeakButton';
import { MatchBoard } from './MatchBoard';
import { OptionGrid } from './OptionGrid';

/** One question of any kind. A new kind of exercise is drawn here and marked in lib/grading.ts. */
export function Question({
  exercise: ex,
  answer: ans,
  submitted,
  onChange,
}: {
  exercise: Exercise;
  answer: Answer;
  submitted: boolean;
  onChange: (answer: Answer) => void;
}) {
  const order = ans.order ?? [];
  const chips = ex.type === 'listen-order' ? wordChips(ex) : [];
  const options = (e: { options: string[]; answer: number }) => ({
    options: e.options,
    choice: ans.choice,
    answer: e.answer,
    submitted,
    onSelect: (choice: number) => onChange({ choice }),
  });

  return (
    <>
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
          <OptionGrid {...options(ex)} />
        </>
      )}

      {ex.type === 'reading' && (
        <>
          <div className="rounded-3xl bg-canvas p-5 sm:p-7">
            <p className="whitespace-pre-line font-ko text-lg leading-loose">{ex.passage}</p>
            {submitted && ex.passageVi && <p className="mt-3 border-t border-line pt-3 text-sm leading-relaxed text-ink-soft">{ex.passageVi}</p>}
          </div>
          <p className="text-lg font-semibold">{ex.question}</p>
          <OptionGrid {...options(ex)} />
        </>
      )}

      {ex.type === 'listen-choice' && (
        <>
          <div className="flex flex-col items-center gap-3 rounded-3xl bg-canvas px-4 py-12 text-center">
            <SpeakButton text={ex.audio} id={`lc:${ex.id}`} voice={castExercise(ex.id, ex.voice)} label="Nghe" />
            {submitted && <p className="font-ko text-lg font-semibold">{ex.audio}</p>}
          </div>
          <OptionGrid {...options(ex)} />
        </>
      )}

      {ex.type === 'listen-order' && (
        <>
          <div className="flex flex-col items-center gap-3 rounded-3xl bg-canvas px-4 py-8 text-center">
            <SpeakButton text={ex.audio} id={`lo:${ex.id}`} voice={castExercise(ex.id, ex.voice)} label="Nghe" />
            <p className="text-base text-ink-soft">{ex.translation}</p>
          </div>

          <div className="flex min-h-[60px] flex-wrap items-center gap-2 border-b-2 border-ink/15 pb-3">
            {order.length === 0 && <span className="text-sm text-ink-mute">{submitted && 'Bạn chưa xếp câu này.'}</span>}
            {order.map((sIdx, pos) => (
              <button
                key={pos}
                disabled={submitted}
                onClick={() => onChange({ order: order.filter((_, i) => i !== pos) })}
                className="min-h-[44px] rounded-2xl bg-accent px-4 font-ko text-lg font-medium text-white"
              >
                {chips[sIdx]}
              </button>
            ))}
            {!submitted && order.length > 0 && (
              <button
                onClick={() => onChange({ order: [] })}
                className="ml-auto grid h-11 w-11 place-items-center rounded-full text-ink-mute hover:bg-ink/5"
                aria-label="Xếp lại từ đầu"
              >
                <Undo2 className="h-5 w-5" />
              </button>
            )}
          </div>

          {!submitted && (
            <div className="flex flex-wrap gap-2">
              {chips.map((word, sIdx) => {
                const used = order.includes(sIdx);
                return (
                  <button
                    key={sIdx}
                    disabled={used}
                    onClick={() => onChange({ order: [...order, sIdx] })}
                    className={`min-h-[44px] rounded-2xl border-2 px-4 font-ko text-lg font-medium transition-colors ${
                      used ? 'border-line bg-canvas text-transparent' : 'border-line bg-surface hover:border-ink/30'
                    }`}
                  >
                    {word}
                  </button>
                );
              })}
            </div>
          )}

          {submitted && !isCorrect(ex, ans) && (
            <p className="text-base">
              Đáp án: <span className="font-ko font-semibold text-good">{ex.words.join(' ')}</span>
            </p>
          )}
        </>
      )}

      {ex.type === 'write' && (
        <>
          <p className="text-2xl font-extrabold sm:text-[28px]">{ex.question}</p>
          <KoreanInput
            key={ex.id}
            value={ans.text ?? ''}
            onChange={(text) => onChange({ text })}
            disabled={submitted}
            state={submitted ? (isCorrect(ex, ans) ? 'right' : 'wrong') : undefined}
            label="Từ tiếng Hàn"
          />
        </>
      )}

      {ex.type === 'match' && <MatchBoard exercise={ex} match={ans.match ?? {}} submitted={submitted} onChange={(match) => onChange({ match })} />}
    </>
  );
}
