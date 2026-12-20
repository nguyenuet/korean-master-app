import { Mark } from './Mark';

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
        let style = 'border-line bg-surface hover:border-ink/30';
        if (!submitted && selected) style = 'border-accent bg-accent-soft';
        else if (submitted) {
          if (i === answer) style = 'border-good bg-good-soft';
          else if (selected) style = 'border-bad bg-bad-soft';
          else style = 'border-line bg-surface text-ink-mute';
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
