import { BookA, Bookmark, Brain, Headphones, House } from 'lucide-react';
import { paths, type Route } from '../../routes';
import { useProgress } from '../../services/progress';
import { dueKeys } from '../../services/reviews';

/** Pages that take the whole screen for one task keep their own controls at the bottom instead. */
export const hasBottomNav = (route: Route) =>
  !(
    route.name === 'unit' ||
    route.name === 'exam' ||
    route.name === 'collection' ||
    ((route.name === 'dictation' || route.name === 'words') && route.number !== undefined)
  );

/** Tab bar for phones and tablets, where the sidebar is hidden. */
export function BottomNav({ route, onGo }: { route: Route; onGo: (to: string) => void }) {
  const { progress } = useProgress();
  const due = dueKeys(progress.reviews).length;
  const tabs = [
    { to: paths.home, name: 'Trang chủ', Icon: House, on: route.name === 'home' || route.name === 'level' },
    { to: paths.review, name: 'Ôn từ', Icon: Brain, on: route.name === 'review', badge: due },
    { to: paths.dictation(), name: 'Nghe chép', Icon: Headphones, on: route.name === 'dictation' },
    { to: paths.words(), name: 'Từ vựng', Icon: BookA, on: route.name === 'words' },
    { to: paths.collections, name: 'Bộ sưu tập', Icon: Bookmark, on: route.name === 'collections' },
  ];

  return (
    <nav aria-label="Điều hướng" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="mx-auto flex h-16 max-w-xl">
        {tabs.map(({ to, name, Icon, on, badge }) => (
          <button
            key={name}
            onClick={() => onGo(to)}
            aria-current={on ? 'page' : undefined}
            className={`flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              on ? 'text-accent-text' : 'text-ink-mute hover:text-ink'
            }`}
          >
            <span className="relative">
              <Icon className={`h-6 w-6 ${on ? 'stroke-[2.4]' : ''}`} />
              {!!badge && (
                <span className="absolute -right-2.5 -top-1.5 min-w-[18px] rounded-full bg-flame px-1 text-center text-[11px] font-bold leading-[18px] tabular-nums text-night">
                  {badge > 99 ? '99+' : badge}
                </span>
              )}
            </span>
            {name}
          </button>
        ))}
      </div>
    </nav>
  );
}
