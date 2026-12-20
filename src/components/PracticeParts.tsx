import { Check, X } from 'lucide-react';

export function Mark({ ok }: { ok: boolean }) {
  const Icon = ok ? Check : X;
  return (
    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-white ${ok ? 'bg-good' : 'bg-bad'}`}>
      <Icon className="h-3.5 w-3.5" strokeWidth={3.5} aria-label={ok ? 'Đúng' : 'Sai'} />
    </span>
  );
}

export function OptionGrid({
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
    <div className="grid gap-2.5 sm:grid-cols-2">
      {options.map((opt, i) => {
        const selected = choice === i;
        let style = 'border-line bg-white hover:border-ink/30';
        if (!submitted && selected) style = 'border-accent bg-accent-soft';
        else if (submitted) {
          if (i === answer) style = 'border-good bg-good-soft';
          else if (selected) style = 'border-bad bg-bad-soft';
          else style = 'border-line bg-white text-ink-mute';
        }
        return (
          <button
            key={i}
            disabled={submitted}
            aria-pressed={selected}
            onClick={() => onSelect(i)}
            className={`flex min-h-[60px] items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left font-ko text-lg font-medium transition-colors ${style}`}
          >
            {!submitted && (
              <span
                className={`hidden h-7 w-7 shrink-0 place-items-center rounded-lg text-sm font-bold lg:grid ${selected ? 'bg-accent text-white' : 'bg-ink/[0.06] text-ink-mute'}`}
                aria-hidden="true"
              >
                {i + 1}
              </span>
            )}
            <span className="flex-1">{opt}</span>
            {submitted && (i === answer || selected) && <Mark ok={i === answer} />}
          </button>
        );
      })}
    </div>
  );
}

export function MatchBoard({
  pairs,
  right,
  match,
  submitted,
  selected,
  onSelectKo,
  onPick,
}: {
  pairs: { ko: string; vi: string }[];
  right: { vi: string; orig: number }[];
  match: Record<number, number>;
  submitted: boolean;
  selected: number | null;
  onSelectKo: (i: number) => void;
  onPick: (koIdx: number, viOrig: number) => void;
}) {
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
  const item =
    'flex min-h-[60px] w-full items-center gap-2 rounded-2xl border-2 px-3 py-2 text-left transition-colors sm:gap-3 sm:px-4';

  return (
    <div>
      <p className="mb-3 text-sm text-ink-mute">Chọn một mục tiếng Hàn, rồi chọn nghĩa của nó.</p>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
        <div className="space-y-2.5">
          {pairs.map((p, i) => {
            const active = selected === i;
            const paired = match[i] !== undefined;
            return (
              <button
                key={i}
                aria-pressed={active}
                onClick={() => onSelectKo(i)}
                className={`${item} font-ko text-base font-medium sm:text-lg ${
                  active
                    ? 'border-accent bg-accent text-white'
                    : paired
                      ? 'border-accent/30 bg-accent-soft'
                      : 'border-line bg-white hover:border-ink/30'
                }`}
              >
                <span
                  className={`${badge} ${active ? 'bg-white/20' : paired ? 'bg-accent text-white' : 'bg-ink/5 text-ink-mute'}`}
                >
                  {i + 1}
                </span>
                {p.ko}
              </button>
            );
          })}
        </div>
        <div className="space-y-2.5">
          {right.map((r) => {
            const k = koOfVi(r.orig);
            return (
              <button
                key={r.orig}
                disabled={selected === null}
                onClick={() => selected !== null && onPick(selected, r.orig)}
                className={`${item} text-sm font-medium sm:text-base ${
                  k !== null ? 'border-accent/30 bg-accent-soft' : 'border-line bg-white'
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
