import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowRight, Check, Keyboard, RotateCcw } from 'lucide-react';
import { DialogueBubble } from '../components/lesson/DialogueBubble';
import { DialoguePlayer } from '../components/lesson/DialoguePlayer';
import { HangulKeyboard } from '../components/ui/HangulKeyboard';
import { Loading } from '../components/ui/Loading';
import { AudioSpeed, SpeakButton, useAudioState } from '../components/ui/SpeakButton';
import { DICTATION_LEVELS, dictationId, loadDictations, partsOf, sameByEar, spokenText, type Dictation } from '../data/dictation';
import { lessonPassed, percent } from '../lib/grading';
import { eraseLetter, letterOfKey, typeLetter } from '../lib/hangulInput';
import { paths } from '../routes';
import { AudioService } from '../services/audio';
import { progressStore, useProgress } from '../services/progress';

/** The conversations of a level, or one of them */
export function DictationPage({ level, number, onGo }: { level: number; number?: number; onGo: (to: string) => void }) {
  const [list, setList] = useState<Dictation[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    loadDictations(level).then(setList, () => setFailed(true));
  }, [level]);

  if (!list) return <Loading failed={failed} what="hội thoại" />;
  const item = number ? list[number - 1] : undefined;
  if (!item || !number) return <List level={level} list={list} onGo={onGo} />;
  return (
    <Exercise
      item={item}
      id={dictationId(level, number)}
      onNext={number < list.length ? () => onGo(paths.dictation(level, number + 1)) : undefined}
      onList={() => onGo(paths.dictation(level))}
    />
  );
}

