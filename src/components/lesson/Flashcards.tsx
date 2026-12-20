import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AudioService } from '../../services/audio';
import type { SavedWord } from '../../services/collections';
import { SaveButton } from '../collections/SaveButton';
import { Marked } from '../ui/Marked';
import { SpeakButton } from '../ui/SpeakButton';
import { plainText } from '../../lib/marks';

export function Flashcards({ words, within }: { words: SavedWord[]; within?: string }) {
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
              <p className="font-ko text-xl font-medium">
                <Marked text={card.example} />
              </p>
              <p className="mt-1 text-[15px] text-ink-mute">{card.exampleVi}</p>
              <div className="mt-2">{flipped && <SpeakButton text={plainText(card.example)} id={`fce:${card.ko}`} />}</div>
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
