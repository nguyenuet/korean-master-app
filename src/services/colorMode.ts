import { useSyncExternalStore } from 'react';

type Mode = 'light' | 'dark';
export type ColorChoice = Mode | 'system';

/** Also read by the inline script in index.html, which sets the class before the first paint */
const KEY = 'km_color_mode';
const system = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set<() => void>();

const current = (): Mode => (document.documentElement.classList.contains('dark') ? 'dark' : 'light');

function apply(mode: Mode) {
  document.documentElement.classList.toggle('dark', mode === 'dark');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'dark' ? '#141519' : '#ffffff');
  listeners.forEach((l) => l());
}

// Follow the device until the learner chooses
system.addEventListener('change', () => {
  if (!localStorage.getItem(KEY)) apply(system.matches ? 'dark' : 'light');
});

const choice = (): ColorChoice => (localStorage.getItem(KEY) as Mode | null) ?? 'system';

export function setColorChoice(next: ColorChoice) {
  if (next === 'system') localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, next);
  apply(next === 'system' ? (system.matches ? 'dark' : 'light') : next);
}

export const toggleColorMode = () => setColorChoice(current() === 'dark' ? 'light' : 'dark');

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** The colours on screen */
export const useColorMode = () => useSyncExternalStore(subscribe, current);

/** What the learner chose; 'system' follows the device */
export const useColorChoice = () => useSyncExternalStore(subscribe, choice);
