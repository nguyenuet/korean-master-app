import { useEffect, useState } from 'react';
import { loadUnit } from '../data/curriculum';
import type { Unit } from '../types';

/** Load several lessons; the last loaded set stays in place while the list changes */
export function useUnits(ids: string[]): { units: Unit[] | null; failed: boolean } {
  const key = [...new Set(ids)].sort().join(',');
  const [state, setState] = useState<{ units: Unit[] | null; failed: boolean }>({ units: null, failed: false });
  useEffect(() => {
    let stale = false;
    Promise.all(key ? key.split(',').map(loadUnit) : []).then(
      (units) => !stale && setState({ units, failed: false }),
      () => !stale && setState((s) => ({ ...s, failed: true })),
    );
    return () => {
      stale = true;
    };
  }, [key]);
  return state;
}
