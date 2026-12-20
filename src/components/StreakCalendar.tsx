import { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, ChevronLeft, ChevronRight } from 'lucide-react';
import { longestStreak, todayStr } from '../services/progress';

const MONTHS = ['Th1', 'Th2', 'Th3', 'Th4', 'Th5', 'Th6', 'Th7', 'Th8', 'Th9', 'Th10', 'Th11', 'Th12'];
const ROW_LABELS = ['T2', '', 'T4', '', 'T6', '', 'CN']; // Monday-first rows
const CELL = 16; // 13px square + 3px gap

function fmt(d: Date) {
  return todayStr(d);
}

/** GitHub-style yearly heatmap of study days, with year switcher for all recent years */
export function StreakCalendar({ activity, streak }: { activity: string[]; streak: number }) {
  const today = todayStr();
  const currentYear = new Date().getFullYear();
  const activeSet = useMemo(() => new Set(activity), [activity]);

  const firstYear = useMemo(() => {
    const years = activity.map((d) => Number(d.slice(0, 4))).filter((y) => y > 2000);
    return Math.min(currentYear - 2, ...(years.length ? years : [currentYear]));
  }, [activity, currentYear]);

  const years = Array.from({ length: currentYear - firstYear + 1 }, (_, i) => currentYear - i);
  const [year, setYear] = useState(currentYear);

  const { weeks, monthCols, daysInYearActive } = useMemo(() => {
    const jan1 = new Date(year, 0, 1);
    const offset = (jan1.getDay() + 6) % 7; // Monday = 0
    const start = new Date(year, 0, 1 - offset);
    const dec31 = new Date(year, 11, 31);
    const weeksArr: { date: string; inYear: boolean }[][] = [];
    const monthColsArr: { col: number; label: string }[] = [];
    let cursor = new Date(start);
    let col = 0;
    let count = 0;
    while (cursor <= dec31) {
      const week: { date: string; inYear: boolean }[] = [];
      for (let r = 0; r < 7; r++) {
        const inYear = cursor.getFullYear() === year;
        const ds = fmt(cursor);
        if (inYear && cursor.getDate() === 1) monthColsArr.push({ col, label: MONTHS[cursor.getMonth()] });
        if (inYear && activeSet.has(ds)) count++;
        week.push({ date: ds, inYear });
        cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1);
      }
      weeksArr.push(week);
      col++;
    }
    return { weeks: weeksArr, monthCols: monthColsArr, daysInYearActive: count };
  }, [year, activeSet]);

  const best = useMemo(() => longestStreak(activity), [activity]);
  const yearIdx = years.indexOf(year);

  // On narrow screens the year does not fit: bring today's week into view
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const col = weeks.findIndex((w) => w.some((d) => d.inYear && d.date === today));
    el.scrollLeft = col < 0 ? 0 : 28 + (col + 3) * CELL - el.clientWidth;
  }, [weeks, today]);

  return (
    <section className="rounded-[28px] bg-canvas p-5 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="flex items-center gap-3">
          <Flame className={`h-11 w-11 ${streak > 0 ? 'fill-flame text-flame' : 'text-ink/20'}`} />
          <div>
            <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{streak > 0 ? `${streak} ngày liên tiếp` : 'Bắt đầu chuỗi ngày học'}</h2>
            <p className="text-sm text-ink-mute">
              {best > 0 ? `Dài nhất ${best} ngày. Năm ${year} đã học ${daysInYearActive} ngày.` : 'Nộp một bài luyện tập là tính một ngày.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            disabled={yearIdx >= years.length - 1}
            onClick={() => setYear(years[yearIdx + 1])}
            className="grid h-10 w-10 place-items-center rounded-full text-ink-soft hover:bg-ink/5 disabled:opacity-30"
            aria-label="Năm trước"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="w-12 text-center text-sm font-semibold tabular-nums" aria-live="polite">
            {year}
          </span>
          <button
            disabled={yearIdx <= 0}
            onClick={() => setYear(years[yearIdx - 1])}
            className="grid h-10 w-10 place-items-center rounded-full text-ink-soft hover:bg-ink/5 disabled:opacity-30"
            aria-label="Năm sau"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div ref={scroller} className="mt-5 overflow-x-auto pb-1">
        <div className="min-w-max">
          <div className="relative ml-7 h-5 text-xs text-ink-mute">
            {monthCols.map((m) => (
              <span key={m.label} className="absolute" style={{ left: m.col * CELL }}>
                {m.label}
              </span>
            ))}
          </div>
          <div className="flex gap-[3px]">
            <div className="mr-1 flex w-6 flex-col gap-[3px] text-xs text-ink-mute">
              {ROW_LABELS.map((l, i) => (
                <div key={i} className="h-[13px] leading-[13px]">
                  {l}
                </div>
              ))}
            </div>
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-[3px]">
                {week.map((d) => {
                  if (!d.inYear) return <div key={d.date} className="h-[13px] w-[13px]" />;
                  const active = activeSet.has(d.date);
                  return (
                    <div
                      key={d.date}
                      title={`${d.date.split('-').reverse().join('/')}${active ? ': đã học' : ''}`}
                      className={`h-[13px] w-[13px] rounded-[4px] ${
                        active ? 'bg-flame' : d.date > today ? 'bg-ink/[0.03]' : 'bg-ink/[0.08]'
                      } ${d.date === today ? 'ring-2 ring-inset ring-ink/60' : ''}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
