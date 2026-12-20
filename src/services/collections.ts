import { LEVELS, OUTLINES } from '../data/curriculum';
import { stageOf, topicName } from '../data/topics';
import { SET_ID } from '../data/words';
import { MAX_NAME, type Collection } from '../shared/collections';
import type { Exercise, UnitOutline, Vocab } from '../types';
import { progressStore, useProgress } from './progress';
import type { Source } from './useUnits';

// ---------------- Item keys ----------------
// v:s1-u3:학교        a word of a lesson
// v:t1-travel-2:버스  a word of a topic
// e:s1u3-e5           a question of a lesson

export const vocabKey = (unitId: string, ko: string) => `v:${unitId}:${ko}`;
export const exerciseKey = (exerciseId: string) => `e:${exerciseId}`;

export function unitIdOf(key: string): string {
  if (key.startsWith('v:')) return key.split(':')[1];
  return key.replace(/^e:/, '').replace(/^(s\d+)(u\d+)-.*$/, '$1-$2');
}

export const outlineOf = (key: string): UnitOutline | undefined => OUTLINES.get(unitIdOf(key));

/** "Bài 3: Trường học" */
const lessonName = (u?: UnitOutline) => (u ? `Bài ${u.number}: ${u.title}` : '');
export const sourceOf = (exerciseId: string) => lessonName(outlineOf(exerciseKey(exerciseId)));
/** "Sơ cấp 1, bài 3" or "Sơ cấp, Ăn uống" */
export const sourceOfWord = (key: string) => {
  const [, stage, topic] = unitIdOf(key).match(SET_ID) ?? [];
  if (stage) return `${stageOf(+stage).name}, ${topicName(topic)}`;
  const u = outlineOf(key);
  return u ? `${LEVELS[u.level - 1].name}, bài ${u.number}` : '';
};

export interface SavedWord {
  key: string;
  vocab: Vocab;
}

export const isWord = (key: string) => key.startsWith('v:');

/** Keys currently in a collection, oldest first */
export const keysOf = (c: Collection) =>
  Object.entries(c.items)
    .filter(([, at]) => at > 0)
    .sort((a, b) => a[1] - b[1])
    .map(([key]) => key);

export function findWords(keys: string[], units: Source[]): SavedWord[] {
  const all = new Map(units.flatMap((u) => u.vocab.map((v) => [vocabKey(u.id, v.ko), v] as const)));
  return keys.flatMap((key) => (all.has(key) ? [{ key, vocab: all.get(key)! }] : []));
}

export function findExercises(keys: string[], units: Source[]): Exercise[] {
  const all = new Map(units.flatMap((u) => u.exercises.map((e) => [exerciseKey(e.id), e] as const)));
  return keys.flatMap((key) => all.get(key) ?? []);
}

// ---------------- Changes ----------------

const LAST_USED = 'km_last_collection';

const live = (list: Collection[]) => list.filter((c) => !c.deleted);

function patch(id: string, fn: (c: Collection) => Collection) {
  progressStore.updateCollections((list) => list.map((c) => (c.id === id ? fn(c) : c)));
}

/** Always later than the stamp it replaces, even if this device's clock runs behind */
const later = (than: number) => Math.max(Date.now(), Math.abs(than) + 1);

export const collections = {
  create(name: string): string {
    const now = Date.now();
    const id = now.toString(36) + Math.random().toString(36).slice(2, 8).padEnd(6, '0');
    progressStore.updateCollections((list) => [...list, { id, name: name.trim().slice(0, MAX_NAME), createdAt: now, changedAt: now, items: {} }]);
    localStorage.setItem(LAST_USED, id);
    return id;
  },

  rename(id: string, name: string) {
    if (name.trim()) patch(id, (c) => ({ ...c, name: name.trim().slice(0, MAX_NAME), changedAt: later(c.changedAt) }));
  },

  remove(id: string) {
    patch(id, (c) => ({ ...c, deleted: true, items: {}, changedAt: later(c.changedAt) }));
  },

  setItems(id: string, keys: string[], on: boolean) {
    patch(id, (c) => {
      const items = { ...c.items };
      // Consecutive stamps keep the order in which a batch was added
      let at = Date.now();
      for (const key of keys) {
        if (on === (items[key] ?? 0) > 0) continue;
        at = Math.max(at + 1, later(items[key] ?? 0));
        items[key] = on ? at : -at;
      }
      return { ...c, items };
    });
    if (on) localStorage.setItem(LAST_USED, id);
  },

  /** The collection the learner last saved to, if it still exists */
  lastUsed(): Collection | undefined {
    const id = localStorage.getItem(LAST_USED);
    return live(progressStore.get().progress.collections).find((c) => c.id === id);
  },
};

export const nameOf = (id: string) => progressStore.get().progress.collections.find((c) => c.id === id)?.name ?? '';

export const useCollections = () => live(useProgress().progress.collections);

// ---------------- Text ----------------

/** "12 từ, 5 câu" */
export function countText(keys: string[]) {
  const words = keys.filter(isWord).length;
  const questions = keys.length - words;
  return [words && `${words} từ`, questions && `${questions} câu`].filter(Boolean).join(', ') || 'Chưa có gì';
}

export const collectionCount = (c: Collection) => countText(keysOf(c));
