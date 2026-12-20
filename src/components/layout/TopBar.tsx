import { Bookmark, ChevronLeft, Cloud, Flame, Moon, Search, Sun } from 'lucide-react';
import { parentOf, paths, type Route } from '../../routes';
import { toggleColorMode, useColorMode } from '../../services/colorMode';
import { useProgress } from '../../services/progress';
import { Logo } from './Logo';

export function TopBar({
  route,
  onGo,
  onOpenSearch,
  onOpenSync,
}: {
  route: Route;
  onGo: (to: string) => void;
  onOpenSearch: () => void;
  onOpenSync: () => void;
}) {
  const { progress } = useProgress();
  const dark = useColorMode() === 'dark';
  const parent = parentOf(route);

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-8">
        <div className="flex min-w-0 items-center">
          {route.name !== 'home' ? (
            <button
              onClick={() => onGo(parent.path)}
              className="-ml-2 inline-flex h-11 min-w-0 items-center gap-1 rounded-full pl-1.5 pr-2 text-[15px] font-semibold text-ink-soft hover:bg-ink/5 hover:text-ink"
            >
              <ChevronLeft className="h-5 w-5 shrink-0" />
              <span className="truncate max-[374px]:sr-only">{parent.label}</span>
            </button>
          ) : (
            <>
              <span className="lg:hidden">
                <Logo onClick={() => onGo(paths.home)} />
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
          <button
            onClick={toggleColorMode}
            className="icon-btn w-10 sm:w-11"
            aria-label={dark ? 'Giao diện sáng' : 'Giao diện tối'}
            title={dark ? 'Giao diện sáng' : 'Giao diện tối'}
          >
            {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button onClick={() => onGo(paths.collections)} className="icon-btn w-10 sm:w-11 lg:hidden" aria-label="Bộ sưu tập">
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
