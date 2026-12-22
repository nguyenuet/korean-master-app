import { useEffect, useState } from 'react';
import { loadUnit } from '../data/curriculum';
import { loadWordSet, SET_ID } from '../data/words';
import type { Unit } from '../types';

/** Load several files by id; while a list with new ids loads nothing is returned, so callers never mix old and new */
export function useLoaded<T>(ids: string[], load: (id: string) => Promise<T>): { items: T[] | null; failed: boolean } {
  const key = [...new Set(ids)].sort().join(',');
  const [state, setState] = useState<{ key: string; items: T[] | null; failed: boolean }>({ key, items: null, failed: false });
  useEffect(() => {
    let stale = false;
    Promise.all(key ? key.split(',').map(load) : []).then(
      (items) => !stale && setState({ key, items, failed: false }),
      () => !stale && setState({ key, items: null, failed: true }),
    );
    return () => {
      stale = true;
    };
  }, [key]);
  // A shorter list (a word taken out of a collection) can keep what is loaded instead of flashing a spinner
  const loaded = new Set(state.key.split(','));
  const covered = state.items && key.split(',').every((id) => loaded.has(id));
  return state.key === key || covered ? { items: state.items, failed: state.failed } : { items: null, failed: false };
}

export function useUnits(ids: string[]): { units: Unit[] | null; failed: boolean } {
  const { items, failed } = useLoaded(ids, loadUnit);
  return { units: items, failed };
}

/** Whatever saved words and questions can come from: a lesson or a word set of a topic */
export type Source = Pick<Unit, 'id' | 'vocab' | 'exercises'>;

export const loadSource = async (id: string): Promise<Source> => (SET_ID.test(id) ? { ...(await loadWordSet(id)), exercises: [] } : loadUnit(id));

export function useSources(ids: string[]): { units: Source[] | null; failed: boolean } {
  const { items, failed } = useLoaded(ids, loadSource);
  return { units: items, failed };
}
