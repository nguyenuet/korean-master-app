import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // `npm run dev` has no server functions of its own: run `npm run dev:api` next to it for sound and sync
  server: { proxy: { '/api': 'http://127.0.0.1:8788' } },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 60_000, maxWorkers: 2 },
});
