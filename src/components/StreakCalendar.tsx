import { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Trophy, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { longestStreak, todayStr } from '../services/progress';

const MONTHS = ['Th1', 'Th2', 'Th3', 'Th4', 'Th5', 'Th6', 'Th7', 'Th8', 'Th9', 'Th10', 'Th11', 'Th12'];
const ROW_LABELS = ['T2', '', 'T4', '', 'T6', '', 'CN']; // Monday-first rows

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
    el.scrollLeft = col < 0 ? 0 : 28 + (col + 3) * 15 - el.clientWidth;
  }, [weeks, today]);

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-600 text-white flex items-center justify-center shadow-lg shadow-orange-500/20">
            <Flame className="w-8 h-8" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Chuỗi ngày học</div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black text-slate-900">{streak}</span>
              <span className="text-sm font-semibold text-slate-500">ngày liên tiếp</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200/70 text-amber-900 font-semibold">
            <Trophy className="w-4 h-4 text-amber-500" /> Kỷ lục: {best} ngày
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-orange-50 border border-orange-200/70 text-orange-900 font-semibold">
            <CalendarDays className="w-4 h-4 text-orange-500" /> Năm {year}: {daysInYearActive} ngày học
          </div>
        </div>
      </div>

      {/* Year switcher */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1 overflow-x-auto">
          {years.map((y) => (
            <button
              key={y}
              onClick={() => setYear(y)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition shrink-0 ${
                y === year ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {y}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            disabled={yearIdx >= years.length - 1}
            onClick={() => setYear(years[yearIdx + 1])}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40"
            title="Năm trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            disabled={yearIdx <= 0}
            onClick={() => setYear(years[yearIdx - 1])}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40"
            title="Năm sau"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Heatmap */}
      <div ref={scroller} className="overflow-x-auto pb-1">
        <div className="inline-block min-w-max">
          <div className="relative h-4 ml-7 text-[10px] font-semibold text-slate-400">
            {monthCols.map((m) => (
              <span key={m.label} className="absolute" style={{ left: m.col * 15 }}>
                {m.label}
              </span>
            ))}
          </div>
          <div className="flex gap-[3px]">
            <div className="flex flex-col gap-[3px] w-6 mr-1 text-[10px] font-semibold text-slate-400">
              {ROW_LABELS.map((l, i) => (
                <div key={i} className="h-3 leading-3">
                  {l}
                </div>
              ))}
            </div>
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-[3px]">
                {week.map((d) => {
                  if (!d.inYear) return <div key={d.date} className="w-3 h-3" />;
                  const active = activeSet.has(d.date);
                  const future = d.date > today;
                  const isToday = d.date === today;
                  return (
                    <div
                      key={d.date}
                      title={`${d.date.split('-').reverse().join('/')}${active ? ' – Đã học 🔥' : ''}`}
                      className={`w-3 h-3 rounded-[3px] ${
                        active
                          ? 'bg-orange-500'
                          : future
                            ? 'bg-slate-50 border border-slate-100'
                            : 'bg-slate-200/70'
                      } ${isToday ? 'ring-2 ring-offset-1 ring-brand-500' : ''}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 mt-3 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <span className="w-3 h-3 rounded-[3px] bg-slate-200/70" /> Chưa học
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-3 h-3 rounded-[3px] bg-orange-500" /> Đã học
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-3 h-3 rounded-[3px] ring-2 ring-offset-1 ring-brand-500 bg-slate-200/70" /> Hôm nay
        </span>
      </div>
    </div>
  );
}
