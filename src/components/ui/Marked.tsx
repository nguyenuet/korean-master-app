import { splitMarks } from '../../lib/marks';

/** An example sentence with the word or grammar it teaches in the accent colour */
export function Marked({ text }: { text: string }) {
  return (
    <>
      {splitMarks(text).map((part, i) =>
        i % 2 ? (
          <mark key={i} className="bg-transparent font-bold text-accent-text">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}
