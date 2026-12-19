import type { GrammarPoint } from '../types';
import { SpeakButton } from './SpeakButton';

export function GrammarTab({ grammar, unitId }: { grammar: GrammarPoint[]; unitId: string }) {
  return (
    <div className="space-y-6">
      {grammar.map((g, gi) => (
        <article key={`${unitId}-g-${gi}`} className="card p-5 sm:p-7">
          <h2 className="font-ko text-2xl font-bold tracking-tight sm:text-3xl">{g.pattern}</h2>
          <p className="mt-1 text-base font-semibold text-brand-700">{g.meaning}</p>
          <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-ink-soft">{g.explanation}</p>

          <h3 className="mt-7 text-sm font-semibold">Cách chia</h3>
          <dl className="mt-2 divide-y divide-line border-y border-line">
            {g.rules.map((r, ri) => (
              <div key={ri} className="grid gap-x-5 gap-y-1 py-3 sm:grid-cols-[11rem_1fr]">
                <dt className="text-sm text-ink-mute">{r.condition}</dt>
                <dd>
                  <div className="font-ko font-semibold text-brand-700">{r.form}</div>
                  <div className="mt-0.5 font-ko text-ink-soft">{r.sample}</div>
                </dd>
              </div>
            ))}
          </dl>

          <h3 className="mt-7 text-sm font-semibold">Ví dụ</h3>
          <ul className="mt-2 space-y-1">
            {g.examples.map((ex, ei) => (
              <li key={ei} className="flex items-center justify-between gap-3 py-1.5">
                <div className="min-w-0">
                  <p className="font-ko text-lg font-medium leading-snug">{ex.ko}</p>
                  <p className="text-sm text-ink-mute">{ex.vi}</p>
                </div>
                <SpeakButton text={ex.ko} id={`g:${unitId}:${gi}:${ei}`} />
              </li>
            ))}
          </ul>

          {g.mistakes.length > 0 && (
            <div className="mt-6 rounded-xl bg-ember-50 p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-ember-700">Lỗi hay gặp</h3>
              <ul className="mt-2 space-y-2 text-sm leading-relaxed text-ink">
                {g.mistakes.map((m, mi) => (
                  <li key={mi}>{m}</li>
                ))}
              </ul>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
