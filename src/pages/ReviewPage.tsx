import { Marked } from '../components/ui/Marked';
import { useEffect, useState } from 'react';
import { ArrowRight, Undo2 } from 'lucide-react';
import { KoreanInput } from '../components/ui/KoreanInput';
import { Loading } from '../components/ui/Loading';
import { AudioSpeed, SpeakButton } from '../components/ui/SpeakButton';
import { SwipeCard } from '../components/ui/SwipeCard';
import { paths } from '../routes';
import { findWords, sourceOfWord, unitIdOf, type SavedWord } from '../services/collections';
import { progressStore, useProgress } from '../services/progress';
import { addDays, dayOf } from '../lib/dates';
import { dueKeys, nextSession, saveAnswer, undoAnswer } from '../services/reviews';
import type { Review } from '../shared/reviews';
import { useSources } from '../services/useUnits';
import { sameByEar } from '../lib/sameByEar';

/** Recall a word before turning it over; forgotten words come back until each was remembered once */
export function ReviewPage({ onGo }: { onGo: (to: string) => void }) {
  const { progress } = useProgress();
  const [keys, setKeys] = useState(() => nextSession(progress.reviews));
  const { units, failed } = useSources(keys.map(unitIdOf));
  const due = dueKeys(progress.reviews).length;

  // Words may join just after the page opens
  useEffect(() => {
    if (!keys.length && due) setKeys(nextSession(progress.reviews));
  }, [due]);

  if (!keys.length) {
    // New words held back for today come tomorrow
    const today = dayOf();
    const upcoming = Object.values(progress.reviews)
      .map((r) => (r[1] <= today ? addDays(today, 1) : r[1]))
      .sort()[0];
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Ôn từ</h1>
        <div className="mt-8 rounded-3xl bg-canvas px-6 py-14 text-center">
          <p className="text-lg font-bold">{upcoming ? 'Hôm nay không còn từ nào cần ôn' : 'Chưa có từ nào'}</p>
          <p className="mt-1.5 text-base text-ink-soft">
            {upcoming
              ? `Lượt tới: ${new Date(`${upcoming}T00:00`).toLocaleDateString('vi-VN')}`
              : 'Nộp bài luyện tập của một bài học để từ của bài đó vào đây.'}
          </p>
          <button onClick={() => onGo(paths.home)} className="btn-quiet mt-6">
            Chọn bài học
          </button>
        </div>
      </div>
    );
  }
  if (!units) return <Loading failed={failed} what="từ cần ôn" />;

  const words = findWords(keys, units);
  return <Session key={keys.join()} words={words} left={due} onMore={() => setKeys(nextSession(progress.reviews))} onHome={() => onGo(paths.home)} />;
}

/** What the session looked like before an answer; `review` only if that answer changed the calendar */
type Before = { queue: SavedWord[]; missed: Set<string>; review?: Review };

