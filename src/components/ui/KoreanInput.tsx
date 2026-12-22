import { useRef, useState, type KeyboardEvent } from 'react';
import { Keyboard } from 'lucide-react';
import { eraseLetter, letterOfKey, typeLetter } from '../../lib/hangulInput';
import { HangulKeyboard } from './HangulKeyboard';

/** Whether the on-screen keyboard was on last time, so a learner without a Korean keyboard turns it on once */
const PREF = 'km_hangul_keyboard';
const wanted = () => localStorage.getItem(PREF) === '1';

/** A field for one Korean answer, with the on-screen Hangul keyboard for devices that have none */
export function KoreanInput({
  value,
  onChange,
  onEnter,
  disabled,
  state,
  label,
}: {
  value: string;
  onChange: (text: string) => void;
  onEnter?: () => void;
  disabled?: boolean;
  /** Colours the field once the answer has been marked */
  state?: 'right' | 'wrong';
  label: string;
}) {
  const [keyboard, setKeyboard] = useState(wanted);
  const field = useRef<HTMLInputElement>(null);

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    const plain = keyboard && !e.ctrlKey && !e.metaKey && !e.altKey;
    const letter = plain ? letterOfKey(e.key) : undefined;
    if (e.key === 'Enter') onEnter?.();
    else if (letter) onChange(typeLetter(value, letter));
    else if (plain && e.key === 'Backspace') onChange(eraseLetter(value));
    else return;
    e.preventDefault();
  };

  const toggle = () => {
    const on = !keyboard;
    setKeyboard(on);
    localStorage.setItem(PREF, on ? '1' : '0');
    // After the field has switched keyboards, or the phone's own keyboard flashes up
    setTimeout(() => field.current?.focus());
  };

  const ring = state === 'right' ? 'border-good bg-good-soft' : state === 'wrong' ? 'border-bad bg-bad-soft' : '';
  return (
    <div className={keyboard && !disabled ? 'pb-64' : ''}>
      <div className="flex items-center gap-2">
        <input
          ref={field}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKey}
          disabled={disabled}
          lang="ko"
          inputMode={keyboard ? 'none' : 'text'}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-label={label}
          className={`field h-14 min-w-0 flex-1 font-ko text-xl font-semibold ${ring}`}
        />
        {!disabled && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={toggle}
            aria-pressed={keyboard}
            aria-label="Bàn phím tiếng Hàn"
            title="Bàn phím tiếng Hàn"
            className={`flex h-14 shrink-0 items-center gap-1.5 rounded-2xl px-3.5 font-ko font-bold ${
              keyboard ? 'bg-ink text-surface' : 'text-ink-soft ring-1 ring-line hover:bg-ink/5'
            }`}
          >
            <Keyboard className="h-5 w-5" /> 한
          </button>
        )}
      </div>
      {keyboard && !disabled && (
        <HangulKeyboard
          onLetter={(l) => onChange(typeLetter(value, l))}
          onErase={() => onChange(eraseLetter(value))}
          onSpace={() => onChange(`${value} `)}
          onNext={() => onEnter?.()}
        />
      )}
    </div>
  );
}
