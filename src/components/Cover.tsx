import { memo } from 'react';
import { themeOf } from '../theme';

const L = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const V = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const T = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';

function jamo(text: string) {
  const out: string[] = [];
  for (const ch of text) {
    const c = ch.charCodeAt(0) - 0xac00;
    if (c < 0 || c > 11171) continue;
    out.push(L[Math.floor(c / 588)], V[Math.floor((c % 588) / 28)]);
    if (c % 28) out.push(T[c % 28]);
  }
  return out;
}

/** Shapes that sit in a 100 x 100 tile */
const SHAPES = [
  <circle key="dot" cx="50" cy="50" r="50" />,
  <path key="quarter" d="M0 0h100A100 100 0 0 1 0 100z" />,
  <path key="half" d="M0 50a50 50 0 0 1 100 0z M0 100a50 50 0 0 1 100 0z" />,
  <path key="leaf" d="M0 0h50a50 50 0 0 1 50 50v50H50A50 50 0 0 1 0 50z" />,
  <path key="ring" fillRule="evenodd" d="M50 0a50 50 0 1 0 0 100A50 50 0 0 0 50 0zm0 27a23 23 0 1 1 0 46 23 23 0 0 1 0-46z" />,
  <path key="bars" d="M0 0h20v100H0zM40 0h20v100H40zM80 0h20v100H80z" />,
  <path key="step" d="M0 0h50v50h50v50H0z" />,
];

/** Artwork of a lesson: the letters of its Korean title set among plain shapes, in the colours of its level */
export const Cover = memo(function Cover({
  text,
  level,
  cols = 3,
  rows = 2,
  className = '',
}: {
  text: string;
  level: number;
  cols?: number;
  rows?: number;
  className?: string;
}) {
  const colors = themeOf(level).cover;
  let h = 2166136261;
  for (const c of `${level}${text}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = (n: number) => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) ^ (h >>> 13);
    return (h >>> 0) % n;
  };

  const letters = jamo(text);
  const grounds: number[] = [];
  const tiles = [];
  let next = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      // Neighbours never share a ground; the level's own colour comes up twice as often
      let bg = [0, 0, 1, 2, 3][rnd(5)];
      while ((x > 0 && bg === grounds[i - 1]) || (y > 0 && bg === grounds[i - cols])) bg = (bg + 1) % 4;
      grounds.push(bg);
      const fg = (bg + 1 + rnd(3)) % 4;
      const isLetter = (x + y) % 2 === 0;
      const shape = rnd(SHAPES.length);
      const turn = rnd(4) * 90;
      tiles.push(
        <g key={i} transform={`translate(${x * 100} ${y * 100})`}>
          <rect width="100.5" height="100.5" fill={colors[bg]} />
          {isLetter ? (
            <text x="50" y="83" textAnchor="middle" fontSize="92" fontWeight="800" fill={colors[fg]}>
              {letters[next++ % letters.length]}
            </text>
          ) : (
            <g fill={colors[fg]} transform={`rotate(${turn} 50 50)`}>
              {SHAPES[shape]}
            </g>
          )}
        </g>,
      );
    }
  }

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${cols * 100} ${rows * 100}`}
      preserveAspectRatio="xMidYMid slice"
      className={`block select-none font-ko ${className}`}
    >
      {tiles}
    </svg>
  );
});
