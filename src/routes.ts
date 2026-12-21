import { LEVELS, OUTLINES } from './data/curriculum';
import { isTopic, stageOf, topicName } from './data/topics';

/** Every page has an address after the "#", so links, reload and the back button work */
export type Route =
  | { name: 'home' }
  | { name: 'level'; level: number }
  | { name: 'unit'; level: number; id: string }
  | { name: 'exam'; level: number }
  | { name: 'review' }
  | { name: 'hangul' }
  | { name: 'dictation' | 'words'; stage: number; topic?: string; number?: number }
  | { name: 'settings' }
  | { name: 'collections' }
  | { name: 'collection'; id: string };

const topicPath =
  (section: string) =>
  (stage = 1, topic?: string, number?: number) =>
    [section, stage, topic, number].filter(Boolean).join('-');

export const paths = {
  home: '',
  level: (level: number) => `level-${level}`,
  unit: (id: string) => id,
  exam: (level: number) => `exam-${level}`,
  review: 'on-tu',
  hangul: 'hangul',
  dictation: topicPath('nghe-chep'),
  words: topicPath('tu-vung'),
  settings: 'cai-dat',
  collections: 'bo-suu-tap',
  collection: (id: string) => `bo-${id}`,
};

/** Unknown addresses lead home */
export function parseRoute(path: string): Route {
  const unit = OUTLINES.get(path);
  if (unit) return { name: 'unit', level: unit.level, id: unit.id };
  if (path === paths.review) return { name: 'review' };
  if (path === paths.hangul) return { name: 'hangul' };
  if (path === paths.settings) return { name: 'settings' };
  if (path === paths.collections) return { name: 'collections' };
  const [, section, stage, topic, number] = path.match(/^(nghe-chep|tu-vung)-(\d)(?:-([a-z]+)(?:-(\d{1,3}))?)?$/) ?? [];
  if (section && stageOf(+stage) && (!topic || isTopic(topic))) {
    return { name: section === 'tu-vung' ? 'words' : 'dictation', stage: +stage, ...(topic && { topic }), ...(number && { number: +number }) };
  }
  const level = LEVELS.find((l) => path === paths.level(l.id) || path === paths.exam(l.id));
  if (level) return { name: path === paths.level(level.id) ? 'level' : 'exam', level: level.id };
  const id = path.match(/^bo-([a-z0-9]{6,24})$/)?.[1];
  return id ? { name: 'collection', id } : { name: 'home' };
}

/** Where the back button in the top bar leads */
export function parentOf(route: Route): { path: string; label: string } {
  if (route.name === 'unit' || route.name === 'exam') return { path: paths.level(route.level), label: LEVELS[route.level - 1].name };
  if ((route.name === 'dictation' || route.name === 'words') && route.topic) {
    const to = paths[route.name];
    if (route.number) return { path: to(route.stage, route.topic), label: topicName(route.topic) };
    return { path: to(route.stage), label: route.name === 'words' ? 'Từ vựng' : 'Nghe chép' };
  }
  if (route.name === 'collection') return { path: paths.collections, label: 'Bộ sưu tập' };
  return { path: paths.home, label: 'Trang chủ' };
}
