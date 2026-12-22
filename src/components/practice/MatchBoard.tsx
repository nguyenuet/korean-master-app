import { useState } from 'react';
import { layoutSeed } from '../../lib/grading';
import { shuffleSeeded } from '../../lib/shuffle';
import type { MatchExercise } from '../../types';
import { Mark } from './Mark';

type Match = Record<number, number>;

/** Tap a Korean word, then its meaning. Tapping a joined word again frees it. */
export function MatchBoard({
  exercise,
  match,
  submitted,
  onChange,
}: {
  exercise: MatchExercise;
  /** Index of a Korean word -> index of the pair whose meaning was joined to it */
  match: Match;
  submitted: boolean;
  onChange: (match: Match) => void;
}) {
  const { pairs } = exercise;
  const [selected, setSelected] = useState<number | null>(null);
  const meanings = shuffleSeeded(
    pairs.map((p, i) => ({ vi: p.vi, orig: i })),
    layoutSeed(exercise),
  );

  /** The match without this word and without whoever held this meaning */
  const without = (ko: number, vi?: number): Match => Object.fromEntries(Object.entries(match).filter(([k, v]) => Number(k) !== ko && v !== vi));

  const tapWord = (ko: number) => {
    if (match[ko] !== undefined) onChange(without(ko));
    setSelected((s) => (s === ko ? null : ko));
  };
  const tapMeaning = (vi: number) => {
    if (selected === null) return;
    onChange({ ...without(selected, vi), [selected]: vi });
    setSelected(null);
  };

  const koOfVi = (viOrig: number) => {
    const k = Object.keys(match).find((key) => match[Number(key)] === viOrig);
    return k === undefined ? null : Number(k);
  };

  if (submitted) {
    return (
      <ul className="divide-y divide-line border-y border-line">
        {pairs.map((p, i) => {
          const picked = match[i];
          const ok = picked === i;
          return (
            <li key={i} className="flex items-center gap-3 py-3">
              <Mark ok={ok} />
              <div className="grid flex-1 gap-x-4 sm:grid-cols-2">
                <span className="font-ko text-lg font-medium">{p.ko}</span>
                <span className="text-base">
                  <span className="font-medium text-accent-text">{p.vi}</span>
                  {!ok && (
                    <span className="block text-sm text-ink-mute">
                      {picked === undefined ? (
                        'Chưa nối'
                      ) : (
                        <>
                          Bạn chọn: <s>{pairs[picked].vi}</s>
                        </>
                      )}
                    </span>
                  )}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  const badge = 'grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-semibold';
  const item = 'flex min-h-[60px] w-full items-center gap-2 rounded-2xl border-2 px-3 py-2 text-left transition-colors sm:gap-3 sm:px-4';

  return (
    <div>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
        <div className="space-y-2.5">
          {pairs.map((p, i) => {
            const active = selected === i;
            const paired = match[i] !== undefined;
            return (
              <button
                key={i}
                aria-pressed={active}
                onClick={() => tapWord(i)}
                className={`${item} font-ko text-base font-medium sm:text-lg ${
                  active
                    ? 'border-accent bg-accent text-white'
                    : paired
                      ? 'border-accent/30 bg-accent-soft'
                      : 'border-line bg-surface hover:border-ink/30'
                }`}
              >
                <span className={`${badge} ${active ? 'bg-[#fff]/20' : paired ? 'bg-accent text-white' : 'bg-ink/5 text-ink-mute'}`}>{i + 1}</span>
                {p.ko}
              </button>
            );
          })}
        </div>
        <div className="space-y-2.5">
          {meanings.map((r) => {
            const k = koOfVi(r.orig);
            return (
              <button
                key={r.orig}
                disabled={selected === null}
                onClick={() => tapMeaning(r.orig)}
                className={`${item} text-sm font-medium sm:text-base ${
                  k !== null ? 'border-accent/30 bg-accent-soft' : 'border-line bg-surface'
                } ${selected !== null ? 'hover:border-accent' : ''}`}
              >
                {k !== null && <span className={`${badge} bg-accent text-white`}>{k + 1}</span>}
                {r.vi}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
