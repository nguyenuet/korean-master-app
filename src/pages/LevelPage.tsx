import { ArrowRight, Check } from 'lucide-react';
import { Cover } from '../components/ui/Cover';
import { examPassed } from '../lib/grading';
import { paths } from '../routes';
import { EXAM_SIZE, examId } from '../services/exam';
import { useProgress } from '../services/progress';
import { themeOf } from '../theme';
import type { Level, UnitOutline } from '../types';

export function LevelPage({ level, onGo }: { level: Level; onGo: (to: string) => void }) {
  const { progress } = useProgress();
  const t = themeOf(level.id);
  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{level.name}</h1>
      <p className="mt-2 text-lg text-ink-soft">{level.description}</p>

      {level.id === 1 && (
        <button
          onClick={() => onGo(paths.hangul)}
          className="group mt-6 flex w-full items-center gap-4 rounded-3xl bg-canvas p-4 text-left transition-colors hover:bg-ink/[0.06] sm:p-5"
        >
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-ink font-ko text-2xl font-extrabold text-surface">가</span>
          <span className="flex-1 text-lg font-bold">Bảng chữ Hangul</span>
          <ArrowRight className="h-5 w-5 shrink-0 text-ink-mute transition-transform group-hover:translate-x-1" />
        </button>
      )}

      <Lessons units={level.units.slice(0, 15)} onGo={onGo} />
      <h2 className="mt-12 text-2xl font-extrabold tracking-tight">Mở rộng và ôn tập</h2>
      <Lessons units={level.units.slice(15)} onGo={onGo} />

      <button
        onClick={() => onGo(paths.exam(level.id))}
        className="group mt-12 flex w-full items-center overflow-hidden rounded-[28px] text-left"
        style={{ background: t.cover[0], color: t.on }}
      >
        <span className="min-w-0 flex-1 p-6 sm:p-9">
          {examPassed(progress.units[examId(level.id)]?.best_score) && (
            <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-[#fff] px-2.5 py-0.5 text-[13px] font-semibold text-[#12865a]">
              <Check className="h-3.5 w-3.5" strokeWidth={3.5} /> Đã đạt
            </span>
          )}
          <span className="block text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">Kiểm tra cuối cấp</span>
          <span className="mt-1 block text-[15px] font-medium sm:text-base">{EXAM_SIZE} câu</span>
          <span className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#fff] px-5 text-[15px] font-semibold text-night">
            Vào thi <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </span>
        <Cover text="종합시험" level={level.id} cols={4} rows={2} className="hidden h-56 w-[46%] shrink-0 sm:block" />
      </button>
    </div>
  );
}

function Lessons({ units, onGo }: { units: UnitOutline[]; onGo: (to: string) => void }) {
  const { progress } = useProgress();
  return (
    <ul className="mt-6 grid gap-x-6 gap-y-3 sm:grid-cols-2 sm:gap-y-8 md:grid-cols-3 xl:grid-cols-4">
      {units.map((u) => {
        const ok = !!progress.units[u.id]?.completed;
        return (
          <li key={u.id}>
            <button onClick={() => onGo(paths.unit(u.id))} className="group flex w-full items-center gap-4 text-left sm:block">
              <span className="relative block w-28 shrink-0 overflow-hidden rounded-2xl sm:w-full">
                <Cover text={u.titleKo} level={u.level} className="aspect-[3/2] w-full transition-transform duration-500 group-hover:scale-105" />
                {ok && (
                  <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-[#fff] text-[#12865a] shadow-lift">
                    <Check className="h-4 w-4" strokeWidth={3.5} aria-label="Đã hoàn thành" />
                  </span>
                )}
              </span>
              <span className="min-w-0 sm:mt-3 sm:block">
                <span className="block text-sm font-semibold text-accent-text">Bài {u.number}</span>
                <span className="block text-[17px] font-bold leading-snug">{u.title}</span>
                <span className="mt-0.5 block font-ko text-sm text-ink-mute">{u.titleKo}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
