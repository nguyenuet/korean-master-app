import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Bookmark, Layers, List } from 'lucide-react';
import { saveUi, type SavedWord } from '../services/collections';
import { SaveButton } from './SaveButton';
import { SpeakButton } from './SpeakButton';
import { AudioService } from '../services/audio';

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
                onClick={() => saveUi.pick(words.map((w) => w.key))}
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
                      <span className="text-sm text-ink-mute">{v.roman}</span>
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
                      <p className="font-ko text-[17px] leading-relaxed">{v.example}</p>
                      {!hidden && <p className="text-sm leading-relaxed text-ink-mute">{v.exampleVi}</p>}
                    </div>
                    <SpeakButton text={v.example} id={`x${key}`} size="sm" />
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

function Flashcards({ words, within }: { words: SavedWord[]; within?: string }) {
  const [at, setIdx] = useState(0);
  const idx = Math.min(at, words.length - 1); // the last card may have just been taken out
  const [flipped, setFlipped] = useState(false);
  const { key, vocab: card } = words[idx];

  const go = (delta: number) => {
    const next = (idx + delta + words.length) % words.length;
    setFlipped(false);
    setIdx(next);
    void AudioService.play(words[next].vocab.ko, { id: `fc:${words[next].vocab.ko}` });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest('input, [role=dialog]')) return;
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') setFlipped((f) => !f);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const face = 'flex min-h-[360px] flex-col items-center justify-center rounded-[28px] p-6 text-center sm:p-10';

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center gap-4">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/[0.07]">
          <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${((idx + 1) / words.length) * 100}%` }} />
        </div>
        <span className="text-sm font-semibold tabular-nums text-ink-mute">
          {idx + 1}/{words.length}
        </span>
        <SaveButton itemKey={key} within={within} />
      </div>

      {/* key: a new card starts face up instead of showing its back while turning */}
      <div key={key} className="flip cursor-pointer select-none" onClick={() => setFlipped((f) => !f)}>
        <div className={`flip-inner ${flipped ? 'flipped' : ''}`}>
          <div className={`${face} bg-accent-soft ${flipped ? 'pointer-events-none' : ''}`} aria-hidden={flipped}>
            <div className="font-ko text-5xl font-extrabold tracking-tight sm:text-7xl">{card.ko}</div>
            <div className="mb-7 mt-4 text-lg text-ink-soft">{card.roman}</div>
            <SpeakButton text={card.ko} id={`fc:${card.ko}`} size="lg" />
          </div>
          <div className={`${face} border border-line bg-surface shadow-lift ${flipped ? '' : 'pointer-events-none'}`} aria-hidden={!flipped}>
            <div className="text-3xl font-extrabold">{card.vi}</div>
            {card.note && <div className="mt-2 text-[15px] text-ink-mute">{card.note}</div>}
            <div className="mt-7 w-full border-t border-line pt-6">
              <p className="font-ko text-xl font-medium">{card.example}</p>
              <p className="mt-1 text-[15px] text-ink-mute">{card.exampleVi}</p>
              <div className="mt-2">{flipped && <SpeakButton text={card.example} id={`fce:${card.ko}`} />}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-center gap-3">
        <button onClick={() => go(-1)} className="btn-quiet h-[52px] w-[52px] px-0" aria-label="Thẻ trước">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <button onClick={() => setFlipped((f) => !f)} className="btn-quiet min-h-[52px] px-8 text-base">
          Lật thẻ
        </button>
        <button onClick={() => go(1)} className="btn-primary h-[52px] w-[52px] px-0" aria-label="Thẻ sau">
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
      <p className="mt-4 hidden text-center text-sm text-ink-mute lg:block">
        <kbd>←</kbd> <kbd>→</kbd> đổi thẻ, <kbd>↑</kbd> lật thẻ
      </p>
    </div>
  );
}
