import { Check, X } from 'lucide-react';
import type { GrammarPoint } from '../../types';
import { Marked } from '../ui/Marked';
import { SpeakButton } from '../ui/SpeakButton';
import { plainText } from '../../lib/marks';

export function GrammarTab({ grammar, unitId }: { grammar: GrammarPoint[]; unitId: string }) {
  const anchor = (i: number) => `${unitId}-g-${i}`;
  return (
    <div>
      <nav className="flex flex-wrap gap-2" aria-label="Các điểm ngữ pháp">
        {grammar.map((g, i) => (
          <button
            key={i}
            onClick={() => document.getElementById(anchor(i))?.scrollIntoView({ behavior: 'smooth' })}
            className="min-h-[40px] rounded-full bg-accent-soft px-4 py-2 text-left font-ko text-[15px] font-semibold leading-snug text-accent-text transition-opacity hover:opacity-75"
          >
            {g.pattern}
          </button>
        ))}
      </nav>

      {grammar.map((g, gi) => (
        <article key={gi} id={anchor(gi)} className={`scroll-mt-36 ${gi ? 'mt-12 border-t border-line pt-12' : 'mt-10'}`}>
          <h2 className="font-ko text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{g.pattern}</h2>
          <p className="mt-2 text-lg font-semibold text-accent-text">{g.meaning}</p>
          <p className="mt-4 max-w-[68ch] whitespace-pre-line text-base leading-[1.75] text-ink-soft">{g.explanation}</p>

          <h3 className="mt-8 text-lg font-bold">Cách chia</h3>
          <dl className="mt-3 overflow-hidden rounded-2xl border border-line">
            {g.rules.map((r, ri) => (
              <div
                key={ri}
                className="grid gap-x-6 gap-y-1 border-line px-5 py-4 odd:bg-canvas sm:grid-cols-[minmax(0,4fr)_minmax(0,4fr)_minmax(0,5fr)] sm:items-baseline [&+&]:border-t"
              >
                <dt className="text-[15px] text-ink-mute">{r.condition}</dt>
                <dd className="font-ko text-[17px] font-bold text-accent-text">{r.form}</dd>
                <dd className="font-ko text-[17px]">{r.sample}</dd>
              </div>
            ))}
          </dl>

          <h3 className="mt-8 text-lg font-bold">Ví dụ</h3>
          <ul className="mt-2">
            {g.examples.map((ex, ei) => (
              <li key={ei} className="flex items-start gap-3 py-2.5">
                <SpeakButton text={plainText(ex.ko)} id={`g:${unitId}:${gi}:${ei}`} />
                <div className="min-w-0">
                  <p className="font-ko text-xl font-medium leading-snug">
                    <Marked text={ex.ko} />
                  </p>
                  <p className="mt-0.5 text-[15px] text-ink-mute">{ex.vi}</p>
                </div>
              </li>
            ))}
          </ul>

          {g.mistakes.length > 0 && (
            <>
              <h3 className="mt-8 text-lg font-bold">Lỗi hay gặp</h3>
              <ul className="mt-3 grid gap-3 md:grid-cols-2">
                {g.mistakes.map((m, mi) => (
                  <Mistake key={mi} text={m} />
                ))}
              </ul>
            </>
          )}
        </article>
      ))}
    </div>
  );
}

/** "why: ❌ wrong → ✅ right" as two marked lines */
function Mistake({ text }: { text: string }) {
  const m = text.match(/^([^❌]*)❌\s*([^❌]+?)\s*→\s*✅\s*([^❌]+)$/s);
  return (
    <li className="rounded-2xl border border-line p-5 text-[15px] leading-relaxed">
      {m ? (
        <>
          {m[1].trim() && <p className="mb-2 text-ink-mute">{m[1].trim().replace(/:$/, '')}</p>}
          <p className="flex gap-2.5 text-ink-soft">
            <X className="mt-1 h-4 w-4 shrink-0 text-bad" strokeWidth={3} aria-label="Sai" /> {m[2]}
          </p>
          <p className="mt-1 flex gap-2.5 font-medium">
            <Check className="mt-1 h-4 w-4 shrink-0 text-good" strokeWidth={3} aria-label="Đúng" /> {m[3]}
          </p>
        </>
      ) : (
        text
      )}
    </li>
  );
}
