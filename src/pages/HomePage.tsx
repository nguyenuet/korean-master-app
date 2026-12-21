import { ArrowRight, BookA, Brain, Headphones } from 'lucide-react';
import { Cover } from '../components/ui/Cover';
import { StreakCalendar } from '../components/ui/StreakCalendar';
import { ALL_UNITS, LEVELS } from '../data/curriculum';
import { paths } from '../routes';
import { useProgress } from '../services/progress';
import { dueKeys } from '../services/reviews';
import { themeOf } from '../theme';

export function HomePage({ lastUnit, onGo, onOpenAccount }: { lastUnit: string | null; onGo: (to: string) => void; onOpenAccount: () => void }) {
  const { progress } = useProgress();
  const done = (id: string) => !!progress.units[id]?.completed;

  // Resume the last opened lesson, or the next unfinished one after it
  const from = Math.max(
    0,
    ALL_UNITS.findIndex((u) => u.id === lastUnit),
  );
  const next = ALL_UNITS.slice(from).find((u) => !done(u.id)) ?? ALL_UNITS.find((u) => !done(u.id)) ?? ALL_UNITS[0];
  const started = lastUnit !== null || Object.keys(progress.units).length > 0;
  const due = dueKeys(progress.reviews).length;
  const t = themeOf(next.level);

  return (
    <div className="space-y-12">
      <section className="grid overflow-hidden rounded-[28px] md:grid-cols-[1fr_1.05fr]" style={{ background: t.cover[0], color: t.on }}>
        <div className="order-2 flex flex-col items-start justify-center p-6 sm:p-10 md:order-1">
          <p className="text-[15px] font-semibold">
            {LEVELS[next.level - 1].name}, bài {next.number}
          </p>
          <h1 className="mt-2 text-4xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl">{next.title}</h1>
          <p className="mt-2 font-ko text-xl font-semibold">{next.titleKo}</p>
          <button onClick={() => onGo(paths.unit(next.id))} className="btn mt-8 min-h-[52px] bg-[#fff] px-7 text-base text-night hover:bg-[#fff]/85">
            {started ? 'Học tiếp' : 'Bắt đầu học'} <ArrowRight className="h-5 w-5" />
          </button>
        </div>
        <Cover text={next.titleKo} level={next.level} cols={4} rows={3} className="order-1 h-44 w-full md:order-2 md:h-full md:min-h-[340px]" />
      </section>

      <div className="grid gap-3 sm:grid-cols-3">
        {due > 0 && (
          <button
            onClick={() => onGo(paths.review)}
            className="group flex w-full items-center gap-4 rounded-3xl bg-canvas p-5 text-left transition-colors hover:bg-ink/[0.06] sm:px-7 sm:col-span-3"
          >
            <Brain className="h-7 w-7 shrink-0" />
            <span className="flex-1 text-lg font-bold sm:text-xl">Ôn {due} từ hôm nay</span>
            <ArrowRight className="h-5 w-5 shrink-0 text-ink-mute transition-transform group-hover:translate-x-1" />
          </button>
        )}
        {[
          { to: paths.dictation(), name: 'Nghe chép', icon: <Headphones className="h-7 w-7 shrink-0" /> },
          { to: paths.words(), name: 'Từ vựng', icon: <BookA className="h-7 w-7 shrink-0" /> },
          { to: paths.hangul, name: 'Bảng chữ', icon: <span className="w-7 shrink-0 text-center font-ko text-2xl font-extrabold">가</span> },
        ].map(({ to, name, icon }) => (
          <button
            key={to}
            onClick={() => onGo(to)}
            className="group flex w-full items-center gap-4 rounded-3xl bg-canvas p-5 text-left transition-colors hover:bg-ink/[0.06] sm:px-7"
          >
            {icon}
            <span className="flex-1 text-lg font-bold sm:text-xl">{name}</span>
            <ArrowRight className="h-5 w-5 shrink-0 text-ink-mute transition-transform group-hover:translate-x-1" />
          </button>
        ))}
      </div>

      <section>
        <h2 className="text-2xl font-extrabold tracking-tight">Chọn cấp độ</h2>
        <div className="mt-5 grid grid-cols-2 items-start gap-x-4 gap-y-7 sm:gap-x-6 xl:grid-cols-3">
          {LEVELS.map((l) => (
            <button key={l.id} onClick={() => onGo(paths.level(l.id))} className="group text-left">
              <span className="block overflow-hidden rounded-2xl">
                <Cover
                  text={l.units[0].titleKo + l.units[1].titleKo}
                  level={l.id}
                  cols={4}
                  rows={2}
                  className="aspect-[2/1] w-full transition-transform duration-500 group-hover:scale-105"
                />
              </span>
              <span className="mt-3 flex items-baseline gap-2">
                <span className="text-lg font-extrabold">{l.name}</span>
                <span className="font-ko text-sm font-medium text-ink-mute">{l.nameKo}</span>
              </span>
              <span className="mt-0.5 block text-sm leading-relaxed text-ink-soft">{l.description}</span>
            </button>
          ))}
        </div>
      </section>

      <StreakCalendar activity={progress.activity} streak={progress.streak} />

      {!progress.username && (
        <p className="text-center text-sm text-ink-mute">
          Tiến độ đang lưu trên máy này.{' '}
          <button onClick={onOpenAccount} className="font-semibold text-ink underline underline-offset-4">
            Đồng bộ sang máy khác
          </button>
        </p>
      )}
    </div>
  );
}
