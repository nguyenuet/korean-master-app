import { useState } from 'react';
import { Eye, EyeOff, Bookmark, Layers, List } from 'lucide-react';
import type { SavedWord } from '../../services/collections';
import { saveDialog } from '../../services/saveDialog';
import { SaveButton } from '../collections/SaveButton';
import { Marked } from '../ui/Marked';
import { SpeakButton } from '../ui/SpeakButton';
import { plainText } from '../../lib/marks';
import { Flashcards } from './Flashcards';

/** `within`: shown inside this collection, so the save buttons take words out of it */
export function VocabTab({ words, within }: { words: SavedWord[]; within?: string }) {
  const [mode, setMode] = useState<'list' | 'flashcard'>('list');
  const [covered, setCovered] = useState(false);
  const [shown, setShown] = useState<Set<string>>(new Set());

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="seg" role="group" aria-label="Cách xem từ vựng">
          <button aria-pressed={mode === 'list'} onClick={() => setMode('list')}>
            <List className="h-4 w-4" /> Danh sách
          </button>
          <button aria-pressed={mode === 'flashcard'} onClick={() => setMode('flashcard')}>
            <Layers className="h-4 w-4" /> Thẻ lật
          </button>
        </div>
        {mode === 'list' && (
          <div className="flex flex-wrap items-center gap-x-5">
            {!within && (
              <button
                onClick={() => saveDialog.open(words.map((w) => w.key))}
                className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold text-ink-soft hover:text-ink"
              >
                <Bookmark className="h-[18px] w-[18px]" /> Lưu cả bài
              </button>
            )}
            <button
              onClick={() => {
                setCovered((c) => !c);
                setShown(new Set());
              }}
              aria-pressed={covered}
              className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold text-ink-soft hover:text-ink"
            >
              {covered ? <Eye className="h-[18px] w-[18px]" /> : <EyeOff className="h-[18px] w-[18px]" />}
              {covered ? 'Hiện nghĩa' : 'Che nghĩa'}
            </button>
          </div>
        )}
      </div>

      {mode === 'flashcard' ? (
        <Flashcards words={words} within={within} />
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {words.map(({ key, vocab: v }) => {
            const hidden = covered && !shown.has(key);
            return (
              <li key={key} className="flex items-start gap-2 py-4 sm:gap-5">
                <SpeakButton text={v.ko} id={key} />
                <div className="grid min-w-0 flex-1 gap-x-8 gap-y-3 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-baseline gap-x-2.5">
                      <span className="font-ko text-[22px] font-bold leading-snug">{v.ko}</span>
                      {v.roman && <span className="text-sm text-ink-mute">{v.roman}</span>}
                    </p>
                    {hidden ? (
                      <button
                        onClick={() => setShown((s) => new Set(s).add(key))}
                        className="mt-1.5 h-8 rounded-lg bg-accent-soft px-4 text-sm font-semibold text-accent-text"
                      >
                        Xem nghĩa
                      </button>
                    ) : (
                      <>
                        <p className="text-base font-semibold text-accent-text">{v.vi}</p>
                        {v.note && <p className="mt-0.5 text-sm leading-relaxed text-ink-mute">{v.note}</p>}
                      </>
                    )}
                  </div>
                  <div className="flex items-start gap-1">
                    <div className="min-w-0 flex-1">
                      <p className="font-ko text-[17px] leading-relaxed">
                        <Marked text={v.example} />
                      </p>
                      {!hidden && <p className="text-sm leading-relaxed text-ink-mute">{v.exampleVi}</p>}
                    </div>
                    <SpeakButton text={plainText(v.example)} id={`x${key}`} size="sm" />
                  </div>
                </div>
                <SaveButton itemKey={key} within={within} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
