import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import type { Unit } from '../types';
import { AudioService } from '../services/audio';
import { AudioSpeed } from './SpeakButton';
import { VocabTab } from './VocabTab';
import { GrammarTab } from './GrammarTab';
import { DialogueTab } from './DialogueTab';
import { PracticeTab } from './PracticeTab';
import { useProgress } from '../services/progress';
import { LEVELS } from '../data/curriculum';

type Tab = 'vocab' | 'grammar' | 'dialogue' | 'practice';

const TABS: { id: Tab; label: string }[] = [
  { id: 'vocab', label: 'Từ vựng' },
  { id: 'grammar', label: 'Ngữ pháp' },
  { id: 'dialogue', label: 'Hội thoại' },
  { id: 'practice', label: 'Luyện tập' },
];

const ALL = LEVELS.flatMap((l) => l.units);

export function UnitView({ unit, onBack, onOpen }: { unit: Unit; onBack: () => void; onOpen: (id: string) => void }) {
  const [tab, setTab] = useState<Tab>('vocab');
  const { progress } = useProgress();
  const top = useRef<HTMLDivElement>(null);
  const nextUnit = ALL[ALL.findIndex((u) => u.id === unit.id) + 1];
  const nextTab = TABS[TABS.findIndex((t) => t.id === tab) + 1];

  const switchTab = (t: Tab) => {
    AudioService.stop();
    setTab(t);
    // Start the new tab from its beginning when the reader has scrolled past the header
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView();
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="-ml-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-ink-soft hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" /> Lộ trình
        </button>
        <AudioSpeed />
      </div>

      <div className="mt-5">
        <p className="flex items-center gap-2 text-sm text-ink-mute">
          {LEVELS[unit.level - 1].name}, bài {unit.number}
          {progress.units[unit.id]?.completed && (
            <span className="inline-flex items-center gap-1 font-medium text-brand-600">
              <Check className="h-4 w-4" strokeWidth={3} /> Đã hoàn thành
            </span>
          )}
        </p>
        <h1 className="mt-1 font-ko text-4xl font-bold tracking-tight sm:text-5xl">{unit.titleKo}</h1>
        <p className="mt-2 text-lg text-ink-soft">{unit.title}</p>
      </div>

      <div ref={top} className="h-6" />
      <div className="sticky top-0 z-20 -mx-4 border-b border-line bg-paper px-4 sm:mx-0 sm:px-0">
        <div className="grid grid-cols-4" role="tablist" aria-label="Nội dung bài học">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => switchTab(t.id)}
              className={`-mb-px min-h-[52px] border-b-2 text-sm font-semibold transition-colors sm:text-base ${
                tab === t.id ? 'border-brand-600 text-brand-700' : 'border-transparent text-ink-mute hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-6" role="tabpanel">
        {tab === 'vocab' && <VocabTab vocab={unit.vocab} unitId={unit.id} />}
        {tab === 'grammar' && <GrammarTab grammar={unit.grammar} unitId={unit.id} />}
        {tab === 'dialogue' && <DialogueTab dialogue={unit.dialogue} unitId={unit.id} />}
        {tab === 'practice' && (
          <PracticeTab
            exercises={unit.exercises}
            unitId={unit.id}
            onFinish={onBack}
            onNextUnit={nextUnit && (() => onOpen(nextUnit.id))}
          />
        )}
      </div>

      {nextTab && (
        <div className="mt-8 flex justify-end">
          <button onClick={() => switchTab(nextTab.id)} className="btn-primary">
            {nextTab.label} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
