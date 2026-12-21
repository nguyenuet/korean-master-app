import { BookA, Bookmark, Brain, Cloud, CloudOff, Headphones, House } from 'lucide-react';
import { LEVELS } from '../../data/curriculum';
import { paths, type Route } from '../../routes';
import { accountName, useProgress } from '../../services/progress';
import { dueKeys } from '../../services/reviews';
import { themeOf } from '../../theme';
import { Logo } from './Logo';

export function Sidebar({ route, onGo, onOpenAccount }: { route: Route; onGo: (to: string) => void; onOpenAccount: () => void }) {
  const store = useProgress();
  const { progress, sync } = store;
  const name = accountName(store);
  const home = route.name === 'home';
  const inCollections = route.name === 'collections' || route.name === 'collection';
  const due = dueKeys(progress.reviews).length;
  const level = 'level' in route ? route.level : null;
  const item = 'flex h-11 w-full items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition-colors';
  const tone = (on: boolean) => (on ? 'bg-raised text-ink shadow-card' : 'text-ink-soft hover:bg-ink/5 hover:text-ink');

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-canvas p-4 lg:flex">
      <div className="px-2 py-2">
        <Logo onClick={() => onGo(paths.home)} />
      </div>

      <nav className="mt-6 flex-1 space-y-1 overflow-y-auto" aria-label="Điều hướng">
        <button onClick={() => onGo(paths.home)} aria-current={home ? 'page' : undefined} className={`${item} ${tone(home)}`}>
          <House className="h-5 w-5" /> Trang chủ
        </button>
        <button
          onClick={() => onGo(paths.review)}
          aria-current={route.name === 'review' ? 'page' : undefined}
          className={`${item} ${tone(route.name === 'review')}`}
        >
          <Brain className="h-5 w-5" /> Ôn từ
          {due > 0 && <span className="ml-auto rounded-full bg-flame px-2 py-0.5 text-xs font-bold tabular-nums text-night">{due}</span>}
        </button>
        <button
          onClick={() => onGo(paths.dictation())}
          aria-current={route.name === 'dictation' ? 'page' : undefined}
          className={`${item} ${tone(route.name === 'dictation')}`}
        >
          <Headphones className="h-5 w-5" /> Nghe chép
        </button>
        <button
          onClick={() => onGo(paths.words())}
          aria-current={route.name === 'words' ? 'page' : undefined}
          className={`${item} ${tone(route.name === 'words')}`}
        >
          <BookA className="h-5 w-5" /> Từ vựng
        </button>
        <button
          onClick={() => onGo(paths.hangul)}
          aria-current={route.name === 'hangul' ? 'page' : undefined}
          className={`${item} ${tone(route.name === 'hangul')}`}
        >
          <span className="grid h-5 w-5 place-items-center font-ko text-[17px] font-extrabold leading-none">가</span> Bảng chữ
        </button>
        <button
          onClick={() => onGo(paths.collections)}
          aria-current={inCollections ? 'page' : undefined}
          className={`${item} ${tone(inCollections)}`}
        >
          <Bookmark className="h-5 w-5" /> Bộ sưu tập
        </button>
        <p className="px-3 pb-1 pt-6 text-[13px] font-semibold text-ink-mute">Cấp độ</p>
        {LEVELS.map((l) => (
          <button
            key={l.id}
            onClick={() => onGo(paths.level(l.id))}
            aria-current={level === l.id ? 'page' : undefined}
            className={`${item} ${tone(level === l.id)}`}
          >
            <span
              className="grid h-6 w-6 place-items-center rounded-lg text-[13px] font-extrabold"
              style={{ background: themeOf(l.id).cover[0], color: themeOf(l.id).on }}
              aria-hidden="true"
            >
              {l.id}
            </span>
            {l.name}
          </button>
        ))}
      </nav>

      <button
        onClick={onOpenAccount}
        className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left transition-colors hover:border-ink/25"
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink/[0.06] text-ink-soft">
          {progress.username ? <Cloud className={`h-5 w-5 ${sync.status === 'syncing' ? 'animate-pulse' : ''}`} /> : <CloudOff className="h-5 w-5" />}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold">{name ?? 'Đăng nhập'}</span>
          <span className="block truncate text-[13px] text-ink-mute">{progress.username ? 'Tài khoản' : 'Học tiếp trên máy khác'}</span>
        </span>
      </button>
    </aside>
  );
}
