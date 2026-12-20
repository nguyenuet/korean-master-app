import { useEffect, useState } from 'react';
import { LEVELS, hasUnit, loadUnit } from './data/curriculum';
import { CollectionPage, CollectionsPage } from './components/CollectionsPage';
import { ExamPage } from './components/ExamPage';
import { Home } from './components/Home';
import { LevelPage } from './components/LevelPage';
import { Loading } from './components/Loading';
import { SaveLayer } from './components/SavePicker';
import { SearchDialog } from './components/SearchDialog';
import { Sidebar, TopBar } from './components/Shell';
import { SyncModal } from './components/SyncModal';
import { UnitView } from './components/UnitView';
import { AudioService } from './services/audio';
import { useColorMode } from './services/colorMode';
import { useCollections } from './services/collections';
import { accentOf } from './theme';
import type { Unit } from './types';

const LAST_UNIT = 'km_last_unit';

/** '' = home, 'level-4' = a level, 's4-u1' = a lesson, 'exam-4' = its exam, 'bo-suu-tap' = collections, 'bo-<id>' = one of them */
const pageFromHash = () => {
  const h = window.location.hash.slice(1);
  return hasUnit(h) || LEVELS.some((l) => `level-${l.id}` === h || `exam-${l.id}` === h) || /^bo-(suu-tap|[a-z0-9]{6,24})$/.test(h) ? h : '';
};

export function App() {
  const dark = useColorMode() === 'dark';
  const [page, setPage] = useState(pageFromHash);
  const [lastUnit, setLastUnit] = useState<string | null>(() => localStorage.getItem(LAST_UNIT));
  const [showSync, setShowSync] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  useEffect(() => {
    const onNav = () => {
      AudioService.stop();
      setPage(pageFromHash());
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowSearch((s) => !s);
      }
    };
    window.addEventListener('hashchange', onNav);
    window.addEventListener('popstate', onNav);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('hashchange', onNav);
      window.removeEventListener('popstate', onNav);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const go = (to: string) => {
    AudioService.stop();
    setShowSearch(false);
    if (to) window.location.hash = to;
    else history.pushState('', document.title, window.location.pathname);
    setPage(to);
    window.scrollTo({ top: 0 });
  };

  const unitId = hasUnit(page) ? page : null;
  const level = page && !page.startsWith('bo-') ? Number(page.match(/\d/)![0]) : null;
  const list = useCollections();
  const collection = list.find((c) => `bo-${c.id}` === page);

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
    <div className="min-h-screen lg:pl-64" style={level ? accentOf(level, dark) : undefined}>
      <Sidebar page={page} level={level} onGo={go} onOpenSync={() => setShowSync(true)} />
      <TopBar page={page} onGo={go} onOpenSearch={() => setShowSearch(true)} onOpenSync={() => setShowSync(true)} />

      <main className="mx-auto w-full max-w-6xl px-4 pb-20 pt-5 sm:px-8 sm:pt-8">
        {unitId ? (
          unit ? (
            <UnitView key={unit.id} unit={unit} onGo={go} />
          ) : (
            <Loading failed={loadError} what="bài học" />
          )
        ) : page.startsWith('exam-') ? (
          <ExamPage key={page} level={LEVELS[level! - 1]} onGo={go} />
        ) : collection ? (
          <CollectionPage key={page} collection={collection} onGo={go} />
        ) : page.startsWith('bo-') ? (
          <CollectionsPage onGo={go} />
        ) : level ? (
          <LevelPage level={LEVELS[level - 1]} onGo={go} />
        ) : (
          <Home lastUnit={lastUnit} onGo={go} onOpenSync={() => setShowSync(true)} />
        )}
      </main>

      {showSearch && <SearchDialog onClose={() => setShowSearch(false)} onGo={go} />}
      <SaveLayer />
      {showSync && <SyncModal onClose={() => setShowSync(false)} />}
    </div>
  );
}
