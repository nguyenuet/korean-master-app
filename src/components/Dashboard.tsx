import { useState } from 'react';
import { Cloud, CheckCircle2, Lock, Play, RotateCcw } from 'lucide-react';
import { LEVELS, hasUnit } from '../data/curriculum';
import { useProgress } from '../services/progress';
import { StreakCalendar } from './StreakCalendar';

export function Dashboard({
  onSelectUnit,
  onOpenSync,
}: {
  onSelectUnit: (id: string) => void;
  onOpenSync: () => void;
}) {
  const { progress, sync } = useProgress();
  const [activeLevel, setActiveLevel] = useState(1);

  return (
    <div className="space-y-6">
      {/* Streak heatmap (full year, all recent years) */}
      <StreakCalendar activity={progress.activity} streak={progress.streak} />

      {/* Cloud sync bar */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
            <Cloud className="w-6 h-6" />
          </div>
          <div>
            <div className="font-bold text-slate-900">
              {progress.username ? `Đã liên kết: @${progress.username}` : 'Đồng bộ tài khoản nhanh'}
            </div>
            <div className="text-xs text-slate-500">
              {progress.username
                ? sync.message || 'Tiến độ được lưu tức thì trên máy và tự động đồng bộ lên đám mây.'
                : 'Nhập Tên học viên + Mã PIN 4 số để lưu và khôi phục chuỗi ngày học trên mọi thiết bị.'}
            </div>
          </div>
        </div>
        <button
          onClick={onOpenSync}
          className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition shadow-sm"
        >
          {progress.username ? 'Quản lý đồng bộ' : 'Đồng bộ ngay'}
        </button>
      </div>

      {/* Learning path */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-sm">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mb-4">Lộ trình học tiếng Hàn</h2>

        {/* Level selector */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mb-6">
          {LEVELS.map((l) => {
            const active = activeLevel === l.id;
            return (
              <button
                key={l.id}
                onClick={() => setActiveLevel(l.id)}
                className={`p-4 rounded-2xl border text-left transition ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 shadow-lg'
                    : 'bg-slate-50/70 hover:bg-slate-100 text-slate-800 border-slate-200/80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold">{l.name}</span>
                  <span className={`font-ko text-xs font-bold ${active ? 'text-sky-300' : 'text-brand-600'}`}>
                    {l.nameKo}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {LEVELS.filter((l) => l.id === activeLevel).map((l) => (
          <div key={l.id} className="space-y-4">
            <div className={`p-4 rounded-2xl bg-gradient-to-r ${l.color} text-white`}>
              <div className="font-extrabold text-base sm:text-lg">
                {l.name} ({l.nameKo})
              </div>
              <div className="text-xs opacity-90">{l.description}</div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {l.units.map((u) => {
                const full = hasUnit(u.id);
                const st = progress.units[u.id];
                return (
                  <div
                    key={u.id}
                    onClick={() => full && onSelectUnit(u.id)}
                    className={`rounded-2xl p-4 sm:p-5 border transition flex items-center gap-3.5 ${
                      full
                        ? 'bg-white border-slate-200 hover:border-brand-400 hover:shadow-md cursor-pointer'
                        : 'bg-slate-50/70 border-slate-200/60 opacity-70'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-2xl bg-brand-50 border border-brand-100 text-2xl flex items-center justify-center shrink-0">
                      {u.emoji}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md">
                          Bài {u.number}
                        </span>
                        <span className="font-ko text-xs font-semibold text-slate-400">{u.titleKo}</span>
                        {st?.completed && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                      </div>
                      <h3 className="font-extrabold text-slate-900 text-base mt-0.5">{u.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{u.description}</p>
                    </div>
                    <div className="shrink-0 text-xs font-bold">
                      {full ? (
                        <span className="inline-flex items-center gap-1 text-brand-600">
                          {st?.completed ? (
                            <>
                              <RotateCcw className="w-3.5 h-3.5" /> Ôn lại
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5 fill-current" /> Học
                            </>
                          )}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400" title="Sắp ra mắt">
                          <Lock className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
