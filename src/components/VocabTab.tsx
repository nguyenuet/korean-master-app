import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Layers, List } from 'lucide-react';
import type { Vocab } from '../types';
import { SpeakButton } from './SpeakButton';
import { AudioService } from '../services/audio';

export function VocabTab({ vocab, unitId }: { vocab: Vocab[]; unitId: string }) {
  const [mode, setMode] = useState<'list' | 'flashcard'>('list');

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <div className="seg" role="group" aria-label="Cách xem từ vựng">
          <button aria-pressed={mode === 'list'} onClick={() => setMode('list')}>
            <List className="h-4 w-4" /> Danh sách
          </button>
          <button aria-pressed={mode === 'flashcard'} onClick={() => setMode('flashcard')}>
            <Layers className="h-4 w-4" /> Flashcard
          </button>
        </div>
      </div>

      {mode === 'flashcard' ? (
        <Flashcards vocab={vocab} />
      ) : (
        <ul className="card divide-y divide-line">
          {vocab.map((v, i) => (
            <li key={`${unitId}-v-${i}`} className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 sm:grid sm:grid-cols-2 sm:gap-x-6">
                  <div>
                    <div className="font-ko text-2xl font-bold leading-tight">{v.ko}</div>
                    <div className="mt-0.5 text-sm text-ink-mute">{v.roman}</div>
                  </div>
                  <div className="mt-1.5 sm:mt-0.5">
                    <div className="text-base font-semibold text-brand-700">{v.vi}</div>
                    {v.note && <div className="mt-0.5 text-sm text-ink-mute">{v.note}</div>}
                  </div>
                </div>
                <SpeakButton text={v.ko} id={`v:${unitId}:${i}`} />
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl bg-paper py-1.5 pl-3 pr-1">
                <div className="min-w-0 text-sm">
                  <p className="font-ko text-base">{v.example}</p>
                  <p className="text-ink-mute">{v.exampleVi}</p>
                </div>
                <SpeakButton text={v.example} id={`ve:${unitId}:${i}`} size="sm" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Flashcards({ vocab }: { vocab: Vocab[] }) {
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = vocab[idx];

  const go = (delta: number) => {
    const next = (idx + delta + vocab.length) % vocab.length;
    setFlipped(false);
    setIdx(next);
    void AudioService.play(vocab[next].ko, { id: `fc:${vocab[next].ko}` });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const face = 'card flex min-h-[320px] flex-col items-center justify-center p-6 text-center sm:p-10';

  return (
    <div className="mx-auto max-w-xl">
      {/* key: a new card starts face up instead of showing its back while turning */}
      <div key={idx} className="flip cursor-pointer select-none" onClick={() => setFlipped((f) => !f)}>
        <div className={`flip-inner ${flipped ? 'flipped' : ''}`}>
          <div className={`${face} ${flipped ? 'pointer-events-none' : ''}`} aria-hidden={flipped}>
            <div className="font-ko text-5xl font-bold tracking-tight sm:text-6xl">{card.ko}</div>
            <div className="mb-6 mt-3 text-base text-ink-mute">{card.roman}</div>
            <SpeakButton text={card.ko} id={`fc:${card.ko}`} size="lg" />
          </div>
          <div className={`${face} ${flipped ? '' : 'pointer-events-none'}`} aria-hidden={!flipped}>
            <div className="text-3xl font-bold text-brand-700">{card.vi}</div>
            {card.note && <div className="mt-2 text-sm text-ink-mute">{card.note}</div>}
            <div className="mt-6 w-full border-t border-line pt-5">
              <p className="font-ko text-lg">{card.example}</p>
              <p className="mt-0.5 text-sm text-ink-mute">{card.exampleVi}</p>
              <div className="mt-2">{flipped && <SpeakButton text={card.example} id={`fce:${card.ko}`} />}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <button onClick={() => go(-1)} className="btn-quiet" aria-label="Thẻ trước">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button onClick={() => setFlipped((f) => !f)} className="btn-quiet flex-1">
          Lật thẻ
          <span className="font-normal tabular-nums text-ink-mute">
            {idx + 1}/{vocab.length}
          </span>
        </button>
        <button onClick={() => go(1)} className="btn-primary" aria-label="Thẻ sau">
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
