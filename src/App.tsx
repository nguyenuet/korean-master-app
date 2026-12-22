import { useEffect, useState } from 'react';
import { SaveLayer } from './components/collections/SaveDialog';
import { SearchDialog } from './components/layout/SearchDialog';
import { BottomNav, hasBottomNav } from './components/layout/BottomNav';
import { Sidebar } from './components/layout/Sidebar';
import { SignInDialog } from './components/account/SignIn';
import { TopBar } from './components/layout/TopBar';
import { Loading } from './components/ui/Loading';
import { LEVELS } from './data/curriculum';
import { stageOf } from './data/topics';
import { SettingsPage } from './pages/SettingsPage';
import { CollectionPage } from './pages/CollectionPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { DictationPage } from './pages/DictationPage';
import { ExamPage } from './pages/ExamPage';
import { HangulPage } from './pages/HangulPage';
import { HomePage } from './pages/HomePage';
import { LevelPage } from './pages/LevelPage';
import { ReviewPage } from './pages/ReviewPage';
import { UnitPage } from './pages/UnitPage';
import { WordsPage } from './pages/WordsPage';
import { parseRoute, paths, type Route } from './routes';
import { AudioService } from './services/audio';
import { useCollections } from './services/collections';
import { accountName, progressStore } from './services/progress';
import { useColorMode } from './services/colorMode';
import { useEnrollWords } from './services/reviews';
import { useUnits } from './services/useUnits';
import { accentOf } from './theme';

const LAST_UNIT = 'km_last_unit';
const currentPath = () => window.location.hash.slice(1);

export function App() {
  const dark = useColorMode() === 'dark';
  const [path, setPath] = useState(currentPath);
  const [showSignIn, setShowSignIn] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const route = parseRoute(path);
  const colors = 'level' in route ? route.level : 'stage' in route ? stageOf(route.stage).theme : null;
  useEnrollWords();

  useEffect(() => {
    const onNav = () => {
      AudioService.stop();
      setPath(currentPath());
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

  const nav = hasBottomNav(route);
  const go = (to: string) => {
    AudioService.stop();
    setShowSearch(false);
    if (to) window.location.hash = to;
    else history.pushState('', document.title, window.location.pathname);
    setPath(to);
    window.scrollTo({ top: 0 });
  };
  const openAccount = () => (accountName(progressStore.get()) ? go(paths.settings) : setShowSignIn(true));

  return (
    <div
      className={`min-h-screen lg:pl-64 ${nav ? 'max-lg:[--nav:calc(4rem+env(safe-area-inset-bottom))]' : '[--safe:env(safe-area-inset-bottom)]'}`}
      style={colors ? accentOf(colors, dark) : undefined}
    >
      <Sidebar route={route} onGo={go} />
      <TopBar route={route} onGo={go} onOpenSearch={() => setShowSearch(true)} />

      <main className="mx-auto w-full max-w-6xl px-4 pb-[calc(5rem+var(--nav,0px))] pt-5 sm:px-8 sm:pt-8">
        <Page key={path} route={route} onGo={go} onOpenAccount={openAccount} />
      </main>

      {nav && <BottomNav route={route} onGo={go} />}
      {showSearch && <SearchDialog onClose={() => setShowSearch(false)} onGo={go} />}
      <SaveLayer />
      {showSignIn && (
        <SignInDialog
          onClose={() => setShowSignIn(false)}
          onDone={() => {
            setShowSignIn(false);
            // An account from before passwords is asked for one there
            if (progressStore.get().session?.weak) go(paths.settings);
          }}
        />
      )}
    </div>
  );
}

function Page({ route, onGo, onOpenAccount }: { route: Route; onGo: (to: string) => void; onOpenAccount: () => void }) {
  const collections = useCollections();
  switch (route.name) {
    case 'unit':
      return <Lesson id={route.id} onGo={onGo} />;
    case 'level':
      return <LevelPage level={LEVELS[route.level - 1]} onGo={onGo} />;
    case 'exam':
      return <ExamPage level={LEVELS[route.level - 1]} onGo={onGo} />;
    case 'collection': {
      const collection = collections.find((c) => c.id === route.id);
      return collection ? <CollectionPage collection={collection} onGo={onGo} /> : <CollectionsPage onGo={onGo} />;
    }
    case 'review':
      return <ReviewPage onGo={onGo} />;
    case 'hangul':
      return <HangulPage onGo={onGo} />;
    case 'dictation':
      return <DictationPage {...route} onGo={onGo} />;
    case 'words':
      return <WordsPage {...route} onGo={onGo} />;
    case 'settings':
      return <SettingsPage onSignIn={onOpenAccount} />;
    case 'collections':
      return <CollectionsPage onGo={onGo} />;
    case 'home':
      return <HomePage lastUnit={localStorage.getItem(LAST_UNIT)} onGo={onGo} onOpenAccount={onOpenAccount} />;
  }
}

/** Downloads the lesson and remembers it for the "continue" button on the home page */
function Lesson({ id, onGo }: { id: string; onGo: (to: string) => void }) {
  const { units, failed } = useUnits([id]);
  useEffect(() => localStorage.setItem(LAST_UNIT, id), [id]);
  return units ? <UnitPage unit={units[0]} onGo={onGo} /> : <Loading failed={failed} what="bài học" />;
}
