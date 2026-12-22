import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vitest/config';

const ID = 'virtual:search-index';
const read = (file: string) => JSON.parse(readFileSync(new URL(`./src/data/${file}`, import.meta.url), 'utf8'));

/** Words and grammar of every lesson and word set, small enough to search them all without opening each file */
function searchIndex(): Plugin {
  return {
    name: 'search-index',
    resolveId: (id) => (id === ID ? '\0' + ID : undefined),
    load(id) {
      if (id !== '\0' + ID) return;
      const units = readdirSync(new URL('./src/data/units', import.meta.url))
        .filter((f) => f.endsWith('.json'))
        .map((f) => {
          this.addWatchFile(fileURLToPath(new URL(`./src/data/units/${f}`, import.meta.url)));
          const u = read(`units/${f}`);
          return [
            f.slice(0, -5),
            u.vocab.map((v: { ko: string; vi: string }) => [v.ko, v.vi]),
            u.grammar.map((g: { pattern: string; meaning: string }) => [g.pattern, g.meaning]),
          ];
        });
      const sets = [1, 2, 3].flatMap((stage) => {
        const count: Record<string, number> = {};
        return read(`words/${stage}.json`).map((s: { topic: string; title: string; words: { ko: string; vi: string }[] }) => {
          count[s.topic] = (count[s.topic] ?? 0) + 1;
          return [stage, s.topic, count[s.topic], s.title, s.words.map((w) => [w.ko, w.vi])];
        });
      });
      return `export default ${JSON.stringify({ units, sets })};`;
    },
  };
}

export default defineConfig({
  plugins: [react(), searchIndex()],
  // `npm run dev` has no server functions of its own: run `npm run dev:api` next to it for sound and sync
  server: { proxy: { '/api': 'http://127.0.0.1:8788' } },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 60_000, maxWorkers: 2 },
});
