import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowRight, Keyboard, RotateCcw } from 'lucide-react';
import { DialogueBubble } from '../components/lesson/DialogueBubble';
import { DialoguePlayer } from '../components/lesson/DialoguePlayer';
import { LessonList } from '../components/topics/LessonList';
import { TopicGrid } from '../components/topics/TopicGrid';
import { HangulKeyboard } from '../components/ui/HangulKeyboard';
import { Loading } from '../components/ui/Loading';
import { AudioSpeed, SpeakButton, useAudioState } from '../components/ui/SpeakButton';
import { dictationId, loadDictations, partsOf, sameByEar, type Dictation } from '../data/dictation';
import { topicName } from '../data/topics';
import { plainText } from '../lib/marks';
import { lessonPassed, percent } from '../lib/grading';
import { eraseLetter, letterOfKey, typeLetter } from '../lib/hangulInput';
import { paths } from '../routes';
import { castDialogue } from '../shared/voices';
import { AudioService } from '../services/audio';
import { progressStore } from '../services/progress';
import { useLoaded } from '../services/useUnits';

interface Props {
  stage: number;
  topic?: string;
  /** Place in the file of the stage, not in the topic */
  number?: number;
  onGo: (to: string) => void;
}

/** Topics of a stage, the conversations of a topic, or one of them */
export function DictationPage({ stage, topic, number, onGo }: Props) {
  const { items, failed } = useLoaded([String(stage)], (id) => loadDictations(Number(id)));
  if (!items) return <Loading failed={failed} what="hội thoại" />;

  const all = items[0].map((d, i) => ({ ...d, number: i + 1, id: dictationId(stage, i + 1) }));
  if (!topic) {
    return (
      <TopicGrid
        title="Nghe chép"
        stage={stage}
        lessons={all}
        onStage={(s) => onGo(paths.dictation(s))}
        onTopic={(t) => onGo(paths.dictation(stage, t))}
      />
    );
  }
  const inTopic = all.filter((d) => d.topic === topic);
  const at = inTopic.findIndex((d) => d.number === number);
  const open = (d: { number: number }) => () => onGo(paths.dictation(stage, topic, d.number));
  if (at < 0) {
    return <LessonList stage={stage} topic={topic} lessons={inTopic.map((d) => ({ id: d.id, title: d.title, ko: d.titleKo, open: open(d) }))} />;
  }
  return (
    <Exercise
      item={inTopic[at]}
      id={inTopic[at].id}
      onNext={inTopic[at + 1] && open(inTopic[at + 1])}
      onList={() => onGo(paths.dictation(stage, topic))}
    />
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
          <p className="text-sm font-semibold text-accent-text">{topicName(item.topic)}</p>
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
              {onNext ? 'Bài tiếp' : 'Về chủ đề'} <ArrowRight className="h-4 w-4" />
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
                // After the field has switched keyboards, or the phone's own keyboard flashes up
                setTimeout(() => focus(focused.current));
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
            <SpeakButton text={plainText(line.ko)} id={ids[i]} voice={castDialogue(item.speakers)[line.speaker]} size="sm" />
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
