import { useEffect, useState } from 'react';
import { loadUnit } from '../data/curriculum';
import { loadWordSet, SET_ID } from '../data/words';
import type { Unit } from '../types';

/** Load several files by id; the last loaded ones stay in place while the list changes */
export function useLoaded<T>(ids: string[], load: (id: string) => Promise<T>): { items: T[] | null; failed: boolean } {
  const key = [...new Set(ids)].sort().join(',');
  const [state, setState] = useState<{ items: T[] | null; failed: boolean }>({ items: null, failed: false });
  useEffect(() => {
    let stale = false;
    Promise.all(key ? key.split(',').map(load) : []).then(
      (items) => !stale && setState({ items, failed: false }),
      () => !stale && setState((s) => ({ ...s, failed: true })),
    );
    return () => {
      stale = true;
    };
  }, [key]);
  return state;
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
