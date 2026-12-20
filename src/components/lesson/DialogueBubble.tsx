import type { ReactNode } from 'react';
import type { Dialogue, DialogueLine } from '../../types';

/** One turn of a conversation: speaker A on the left, B on the right */
export function DialogueBubble({
  dialogue,
  line,
  active,
  children,
}: {
  dialogue: Pick<Dialogue, 'speakers'>;
  line: DialogueLine;
  active: boolean;
  children: ReactNode;
}) {
  const isA = line.speaker === 'A';
  const sp = dialogue.speakers[line.speaker];
  return (
    <li className={`flex gap-3 ${isA ? '' : 'flex-row-reverse'}`}>
      <span
        aria-hidden="true"
        className={`mt-7 grid h-11 w-11 shrink-0 place-items-center rounded-full font-ko text-lg font-bold ${
          isA ? 'bg-ink text-surface' : 'bg-accent-soft text-accent-text'
        }`}
      >
        {sp.nameKo[0]}
      </span>
      <div className={`flex min-w-0 max-w-[85%] flex-col sm:max-w-[75%] ${isA ? 'items-start' : 'items-end'}`}>
        <p className="mb-1 px-1 text-sm text-ink-mute">
          <span className="font-semibold text-ink-soft">{sp.name}</span> <span className="font-ko">{sp.nameKo}</span>
        </p>
        <div
          className={`flex max-w-full items-start gap-1 rounded-3xl py-3 pl-5 pr-2 ring-2 transition-shadow ${
            isA ? 'rounded-tl-lg bg-canvas' : 'rounded-tr-lg bg-accent-soft'
          } ${active ? 'ring-accent' : 'ring-transparent'}`}
        >
          {children}
        </div>
      </div>
    </li>
  );
}
