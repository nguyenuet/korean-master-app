import { LEVELS, OUTLINES } from './data/curriculum';
import { DICTATION_LEVELS } from './data/dictation';

/** Every page has an address after the "#", so links, reload and the back button work */
export type Route =
  | { name: 'home' }
  | { name: 'level'; level: number }
  | { name: 'unit'; level: number; id: string }
  | { name: 'exam'; level: number }
  | { name: 'review' }
  | { name: 'hangul' }
  | { name: 'dictation'; group: number; number?: number }
  | { name: 'collections' }
  | { name: 'collection'; id: string };

export const paths = {
  home: '',
  level: (level: number) => `level-${level}`,
  unit: (id: string) => id,
  exam: (level: number) => `exam-${level}`,
  review: 'on-tu',
  hangul: 'hangul',
  dictation: (group = 1, number?: number) => `nghe-chep-${group}${number ? `-${number}` : ''}`,
  collections: 'bo-suu-tap',
  collection: (id: string) => `bo-${id}`,
};

/** Unknown addresses lead home */
export function parseRoute(path: string): Route {
  const unit = OUTLINES.get(path);
  if (unit) return { name: 'unit', level: unit.level, id: unit.id };
  if (path === paths.review) return { name: 'review' };
  if (path === paths.hangul) return { name: 'hangul' };
  if (path === paths.collections) return { name: 'collections' };
  const dictation = path.match(/^nghe-chep-(\d)(?:-(\d{1,3}))?$/);
  if (dictation && DICTATION_LEVELS.some((l) => l.id === +dictation[1])) {
    return { name: 'dictation', group: +dictation[1], ...(dictation[2] && { number: +dictation[2] }) };
  }
  const level = LEVELS.find((l) => path === paths.level(l.id) || path === paths.exam(l.id));
  if (level) return { name: path === paths.level(level.id) ? 'level' : 'exam', level: level.id };
  const id = path.match(/^bo-([a-z0-9]{6,24})$/)?.[1];
  return id ? { name: 'collection', id } : { name: 'home' };
}

/** Where the back button in the top bar leads */
export function parentOf(route: Route): { path: string; label: string } {
  if (route.name === 'unit' || route.name === 'exam') return { path: paths.level(route.level), label: LEVELS[route.level - 1].name };
  if (route.name === 'dictation' && route.number) return { path: paths.dictation(route.group), label: 'Nghe chép' };
  if (route.name === 'collection') return { path: paths.collections, label: 'Bộ sưu tập' };
  return { path: paths.home, label: 'Trang chủ' };
}
