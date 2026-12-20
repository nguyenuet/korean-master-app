import { useSyncExternalStore } from 'react';

/** What <SaveLayer> shows: the "save to collection" dialog and the message at the bottom. Any component may open them. */
interface State {
  picking: string[] | null;
  toast: { id: number; text: string; action?: { label: string; run: () => void } } | null;
}

let state: State = { picking: null, toast: null };
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

export const saveDialog = {
  /** Ask which collections these items go to */
  open: (keys: string[]) => set({ picking: keys, toast: null }),
  close: () => set({ picking: null }),
  toast: (text: string, action?: { label: string; run: () => void }) => set({ toast: { id: Date.now(), text, action } }),
  closeToast: () => set({ toast: null }),
};

export const useSaveDialog = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => state,
  );
