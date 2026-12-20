import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Layers, List } from 'lucide-react';
import type { Vocab } from '../types';
import { SpeakButton } from './SpeakButton';
import { AudioService } from '../services/audio';

export function VocabTab({ vocab, unitId }: { vocab: Vocab[]; unitId: string }) {
  const [mode, setMode] = useState<'list' | 'flashcard'>('list');
  const [covered, setCovered] = useState(false);
  const [shown, setShown] = useState<Set<number>>(new Set());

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
        )}
      </div>

      {mode === 'flashcard' ? (
        <Flashcards vocab={vocab} />
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {vocab.map((v, i) => {
            const hidden = covered && !shown.has(i);
            return (
              <li key={`${unitId}-v-${i}`} className="flex items-start gap-3 py-4 sm:gap-5">
                <SpeakButton text={v.ko} id={`v:${unitId}:${i}`} />
                <div className="grid min-w-0 flex-1 gap-x-8 gap-y-3 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-baseline gap-x-2.5">
                      <span className="font-ko text-[22px] font-bold leading-snug">{v.ko}</span>
                      <span className="text-sm text-ink-mute">{v.roman}</span>
                    </p>
                    {hidden ? (
                      <button
                        onClick={() => setShown((s) => new Set(s).add(i))}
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
                    <SpeakButton text={v.example} id={`ve:${unitId}:${i}`} size="sm" />
                  </div>
                </div>
              </li>
            );
          })}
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
          <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${((idx + 1) / vocab.length) * 100}%` }} />
        </div>
        <span className="text-sm font-semibold tabular-nums text-ink-mute">
          {idx + 1}/{vocab.length}
        </span>
      </div>

      {/* key: a new card starts face up instead of showing its back while turning */}
      <div key={idx} className="flip cursor-pointer select-none" onClick={() => setFlipped((f) => !f)}>
        <div className={`flip-inner ${flipped ? 'flipped' : ''}`}>
          <div className={`${face} bg-accent-soft ${flipped ? 'pointer-events-none' : ''}`} aria-hidden={flipped}>
            <div className="font-ko text-5xl font-extrabold tracking-tight sm:text-7xl">{card.ko}</div>
            <div className="mb-7 mt-4 text-lg text-ink-soft">{card.roman}</div>
            <SpeakButton text={card.ko} id={`fc:${card.ko}`} size="lg" />
          </div>
          <div className={`${face} border border-line bg-white shadow-lift ${flipped ? '' : 'pointer-events-none'}`} aria-hidden={!flipped}>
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
