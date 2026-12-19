import { useEffect, useState } from 'react';
import { Cloud, Flame, LoaderCircle } from 'lucide-react';
import { hasUnit, loadUnit } from './data/curriculum';
import { Dashboard } from './components/Dashboard';
import { UnitView } from './components/UnitView';
import { SyncModal } from './components/SyncModal';
import { useProgress } from './services/progress';
import type { Unit } from './types';
import { AudioService } from './services/audio';

const LAST_UNIT = 'km_last_unit';

const unitFromHash = () => {
  const h = window.location.hash.replace('#', '');
  return hasUnit(h) ? h : null;
};

export function App() {
  const [unitId, setUnitId] = useState<string | null>(unitFromHash);
  const [lastUnit, setLastUnit] = useState<string | null>(() => localStorage.getItem(LAST_UNIT));
  const [showSync, setShowSync] = useState(false);
  const { progress, sync } = useProgress();

  useEffect(() => {
    const onNav = () => {
      AudioService.stop();
      setUnitId(unitFromHash());
    };
    window.addEventListener('hashchange', onNav);
    window.addEventListener('popstate', onNav);
    return () => {
      window.removeEventListener('hashchange', onNav);
      window.removeEventListener('popstate', onNav);
    };
  }, []);

  const openUnit = (id: string | null) => {
    AudioService.stop();
    if (id) window.location.hash = id;
    else history.pushState('', document.title, window.location.pathname);
    setUnitId(id);
    window.scrollTo({ top: 0 });
  };

  const [unit, setUnit] = useState<Unit | null>(null);
  const [loadError, setLoadError] = useState(false);
  useEffect(() => {
    setUnit(null);
    setLoadError(false);
    if (!unitId) return;
    localStorage.setItem(LAST_UNIT, unitId);
    setLastUnit(unitId);
    let stale = false;
    loadUnit(unitId).then(
      (u) => !stale && setUnit(u),
      () => !stale && setLoadError(true),
    );
    return () => {
      stale = true;
    };
  }, [unitId]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <button onClick={() => openUnit(null)} className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 font-ko text-lg font-bold text-white">한</span>
            <span className="text-base font-bold tracking-tight">Korean Master</span>
          </button>

          <div className="flex min-w-0 items-center gap-1.5">
            <span
              title="Chuỗi ngày học liên tiếp"
              aria-label={`Chuỗi ${progress.streak} ngày học liên tiếp`}
              className="inline-flex h-10 items-center gap-1.5 px-2.5 text-sm font-semibold tabular-nums text-ember-700"
            >
              <Flame className="h-[18px] w-[18px] fill-ember-500 text-ember-500" />
              {progress.streak}
            </span>
            <button
              onClick={() => setShowSync(true)}
              className="inline-flex h-10 min-w-0 items-center gap-2 rounded-xl border border-line px-3 text-sm font-medium text-ink-soft transition-colors hover:border-brand-300 hover:text-ink"
            >
              <Cloud
                className={`h-[18px] w-[18px] shrink-0 ${progress.username ? 'text-brand-600' : ''} ${sync.status === 'syncing' ? 'animate-pulse' : ''}`}
              />
              <span className="max-w-[120px] truncate">{progress.username ?? 'Đồng bộ'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        {unit ? (
          <UnitView key={unit.id} unit={unit} onBack={() => openUnit(null)} onOpen={openUnit} />
        ) : unitId ? (
          <div className="grid place-items-center py-32 text-sm text-ink-mute" role="status">
            {loadError ? (
              <div className="space-y-4 text-center">
                <p>Không tải được bài học. Kiểm tra mạng rồi thử lại nhé.</p>
                <button onClick={() => window.location.reload()} className="btn-quiet">
                  Thử lại
                </button>
              </div>
            ) : (
              <LoaderCircle className="h-6 w-6 animate-spin text-brand-500" aria-label="Đang tải bài học" />
            )}
          </div>
        ) : (
          <Dashboard lastUnit={lastUnit} onSelectUnit={openUnit} onOpenSync={() => setShowSync(true)} />
        )}
      </main>

      {showSync && <SyncModal onClose={() => setShowSync(false)} />}
    </div>
  );
}
