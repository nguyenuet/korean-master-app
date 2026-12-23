/**
 * Lists every recording the app needs: node scripts/voices/list.mjs [folder with the mp3 files already made]
 * Writes scripts/voices/jobs.json: [{ file, parts: [{ voice, say }] }], only the missing ones when a folder is given.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { castDialogue, castExercise, castLesson, recordingName, TOPIC_VOICES } from '../../src/shared/voices.ts';
import { BLOCKS, FINALS, GROUPS } from '../../src/data/hangul.ts';

const data = new URL('../../src/data/', import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, data), 'utf8'));
const jobs = new Map();

const SINO = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
const HOURS = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두'];
function sino(n) {
  let out = '';
  for (const [unit, name] of [
    [1000, '천'],
    [100, '백'],
    [10, '십'],
    [1, ''],
  ]) {
    const d = Math.floor(n / unit) % 10;
    if (d) out += (d === 1 && name ? '' : SINO[d]) + name;
  }
  return out;
}
/** Numbers as they are read aloud, no quotation marks */
const spoken = (text) =>
  text
    .replace(/(\d+)시/g, (_, n) => `${HOURS[n]} 시`)
    .replace(/\b6월/g, '유월')
    .replace(/\b10월/g, '시월')
    .replace(/%/g, ' 퍼센트')
    .replace(/\d+/g, (n) => sino(Number(n)))
    .replace(/[“”‘’"']/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const other = (voice) => (voice[0] === 'F' ? 'M' : 'F') + voice[1];

function add(text, voice, cast) {
  const plain = text.replace(/[[\]]/g, '').trim();
  const file = recordingName(plain, cast ? voice : undefined);
  const known = jobs.get(file);
  if (known) {
    if (known.text !== plain) throw new Error(`Two texts share ${file}: ${known.text} / ${plain}`);
    return;
  }
  // "가: … 나: …" and "… – …" are two people talking
  const turns = plain.replace(/^가: /, '').split(/ 나: | [–-] /);
  jobs.set(file, { file, text: plain, parts: turns.map((t, i) => ({ voice: i % 2 ? other(voice) : voice, say: spoken(t) })) });
}

const units = readdirSync(new URL('units/', data))
  .map((f) => /^s(\d)-u(\d+)\.json$/.exec(f))
  .filter(Boolean);
units.sort((a, b) => a[1] - b[1] || a[2] - b[2]);
units.forEach(([file], n) => {
  const u = read(`units/${file}`);
  const cast = castLesson(n);
  for (const v of u.vocab) for (const t of [v.ko, v.example]) if (t) add(t, cast.words);
  for (const g of u.grammar) for (const e of g.examples) add(e.ko, cast.grammar);
  const people = castDialogue(u.dialogue.speakers);
  for (const l of u.dialogue.lines) add(l.ko, people[l.speaker], true);
  for (const e of u.exercises) {
    if (!e.audio) continue;
    const voice = castExercise(e.id, e.voice);
    if (!voice) throw new Error(`No voice for ${e.id}`);
    add(e.audio, voice, true);
  }
});
for (const stage of [1, 2, 3]) {
  const count = {};
  for (const set of read(`words/${stage}.json`)) {
    count[set.topic] = (count[set.topic] ?? 0) + 1;
    const voices = TOPIC_VOICES[set.topic];
    const voice = voices[(count[set.topic] + stage) % voices.length];
    for (const w of set.words) for (const t of [w.ko, w.example]) if (t) add(t, voice);
  }
  for (const d of read(`dictation/${stage}.json`)) {
    const people = castDialogue(d.speakers);
    for (const l of d.lines) add(l.ko, people[l.speaker], true);
  }
}
for (const g of GROUPS) for (const l of g.letters) add(l.say, 'F3');
for (const b of BLOCKS) add(b.ko, 'F3');
for (const f of FINALS) add(f.word, 'F3');

const have = process.argv[2] && existsSync(process.argv[2]) ? new Set(readdirSync(process.argv[2]).map((f) => f.replace('.mp3', ''))) : new Set();
const list = [...jobs.values()].filter((j) => !have.has(j.file));
writeFileSync(new URL('jobs.json', import.meta.url), JSON.stringify(list));
const voices = {};
for (const j of list) for (const p of j.parts) voices[p.voice] = (voices[p.voice] ?? 0) + 1;
console.log(`${jobs.size} recordings, ${list.length} to make, ${list.reduce((n, j) => n + j.text.length, 0)} characters`, JSON.stringify(voices));
const odd = list.filter((j) => j.parts.some((p) => /[^가-힣ㄱ-ㅣ .,?!…·:]/.test(p.say)));
if (odd.length)
  console.log(
    'Check how these are read:',
    odd.slice(0, 40).map((j) => j.parts.map((p) => p.say).join(' / ')),
  );
