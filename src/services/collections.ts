import { useSyncExternalStore } from 'react';
import { OUTLINES } from '../data/curriculum';
import { MAX_NAME, type Collection } from '../shared/collections';
import type { Exercise, Unit, UnitOutline, Vocab } from '../types';
import { progressStore, useProgress } from './progress';

// ---------------- Item keys ----------------
// v:s1-u3:학교   a word of a lesson
// e:s1u3-e5      a question of a lesson

export const vocabKey = (unitId: string, ko: string) => `v:${unitId}:${ko}`;
export const exerciseKey = (exerciseId: string) => `e:${exerciseId}`;

export function unitIdOf(key: string): string {
  if (key.startsWith('v:')) return key.split(':')[1];
  return key.replace(/^e:/, '').replace(/^(s\d+)(u\d+)-.*$/, '$1-$2');
}

export const outlineOf = (key: string): UnitOutline | undefined => OUTLINES.get(unitIdOf(key));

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

export function findWords(keys: string[], units: Unit[]): SavedWord[] {
  const all = new Map(units.flatMap((u) => u.vocab.map((v) => [vocabKey(u.id, v.ko), v] as const)));
  return keys.flatMap((key) => (all.has(key) ? [{ key, vocab: all.get(key)! }] : []));
}

export function findExercises(keys: string[], units: Unit[]): Exercise[] {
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

export const useCollections = () => live(useProgress().progress.collections);

// ---------------- Save dialog and toast (one of each, rendered by App) ----------------

interface SaveUi {
  picking: string[] | null;
  toast: { id: number; text: string; action?: { label: string; run: () => void } } | null;
}

let ui: SaveUi = { picking: null, toast: null };
const listeners = new Set<() => void>();
const setUi = (next: Partial<SaveUi>) => {
  ui = { ...ui, ...next };
  listeners.forEach((l) => l());
};

export const saveUi = {
  pick: (keys: string[] | null) => setUi({ picking: keys, toast: null }),
  toast: (text: string, action?: { label: string; run: () => void }) => setUi({ toast: { id: Date.now(), text, action } }),
  closeToast: () => setUi({ toast: null }),
};

export const useSaveUi = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => ui,
  );
