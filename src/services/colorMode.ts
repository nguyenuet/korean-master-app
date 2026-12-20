import { useSyncExternalStore } from 'react';

type Mode = 'light' | 'dark';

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

export const toggleColorMode = () => {
  const next = current() === 'dark' ? 'light' : 'dark';
  localStorage.setItem(KEY, next);
  apply(next);
};

export const useColorMode = () =>
  useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, current);
