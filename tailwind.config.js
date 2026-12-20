const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', '"Pretendard Variable"', 'system-ui', 'sans-serif'],
        ko: ['"Pretendard Variable"', 'Manrope', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: { DEFAULT: '#16171d', soft: '#4a4d59', mute: '#70737f' },
        canvas: '#f7f7f8',
        line: '#e7e7ea',
        // The colour of the level on screen, set by <Accent>
        accent: { DEFAULT: v('accent'), soft: v('accent-soft'), text: v('accent-text') },
        good: { DEFAULT: '#12865a', soft: '#e7f6ef' },
        bad: { DEFAULT: '#d0344c', soft: '#fdeef0' },
        flame: '#f4623a',
      },
      boxShadow: {
        card: '0 1px 2px rgb(22 23 29 / 0.05)',
        lift: '0 2px 4px rgb(22 23 29 / 0.04), 0 14px 30px -12px rgb(22 23 29 / 0.18)',
        pop: '0 24px 64px -16px rgb(22 23 29 / 0.35)',
      },
      keyframes: {
        wave: { '0%,100%': { transform: 'scaleY(0.35)' }, '50%': { transform: 'scaleY(1)' } },
        pop: { '0%': { transform: 'translateY(8px)', opacity: '0' }, '100%': { transform: 'none', opacity: '1' } },
      },
      animation: {
        wave: 'wave 0.9s ease-in-out infinite',
        pop: 'pop 0.22s ease-out',
      },
    },
  },
  plugins: [],
};
