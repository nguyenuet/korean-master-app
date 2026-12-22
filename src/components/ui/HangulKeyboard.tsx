import { useState } from 'react';
import { ArrowBigUp, ArrowRight, Delete } from 'lucide-react';
import { KEYS, SHIFTED } from '../../lib/hangulInput';

const key = 'grid h-12 min-w-0 select-none place-items-center rounded-lg font-ko text-xl font-medium shadow-card';
const light = 'bg-raised active:bg-accent-soft';
const dark = 'bg-ink text-surface';

interface Props {
  onLetter: (letter: string) => void;
  onErase: () => void;
  onSpace: () => void;
  onNext: () => void;
}

/** For devices without a Korean keyboard. Keeps the focus where it is. */
export function HangulKeyboard({ onLetter, onErase, onSpace, onNext }: Props) {
  const [shift, setShift] = useState(false);
  return (
    <div
      role="group"
      aria-label="Bàn phím tiếng Hàn"
      onMouseDown={(e) => e.preventDefault()}
      className="fixed inset-x-0 bottom-0 z-20 touch-manipulation border-t border-line bg-canvas p-2 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:left-64"
    >
      <div className="mx-auto max-w-2xl space-y-1.5">
        {KEYS.map((row, r) => (
          <div key={r} className={`flex gap-1 sm:gap-1.5 ${r === 1 ? 'px-[5%]' : ''}`}>
            {r === 2 && (
              <button
                type="button"
                aria-label="Shift"
                aria-pressed={shift}
                onClick={() => setShift((s) => !s)}
                className={`${key} flex-[1.5] ${shift ? dark : light}`}
              >
                <ArrowBigUp className="h-6 w-6" />
              </button>
            )}
            {row.map((k) => {
              const letter = shift ? (SHIFTED[k] ?? k) : k;
              return (
                <button
                  type="button"
                  key={k}
                  className={`${key} flex-1 ${light}`}
                  onClick={() => {
                    onLetter(letter);
                    setShift(false);
                  }}
                >
                  {letter}
                </button>
              );
            })}
            {r === 2 && (
              <button type="button" aria-label="Xóa" onClick={onErase} className={`${key} flex-[1.5] ${light}`}>
                <Delete className="h-6 w-6" />
              </button>
            )}
          </div>
        ))}
        <div className="flex gap-1 sm:gap-1.5">
          <button type="button" aria-label="Dấu cách" onClick={onSpace} className={`${key} flex-[3] ${light}`} />
          <button type="button" aria-label="Chỗ trống sau" onClick={onNext} className={`${key} flex-1 ${dark}`}>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
