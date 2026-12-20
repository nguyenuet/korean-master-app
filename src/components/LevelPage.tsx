import { Check } from 'lucide-react';
import { useProgress } from '../services/progress';
import type { Level, UnitOutline } from '../types';
import { Cover } from './Cover';

export function LevelPage({ level, onGo }: { level: Level; onGo: (to: string) => void }) {
  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{level.name}</h1>
      <p className="mt-2 text-lg text-ink-soft">{level.description}</p>

      <Lessons units={level.units.slice(0, 15)} onGo={onGo} />
      <h2 className="mt-12 text-2xl font-extrabold tracking-tight">Mở rộng và ôn tập</h2>
      <Lessons units={level.units.slice(15)} onGo={onGo} />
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
            <button onClick={() => onGo(u.id)} className="group flex w-full items-center gap-4 text-left sm:block">
              <span className="relative block w-28 shrink-0 overflow-hidden rounded-2xl sm:w-full">
                <Cover
                  text={u.titleKo}
                  level={u.level}
                  className="aspect-[3/2] w-full transition-transform duration-500 group-hover:scale-105"
                />
                {ok && (
                  <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-white text-good shadow-lift">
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
