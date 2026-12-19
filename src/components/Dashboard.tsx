import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { LEVELS } from '../data/curriculum';
import { useProgress } from '../services/progress';
import type { UnitOutline } from '../types';
import { StreakCalendar } from './StreakCalendar';

const ALL = LEVELS.flatMap((l) => l.units);

export function Dashboard({
  lastUnit,
  onSelectUnit,
  onOpenSync,
}: {
  lastUnit: string | null;
  onSelectUnit: (id: string) => void;
  onOpenSync: () => void;
}) {
  const { progress } = useProgress();
  const done = (id: string) => !!progress.units[id]?.completed;

  // Resume the last opened lesson, or the next unfinished one after it
  const from = Math.max(0, ALL.findIndex((u) => u.id === lastUnit));
  const next = ALL.slice(from).find((u) => !done(u.id)) ?? ALL.find((u) => !done(u.id)) ?? ALL[0];
  const started = lastUnit !== null || Object.keys(progress.units).length > 0;

  const [levelId, setLevelId] = useState(next.level);
  const level = LEVELS.find((l) => l.id === levelId)!;

  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-3xl bg-brand-600 text-white">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 top-1/2 hidden -translate-y-1/2 select-none whitespace-nowrap font-ko text-[15rem] font-bold leading-none text-white/[0.07] sm:block"
        >
          {next.titleKo.slice(0, 2)}
        </span>
        <div className="relative p-6 sm:p-10">
          <p className="text-sm text-brand-100">
            {LEVELS[next.level - 1].name}, bài {next.number}
          </p>
          <h1 className="mt-2 font-ko text-4xl font-bold tracking-tight sm:text-5xl">{next.titleKo}</h1>
          <p className="mt-2 text-lg text-brand-100">{next.title}</p>
          <button
            onClick={() => onSelectUnit(next.id)}
            className="btn mt-7 bg-white text-brand-800 hover:bg-brand-50"
          >
            {started ? 'Học tiếp' : 'Bắt đầu học'} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <StreakCalendar activity={progress.activity} streak={progress.streak} />

      <section>
        <h2 className="text-2xl font-bold tracking-tight">Lộ trình học</h2>
        <div className="mt-4 grid grid-cols-4 border-b border-line" role="tablist" aria-label="Chọn cấp độ">
          {LEVELS.map((l) => (
            <button
              key={l.id}
              role="tab"
              aria-selected={l.id === levelId}
              onClick={() => setLevelId(l.id)}
              className={`-mb-px min-h-[48px] whitespace-nowrap border-b-2 text-[13px] font-semibold tracking-tight transition-colors sm:text-base sm:tracking-normal ${
                l.id === levelId ? 'border-brand-600 text-brand-700' : 'border-transparent text-ink-mute hover:text-ink'
              }`}
            >
              {l.name}
            </button>
          ))}
        </div>
        <p className="mt-4 text-sm text-ink-mute">{level.description}</p>

        <LessonGrid units={level.units.slice(0, 15)} done={done} onSelect={onSelectUnit} />
        <h3 className="mt-8 text-sm font-semibold text-ink-soft">Mở rộng và ôn tập</h3>
        <LessonGrid units={level.units.slice(15)} done={done} onSelect={onSelectUnit} />
      </section>

      {!progress.username && (
        <p className="text-center text-sm text-ink-mute">
          Tiến độ đang lưu trên máy này.{' '}
          <button onClick={onOpenSync} className="font-semibold text-brand-700 underline underline-offset-4">
            Đồng bộ sang máy khác
          </button>
        </p>
      )}
    </div>
  );
}

function LessonGrid({
  units,
  done,
  onSelect,
}: {
  units: UnitOutline[];
  done: (id: string) => boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      {units.map((u) => {
        const ok = done(u.id);
        return (
          <button
            key={u.id}
            onClick={() => onSelect(u.id)}
            className="card group flex items-center gap-4 p-4 text-left transition hover:border-brand-300 hover:shadow-lift"
          >
            <span
              aria-hidden="true"
              className={`relative grid h-14 w-14 shrink-0 place-items-center rounded-xl font-ko text-2xl font-bold transition-colors ${
                ok ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-700 group-hover:bg-brand-100'
              }`}
            >
              {u.titleKo[0]}
              {ok && (
                <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full border-2 border-white bg-ember-500 text-white">
                  <Check className="h-3 w-3" strokeWidth={3.5} />
                </span>
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-base font-semibold">{u.title}</span>
              <span className="mt-0.5 block truncate text-sm text-ink-mute">
                Bài {u.number} · <span className="font-ko">{u.titleKo}</span>
              </span>
              {ok && <span className="sr-only">Đã hoàn thành</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