function List({ level, list, onGo }: { level: number; list: Dictation[]; onGo: (to: string) => void }) {
  const { progress } = useProgress();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Nghe chép</h1>
      <div className="seg mt-6" role="group" aria-label="Cấp độ">
        {DICTATION_LEVELS.map((l) => (
          <button key={l.id} aria-pressed={l.id === level} onClick={() => onGo(paths.dictation(l.id))}>
            {l.name}
          </button>
        ))}
      </div>
      <ol className="mt-6 divide-y divide-line">
        {list.map((d, i) => {
          const result = progress.units[dictationId(level, i + 1)];
          return (
            <li key={i}>
              <button
                onClick={() => onGo(paths.dictation(level, i + 1))}
                className="group flex min-h-[76px] w-full items-center gap-4 py-3 text-left"
              >
                <span
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-base font-bold tabular-nums ${
                    result?.completed ? 'bg-good text-white' : 'bg-canvas text-ink-soft'
                  }`}
                >
                  {result?.completed ? <Check className="h-5 w-5" strokeWidth={3} aria-label="Đã hoàn thành" /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-accent-text">{d.topic}</span>
                  <span className="block text-[17px] font-bold leading-snug">{d.title}</span>
                  <span className="block font-ko text-sm text-ink-mute">{d.titleKo}</span>
                </span>
                {result && <span className="text-sm font-semibold tabular-nums text-ink-mute">{result.best_score}%</span>}
                <ArrowRight className="h-5 w-5 shrink-0 text-ink-mute transition-transform group-hover:translate-x-1" />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Unfinished answers survive a reload */
const draftKey = (id: string) => `km_draft_${id}`;
function readDraft(id: string): string[] {
  try {
    const draft = JSON.parse(sessionStorage.getItem(draftKey(id)) ?? '[]');
    return Array.isArray(draft) ? draft.map((s) => (typeof s === 'string' ? s : '')) : [];
  } catch {
    return [];
  }
}

function Exercise({ item, id, onNext, onList }: { item: Dictation; id: string; onNext?: () => void; onList: () => void }) {
  const [typed, setTyped] = useState(() => readDraft(id));
  const [done, setDone] = useState(false);
  const [sure, setSure] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const focused = useRef(0);
  const audio = useAudioState();

  const lines = partsOf(item.lines);
  const gaps = lines.flat().filter((p) => p.gap !== undefined);
  const right = gaps.filter((p, i) => sameByEar(typed[i], p.text)).length;
  const empty = gaps.filter((_, i) => !typed[i]?.trim()).length;
  const ids = item.lines.map((_, i) => `${id}:${i}`);

  const write = (gap: number, change: (s: string) => string) => {
    setSure(false);
    setTyped((all) => gaps.map((_, i) => (i === gap ? change(all[i] ?? '') : (all[i] ?? ''))));
  };
  useEffect(() => {
    if (!done) sessionStorage.setItem(draftKey(id), JSON.stringify(typed));
  }, [typed, done]);

  const focus = (gap: number) => inputs.current[Math.min(gap, gaps.length - 1)]?.focus();

  const onKey = (e: KeyboardEvent<HTMLInputElement>, gap: number) => {
    if (e.nativeEvent.isComposing) return;
    const plain = keyboard && !e.ctrlKey && !e.metaKey && !e.altKey;
    const letter = plain ? letterOfKey(e.key) : undefined;
    if (e.key === 'Enter') focus(gap + 1);
    else if (letter) write(gap, (s) => typeLetter(s, letter));
    else if (plain && e.key === 'Backspace') write(gap, eraseLetter);
    else return;
    e.preventDefault();
  };

  const submit = () => {
    if (empty && !sure) return setSure(true);
    AudioService.stop();
    sessionStorage.removeItem(draftKey(id));
    const score = percent(right, gaps.length);
    progressStore.completeUnit(id, score, lessonPassed(score));
    setDone(true);
    setKeyboard(false);
    window.scrollTo({ top: 0 });
  };

  const again = () => {
    AudioService.stop();
    setTyped([]);
    setDone(false);
    setSure(false);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className={`mx-auto max-w-3xl ${keyboard ? 'pb-64' : ''}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-accent-text">{item.topic}</p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight sm:text-4xl">{item.title}</h1>
          <p className="mt-1 font-ko text-lg text-ink-mute">{item.titleKo}</p>
        </div>
        <AudioSpeed />
      </div>

      {done && (
        <div className="mt-6 flex animate-pop flex-wrap items-center justify-between gap-4 rounded-[28px] bg-accent-soft p-6">
          <p className="text-5xl font-extrabold tabular-nums tracking-tight">
            {right}/{gaps.length}
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button onClick={again} className="btn-quiet">
              <RotateCcw className="h-4 w-4" /> Làm lại
            </button>
            <button onClick={onNext ?? onList} className="btn-primary">
              {onNext ? 'Bài tiếp' : 'Về danh sách'} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <div className="sticky top-16 z-[5] -mx-4 mt-4 bg-surface px-4 py-2 sm:mx-0 sm:px-0">
        <DialoguePlayer dialogue={item} ids={ids}>
          {!done && (
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setKeyboard((k) => !k);
                focus(focused.current);
              }}
              aria-pressed={keyboard}
              aria-label="Bàn phím tiếng Hàn"
              title="Bàn phím tiếng Hàn"
              className={`-mr-3.5 flex h-11 items-center gap-1.5 rounded-full px-3 font-ko font-bold ${
                keyboard ? 'bg-ink text-surface' : 'text-ink-soft hover:bg-ink/5'
              }`}
            >
              <Keyboard className="h-5 w-5" /> 한
            </button>
          )}
        </DialoguePlayer>
      </div>

      {/* Listening again must not take the cursor out of the gap */}
      <ol className="mt-6 space-y-6" onMouseDown={(e) => (e.target as HTMLElement).closest('button') && e.preventDefault()}>
        {item.lines.map((line, i) => (
          <DialogueBubble key={i} dialogue={item} line={line} active={audio.playingId === ids[i]}>
            <div className="min-w-0 py-1">
              <p className="font-ko text-lg font-medium leading-[2.2]">
                {lines[i].map(({ text, gap }, k) => {
                  if (gap === undefined) return <span key={k}>{text}</span>;
                  if (done) return <Corrected key={k} typed={typed[gap]} right={text} />;
                  return (
                    <input
                      key={k}
                      ref={(el) => {
                        inputs.current[gap] = el;
                      }}
                      value={typed[gap] ?? ''}
                      onChange={(e) => write(gap, () => e.target.value)}
                      onKeyDown={(e) => onKey(e, gap)}
                      onFocus={() => {
                        focused.current = gap;
                      }}
                      inputMode={keyboard ? 'none' : 'text'}
                      enterKeyHint="next"
                      lang="ko"
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      aria-label={`Chỗ trống ${gap + 1}`}
                      placeholder="······"
                      style={{ width: `${Math.max(4, text.length * 0.95 + 1.2)}em` }}
                      className="mx-0.5 h-9 max-w-full scroll-mb-72 scroll-mt-40 rounded-lg border border-line bg-raised px-2 text-center text-lg font-semibold leading-none text-accent-text placeholder:text-ink-mute focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
                    />
                  );
                })}
              </p>
              {done && <p className="mt-1 text-[15px] leading-relaxed text-ink-mute">{line.vi}</p>}
            </div>
            <SpeakButton text={spokenText(line.ko)} id={ids[i]} voice={item.speakers[line.speaker].gender} size="sm" />
          </DialogueBubble>
        ))}
      </ol>

      {!done && (
        <div className="mt-8 flex justify-center">
          <button onClick={submit} className="btn-primary min-h-[52px] w-full px-8 text-base sm:w-auto">
            {sure ? `Còn ${empty} chỗ trống, vẫn nộp` : 'Nộp bài'}
          </button>
        </div>
      )}

      {keyboard && (
        <HangulKeyboard
          onLetter={(l) => write(focused.current, (s) => typeLetter(s, l))}
          onErase={() => write(focused.current, eraseLetter)}
          onSpace={() => write(focused.current, (s) => `${s} `)}
          onNext={() => focus(focused.current + 1)}
        />
      )}
    </div>
  );
}

function Corrected({ typed, right }: { typed?: string; right: string }) {
  const ok = sameByEar(typed, right);
  return (
    <>
      {!ok && typed?.trim() && <s className="mr-1.5 text-bad">{typed}</s>}
      <b className={ok ? 'text-good' : 'underline decoration-bad decoration-2 underline-offset-4'}>{right}</b>
    </>
  );
}
