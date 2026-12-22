import { useRef, useState } from 'react';
import { ArrowRight, BookOpen, Check, Headphones, Languages, PencilLine } from 'lucide-react';
import { DialogueTab } from '../components/lesson/DialogueTab';
import { GrammarTab } from '../components/lesson/GrammarTab';
import { VocabTab } from '../components/lesson/VocabTab';
import { Practice } from '../components/practice/Practice';
import { Cover } from '../components/ui/Cover';
import { AudioSpeed } from '../components/ui/SpeakButton';
import { ALL_UNITS } from '../data/curriculum';
import { paths } from '../routes';
import { AudioService } from '../services/audio';
import { vocabKey } from '../services/collections';
import { progressStore, useProgress } from '../services/progress';
import type { Answer } from '../lib/grading';
import type { Unit } from '../types';

type Tab = 'vocab' | 'grammar' | 'dialogue' | 'practice';

/** Answers given so far survive a look at another tab or a reload */
const draftKey = (id: string) => `km_practice_${id}`;
function readDraft(id: string): Record<number, Answer> {
  try {
    const draft = JSON.parse(sessionStorage.getItem(draftKey(id)) ?? '{}');
    return draft && typeof draft === 'object' && !Array.isArray(draft) ? draft : {};
  } catch {
    return {};
  }
}
function saveDraft(id: string, answers: Record<number, Answer>) {
  try {
    if (Object.keys(answers).length) sessionStorage.setItem(draftKey(id), JSON.stringify(answers));
    else sessionStorage.removeItem(draftKey(id));
  } catch {
    /* storage blocked: the answers last until the tab changes */
  }
}

const TABS: { id: Tab; label: string; icon: typeof BookOpen }[] = [
  { id: 'vocab', label: 'Từ vựng', icon: Languages },
  { id: 'grammar', label: 'Ngữ pháp', icon: BookOpen },
  { id: 'dialogue', label: 'Hội thoại', icon: Headphones },
  { id: 'practice', label: 'Luyện tập', icon: PencilLine },
];

export function UnitPage({ unit, onGo }: { unit: Unit; onGo: (to: string) => void }) {
  const [tab, setTab] = useState<Tab>('vocab');
  const { progress } = useProgress();
  const top = useRef<HTMLDivElement>(null);
  const nextUnit = ALL_UNITS[ALL_UNITS.findIndex((u) => u.id === unit.id) + 1];
  const nextTab = TABS[TABS.findIndex((t) => t.id === tab) + 1];

  const switchTab = (t: Tab) => {
    AudioService.stop();
    setTab(t);
    // Start the new tab from its beginning when the reader has scrolled past the header
    const y = top.current?.getBoundingClientRect().top ?? 0;
    if (y < 64) window.scrollBy({ top: y - 64 });
  };

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex items-center gap-8">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] font-semibold text-accent-text">
            Bài {unit.number}
            {progress.units[unit.id]?.completed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-good-soft px-2.5 py-0.5 text-[13px] text-good">
                <Check className="h-3.5 w-3.5" strokeWidth={3.5} /> Đã hoàn thành
              </span>
            )}
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold leading-tight tracking-tight sm:text-[44px]">{unit.title}</h1>
          <p className="mt-1.5 font-ko text-xl font-medium text-ink-mute">{unit.titleKo}</p>
        </div>
        {/* While practising, the questions and their options come first */}
        {tab !== 'practice' && <Cover text={unit.titleKo} level={unit.level} className="hidden h-40 w-60 shrink-0 rounded-3xl sm:block" />}
      </div>

      <div ref={top} className="h-6" />
      <div className="sticky top-16 z-10 -mx-4 border-b border-line bg-surface px-4 sm:mx-0 sm:px-0">
        <div className="grid grid-cols-4 sm:flex sm:gap-8" role="tablist" aria-label="Nội dung bài học">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => switchTab(id)}
              className={`-mb-px flex min-h-[56px] flex-col items-center justify-center gap-1 whitespace-nowrap border-b-[3px] text-[13px] font-bold transition-colors sm:flex-row sm:gap-2 sm:text-base ${
                tab === id ? 'border-accent text-ink' : 'border-transparent text-ink-mute hover:text-ink'
              }`}
            >
              <Icon className={`h-[18px] w-[18px] ${tab === id ? 'text-accent' : ''}`} />
              {label}
            </button>
          ))}
          <div className="ml-auto hidden items-center sm:flex">
            <AudioSpeed />
          </div>
        </div>
      </div>

      <div className="pt-6 sm:pt-8" role="tabpanel">
        {tab === 'vocab' && <VocabTab words={unit.vocab.map((vocab) => ({ key: vocabKey(unit.id, vocab.ko), vocab }))} />}
        {tab === 'grammar' && <GrammarTab grammar={unit.grammar} unitId={unit.id} />}
        {tab === 'dialogue' && <DialogueTab dialogue={unit.dialogue} unitId={unit.id} />}
        {tab === 'practice' && (
          <Practice
            exercises={unit.exercises}
            initialAnswers={readDraft(unit.id)}
            onAnswers={(answers) => saveDraft(unit.id, answers)}
            onSubmit={(score, passed) => {
              saveDraft(unit.id, {});
              progressStore.completeUnit(unit.id, score, passed);
            }}
            texts={{ pass: 'Hoàn thành bài học', fail: 'Chưa đạt, làm lại nhé', need: 'Đúng từ 8 câu là hoàn thành bài.' }}
            back={{ label: 'Về lộ trình', run: () => onGo(paths.level(unit.level)) }}
            next={
              nextUnit?.level === unit.level
                ? { label: 'Bài tiếp theo', run: () => onGo(paths.unit(nextUnit.id)) }
                : { label: 'Kiểm tra cuối cấp', run: () => onGo(paths.exam(unit.level)) }
            }
          />
        )}
      </div>

      {nextTab && (
        <div className="mt-10 flex justify-end">
          <button onClick={() => switchTab(nextTab.id)} className="btn-primary min-h-[52px] px-7 text-base">
            {nextTab.label} <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}
