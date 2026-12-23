/**
 * Gathers the zips brought home by kaggle.py into one folder ready to publish:
 *   node scripts/voices/collect.mjs <folder with voices-*.zip> <folder to publish>
 * Then: npx wrangler pages deploy <folder to publish> --project-name=korean-master-voice
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [from, to] = process.argv.slice(2).map((p) => resolve(p));
mkdirSync(to, { recursive: true });
// Windows' own tar reads zip files
const tar = process.platform === 'win32' ? join(process.env.SystemRoot, 'System32', 'tar.exe') : 'bsdtar';
for (const zip of readdirSync(from).filter((f) => /^voices-.*\.zip$/.test(f))) execFileSync(tar, ['-xf', join(from, zip), '-C', to]);
// A missing recording must answer 404, so that the app falls back at once
writeFileSync(join(to, '404.html'), '404');
writeFileSync(join(to, '_headers'), '/*.mp3\n  Cache-Control: public, max-age=31536000, immutable\n  X-Robots-Tag: noindex\n');
const mp3 = readdirSync(to).filter((f) => f.endsWith('.mp3'));
const small = mp3.filter((f) => statSync(join(to, f)).size < 1500);
console.log(
  `${mp3.length} recordings, ${Math.round(mp3.reduce((n, f) => n + statSync(join(to, f)).size, 0) / 1e6)} MB`,
  small.length ? `too small: ${small}` : '',
);
