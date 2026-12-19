/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', '"Pretendard Variable"', 'system-ui', 'sans-serif'],
        ko: ['"Pretendard Variable"', '"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Celadon green: the one accent of the interface
        brand: {
          50: '#eff7f4', 100: '#dbede6', 200: '#b8dacd', 300: '#86bda9', 400: '#4f9a82',
          500: '#2f7f67', 600: '#1f6a54', 700: '#195644', 800: '#164539', 900: '#12382f',
        },
        // Persimmon: only for the study streak
        ember: { 50: '#fef4ee', 100: '#fde5d8', 300: '#f5a67e', 500: '#e8682f', 700: '#ad4418' },
        ink: { DEFAULT: '#15211d', soft: '#465550', mute: '#697772' },
        paper: '#f6f8f7',
        line: '#e2e8e5',
      },
      boxShadow: {
        card: '0 1px 2px rgb(21 33 29 / 0.04)',
        lift: '0 8px 24px -10px rgb(21 33 29 / 0.18)',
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
