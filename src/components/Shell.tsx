import { Bookmark, ChevronLeft, Cloud, CloudOff, Flame, House, Moon, Search, Sun } from 'lucide-react';
import { LEVELS, hasUnit } from '../data/curriculum';
import { toggleColorMode, useColorMode } from '../services/colorMode';
import { useProgress } from '../services/progress';
import { themeOf } from '../theme';

function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl">
      <span className="grid h-9 w-9 place-items-center rounded-[11px] bg-ink pb-px font-ko text-lg font-extrabold text-surface">한</span>
      <span className="hidden text-[17px] font-extrabold tracking-tight min-[430px]:block">Korean Master</span>
    </button>
  );
}

export function Sidebar({
  page,
  level,
  onGo,
  onOpenSync,
}: {
  page: string;
  level: number | null;
  onGo: (to: string) => void;
  onOpenSync: () => void;
}) {
  const { progress, sync } = useProgress();
  const item = 'flex h-11 w-full items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition-colors';
  const tone = (on: boolean) => (on ? 'bg-raised text-ink shadow-card' : 'text-ink-soft hover:bg-ink/5 hover:text-ink');

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-canvas p-4 lg:flex">
      <div className="px-2 py-2">
        <Logo onClick={() => onGo('')} />
      </div>

      <nav className="mt-6 flex-1 space-y-1 overflow-y-auto" aria-label="Điều hướng">
        <button onClick={() => onGo('')} aria-current={page === '' ? 'page' : undefined} className={`${item} ${tone(page === '')}`}>
          <House className="h-5 w-5" /> Trang chủ
        </button>
        <button
          onClick={() => onGo('bo-suu-tap')}
          aria-current={page.startsWith('bo-') ? 'page' : undefined}
          className={`${item} ${tone(page.startsWith('bo-'))}`}
        >
          <Bookmark className="h-5 w-5" /> Bộ sưu tập
        </button>
        <p className="px-3 pb-1 pt-6 text-[13px] font-semibold text-ink-mute">Cấp độ</p>
        {LEVELS.map((l) => (
          <button
            key={l.id}
            onClick={() => onGo(`level-${l.id}`)}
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

      <button onClick={onOpenSync} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left transition-colors hover:border-ink/25">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink/[0.06] text-ink-soft">
          {progress.username ? <Cloud className={`h-5 w-5 ${sync.status === 'syncing' ? 'animate-pulse' : ''}`} /> : <CloudOff className="h-5 w-5" />}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold">{progress.username ?? 'Đồng bộ tiến độ'}</span>
          <span className="block truncate text-[13px] text-ink-mute">{progress.username ? 'Tài khoản' : 'Học tiếp trên máy khác'}</span>
        </span>
      </button>
    </aside>
  );
}

export function TopBar({
  page,
  onGo,
  onOpenSearch,
  onOpenSync,
}: {
  page: string;
  onGo: (to: string) => void;
  onOpenSearch: () => void;
  onOpenSync: () => void;
}) {
  const { progress } = useProgress();
  const dark = useColorMode() === 'dark';
  const inside = hasUnit(page) ? page[1] : page.startsWith('exam-') ? page[5] : null;
  const up = inside ? `level-${inside}` : page.startsWith('bo-') && page !== 'bo-suu-tap' ? 'bo-suu-tap' : '';

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-8">
        <div className="flex min-w-0 items-center">
          {page ? (
            <button onClick={() => onGo(up)} className="-ml-2 inline-flex h-11 min-w-0 items-center gap-1 rounded-full pl-1.5 pr-2 text-[15px] font-semibold text-ink-soft hover:bg-ink/5 hover:text-ink">
              <ChevronLeft className="h-5 w-5 shrink-0" />
              <span className="truncate max-[374px]:sr-only">{inside ? LEVELS[Number(inside) - 1].name : up ? 'Bộ sưu tập' : 'Trang chủ'}</span>
            </button>
          ) : (
            <>
              <span className="lg:hidden">
                <Logo onClick={() => onGo('')} />
              </span>
              <span className="hidden text-[17px] font-bold lg:block">Trang chủ</span>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center sm:gap-2">
          <button
            onClick={onOpenSearch}
            className="hidden h-10 w-64 items-center gap-2.5 rounded-full bg-ink/[0.05] px-4 text-sm text-ink-mute transition-colors hover:bg-ink/[0.08] md:flex"
          >
            <Search className="h-[18px] w-[18px]" /> Tìm bài, ngữ pháp
            <kbd className="ml-auto">Ctrl K</kbd>
          </button>
          <button onClick={onOpenSearch} className="icon-btn w-10 sm:w-11 md:hidden" aria-label="Tìm bài, ngữ pháp">
            <Search className="h-5 w-5" />
          </button>
          <span
            title="Chuỗi ngày học liên tiếp"
            aria-label={`Chuỗi ${progress.streak} ngày học liên tiếp`}
            className="inline-flex h-10 items-center gap-1.5 px-2 text-[15px] font-bold tabular-nums"
          >
            <Flame className={`h-5 w-5 ${progress.streak > 0 ? 'fill-flame text-flame' : 'text-ink-mute'}`} />
            {progress.streak}
          </span>
          <button onClick={toggleColorMode} className="icon-btn w-10 sm:w-11" aria-label={dark ? 'Giao diện sáng' : 'Giao diện tối'} title={dark ? 'Giao diện sáng' : 'Giao diện tối'}>
            {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button onClick={() => onGo('bo-suu-tap')} className="icon-btn w-10 sm:w-11 lg:hidden" aria-label="Bộ sưu tập">
            <Bookmark className="h-5 w-5" />
          </button>
          <button onClick={onOpenSync} className="icon-btn w-10 sm:w-11 lg:hidden" aria-label="Đồng bộ tiến độ">
            <Cloud className={`h-5 w-5 ${progress.username ? 'text-good' : ''}`} />
          </button>
        </div>
      </div>
    </header>
  );
}
