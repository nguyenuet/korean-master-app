import type { CSSProperties } from 'react';

interface LevelTheme {
  /** Cover artwork: ground, shadow tone, light tone, contrast tone */
  cover: [string, string, string, string];
  /** Text colour that reads on the ground */
  on: string;
  accent: string;
  soft: string;
  text: string;
}

/** Six levels, six stripes, after the colour bands of saekdong cloth */
const THEMES: Record<number, LevelTheme> = {
  1: { cover: ['#ffc23d', '#f4623a', '#fff0c7', '#16171d'], on: '#16171d', accent: '232 160 0', soft: '255 246 224', text: '143 88 0' },
  2: { cover: ['#f4623a', '#a92f12', '#ffd8c9', '#ffc23d'], on: '#ffffff', accent: '244 98 58', soft: '255 240 235', text: '179 54 20' },
  3: { cover: ['#f59cba', '#cf3470', '#ffe4ed', '#2f5bea'], on: '#16171d', accent: '222 82 136', soft: '255 239 245', text: '174 38 92' },
  4: { cover: ['#1c9a74', '#0c5542', '#cdeee1', '#ffc23d'], on: '#ffffff', accent: '28 154 116', soft: '230 246 240', text: '13 105 77' },
  5: { cover: ['#2f5bea', '#182c94', '#d5dfff', '#ff8f66'], on: '#ffffff', accent: '47 91 234', soft: '236 241 255', text: '35 72 199' },
  6: { cover: ['#34275f', '#1a1233', '#dcd4f4', '#f4623a'], on: '#ffffff', accent: '101 80 178', soft: '242 239 252', text: '78 59 150' },
};

export const themeOf = (level: number) => THEMES[level] ?? THEMES[5];

const mix = (rgb: string, other: number[], share: number) =>
  rgb
    .split(' ')
    .map((c, i) => Math.round(Number(c) * share + other[i] * (1 - share)))
    .join(' ');

/** CSS variables that colour everything inside an element with the level's accent */
export const accentOf = (level: number, dark: boolean): CSSProperties => {
  const t = themeOf(level);
  const v = dark
    ? { accent: mix(t.accent, [255, 255, 255], 0.88), soft: mix(t.accent, [20, 21, 25], 0.22), text: mix(t.accent, [255, 255, 255], 0.5) }
    : t;
  return { '--accent': v.accent, '--accent-soft': v.soft, '--accent-text': v.text } as CSSProperties;
};