function Session({ words, left, onMore, onHome }: { words: SavedWord[]; left: number; onMore: () => void; onHome: () => void }) {
  const [queue, setQueue] = useState(words);
  const [missed, setMissed] = useState<Set<string>>(new Set());
  /** ask: the word alone; open: turned over; learn: marked as forgotten, the answer stays until the learner goes on */
  const [phase, setPhase] = useState<'ask' | 'open' | 'learn'>('ask');
  const [turn, setTurn] = useState(0);
  const [history, setHistory] = useState<Before[]>([]);
  /** Asked from Vietnamese, the word can be typed; `ok` once it has been checked */
  const [typed, setTyped] = useState<{ text: string; ok?: boolean }>({ text: '' });
  const current = queue[0];

  const next = (remembered: boolean) => {
    const rest = queue.slice(1);
    setQueue(remembered ? rest : [...rest, current]);
    setPhase('ask');
    setTyped({ text: '' });
    setTurn((t) => t + 1);
    if (remembered && !rest.length) progressStore.markStudied();
  };

  const answer = (remembered: boolean) => {
    if (phase === 'learn') return next(false);
    // Only the first answer counts for the calendar
    const counts = !missed.has(current.key);
    setHistory((h) => [...h, { queue, missed, review: counts ? progressStore.get().progress.reviews[current.key] : undefined }]);
    if (counts) saveAnswer(current.key, remembered);
    if (!remembered) setMissed((m) => new Set(m).add(current.key));
    if (!remembered && phase === 'ask') setPhase('learn');
    else next(remembered);
  };

  const undo = () => {
    const before = history[history.length - 1];
    if (!before) return;
    if (before.review) undoAnswer(before.queue[0].key, before.review);
    setQueue(before.queue);
    setMissed(before.missed);
    setHistory((h) => h.slice(0, -1));
    setPhase('ask');
    setTyped({ text: '' });
    setTurn((t) => t + 1);
  };

  /** A typed word answers by itself: right opens the card, wrong counts as forgotten */
  const check = () => {
    if (!typed.text.trim()) return setPhase('open');
    const ok = sameByEar(typed.text, current.vocab.ko);
    setTyped((t) => ({ ...t, ok }));
    if (ok) setPhase('open');
    else answer(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, [role=dialog]')) return;
      // A card thrown away is still answering
      if (document.querySelector('[data-leaving]')) return;
      if (e.key === 'Backspace') undo();
      else if (!current || (e.target as HTMLElement).closest('[data-undo]')) return;
      else if (e.key === ' ' || e.key === 'Enter') {
        if (phase === 'ask') setPhase('open');
        else if (phase === 'learn') next(false);
        else if (typed.ok) answer(true);
      } else if (e.key === 'ArrowLeft' || e.key === '1') answer(false);
      else if (e.key === 'ArrowRight' || e.key === '2') answer(true);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!current) {
    return (
      <div className="mx-auto max-w-2xl animate-pop rounded-[28px] bg-accent-soft px-6 py-12 text-center">
        <p className="text-7xl font-extrabold tabular-nums tracking-tight">
          {words.length - missed.size}/{words.length}
        </p>
        <h1 className="mt-3 text-2xl font-extrabold">Nhớ ngay lần đầu</h1>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          {left > 0 && (
            <button onClick={onMore} className="btn-primary">
              Ôn tiếp {left} từ <ArrowRight className="h-4 w-4" />
            </button>
          )}
          <button onClick={onHome} className={left > 0 ? 'btn-quiet' : 'btn-primary'}>
            Về trang chủ
          </button>
        </div>
        <button onClick={undo} className="mt-4 inline-flex min-h-[44px] items-center gap-2 px-3 text-[15px] font-semibold text-ink-soft">
          <Undo2 className="h-[18px] w-[18px]" /> Quay lại từ trước
        </button>
      </div>
    );
  }

  const { key, vocab: v } = current;
  const open = phase !== 'ask';
  // Words already known well are asked the harder way round, from Vietnamese
  const fromVi = (progressStore.get().progress.reviews[key]?.[0] ?? 0) >= 2 && !missed.has(key);
  const done = words.length - new Set(queue.map((w) => w.key)).size;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-5 flex items-center gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight">Ôn từ</h1>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/[0.07]">
          <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${(done / words.length) * 100}%` }} />
        </div>
        <span className="text-sm font-semibold tabular-nums text-ink-mute">
          {done}/{words.length}
        </span>
        <span className="hidden sm:block">
          <AudioSpeed />
        </span>
      </div>

      <SwipeCard
        key={turn}
        labels={phase === 'learn' ? { left: 'Tiếp', right: 'Tiếp' } : { left: 'Chưa nhớ', right: 'Nhớ' }}
        staysOn={phase === 'ask' ? 'left' : undefined}
        onSwipe={(side) => answer(side === 'right')}
        onTap={() => (phase === 'ask' ? setPhase('open') : phase === 'learn' && next(false))}
      >
        {fromVi && !open ? (
          <p className="text-3xl font-extrabold sm:text-4xl">{v.vi}</p>
        ) : (
          <>
            <p className="font-ko text-5xl font-extrabold tracking-tight sm:text-6xl">{v.ko}</p>
            <div className="mt-5">
              <SpeakButton text={v.ko} id={`rv:${key}`} size="lg" />
            </div>
          </>
        )}
        {open && typed.ok !== undefined && (
          <p className={`mt-4 font-ko text-lg font-semibold ${typed.ok ? 'text-good' : 'text-bad line-through'}`}>{typed.text}</p>
        )}
        {open && (
          <div className="mt-6 w-full animate-pop border-t border-ink/10 pt-6">
            <p className="text-2xl font-extrabold">{v.vi}</p>
            <p className="mt-1 text-[15px] text-ink-mute">{v.roman}</p>
            <p className="mt-5 font-ko text-lg font-medium">
              <Marked text={v.example} />
            </p>
            <p className="mt-0.5 text-[15px] text-ink-soft">{v.exampleVi}</p>
            <p className="mt-4 text-[13px] text-ink-mute">{sourceOfWord(key)}</p>
          </div>
        )}
        {!open && <button className="mt-8 min-h-[44px] px-4 text-[15px] font-semibold text-accent-text">Xem đáp án</button>}
      </SwipeCard>

      {fromVi && phase === 'ask' && (
        <div className="mt-4">
          <KoreanInput key={turn} value={typed.text} onChange={(text) => setTyped({ text })} onEnter={check} label="Gõ từ tiếng Hàn" />
        </div>
      )}

      <div className="mt-4 flex justify-center py-2">
        <button
          data-undo
          onClick={undo}
          disabled={!history.length}
          aria-label="Quay lại từ trước"
          title="Quay lại từ trước"
          className="grid h-14 w-14 place-items-center rounded-full bg-raised text-ink ring-1 ring-line transition-opacity hover:bg-canvas disabled:opacity-30"
        >
          <Undo2 className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}
