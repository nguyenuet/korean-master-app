// Structural checks for lesson files. Usage: npm run check:units -- [s1-u6 s1-u7 ...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/data/units');
const ids = process.argv.length > 2 ? process.argv.slice(2) : fs.readdirSync(dir).map((f) => f.replace('.json', ''));
const hangul = /[가-힣]/;
let errors = 0;

for (const id of ids) {
  const err = (m) => {
    errors++;
    console.log(`${id}: ${m}`);
  };
  let u;
  try {
    u = JSON.parse(fs.readFileSync(path.join(dir, `${id}.json`), 'utf8'));
  } catch (e) {
    err(e.message);
    continue;
  }
  const str = (o, keys, where) => {
    for (const k of keys) if (typeof o?.[k] !== 'string' || !o[k].trim()) err(`${where}: missing "${k}"`);
  };
  const ko = (s, where) => {
    if (!hangul.test(s ?? '')) err(`${where}: no Korean text`);
    if ((s ?? '').length > 200) err(`${where}: over 200 characters (TTS limit)`);
  };

  // Examples show the word or grammar they are about in [brackets]
  const marked = (s, where) => {
    ko(s, where);
    if (!/^[^[\]]*(\[[^[\] ][^[\]]*\][^[\]]*)+$/.test(s ?? '')) err(`${where}: needs [brackets] around what it teaches`);
  };

  if (!(u.vocab?.length >= 15)) err(`only ${u.vocab?.length} vocab (need 15+)`);
  if (new Set(u.vocab?.map((v) => v.ko)).size !== u.vocab?.length) err('duplicate vocab');
  u.vocab?.forEach((v, i) => {
    str(v, ['ko', 'vi', 'roman', 'example', 'exampleVi'], `vocab ${i + 1}`);
    ko(v.ko, `vocab ${i + 1}`);
    marked(v.example, `vocab ${i + 1} example`);
    if (hangul.test(v.vi ?? '')) err(`vocab ${i + 1}: Hangul in "vi"`);
    if (hangul.test(v.roman ?? '')) err(`vocab ${i + 1}: Hangul in "roman"`);
  });

  if (!(u.grammar?.length >= 3)) err('need 3+ grammar points');
  u.grammar?.forEach((g, i) => {
    str(g, ['pattern', 'meaning', 'explanation'], `grammar ${i + 1}`);
    if (!g.rules?.length) err(`grammar ${i + 1}: no rules`);
    g.rules?.forEach((r) => str(r, ['condition', 'form', 'sample'], `grammar ${i + 1} rule`));
    if (!(g.mistakes?.length >= 2)) err(`grammar ${i + 1}: need 2+ mistakes`);
    if (!(g.examples?.length >= 3)) err(`grammar ${i + 1}: need 3+ examples`);
    g.examples?.forEach((e) => {
      str(e, ['ko', 'vi'], `grammar ${i + 1} example`);
      marked(e.ko, `grammar ${i + 1} example`);
    });
  });

  const d = u.dialogue;
  str(d, ['title', 'context'], 'dialogue');
  for (const k of ['A', 'B']) {
    str(d?.speakers?.[k], ['name', 'nameKo', 'gender'], `speaker ${k}`);
    if (!['female', 'male'].includes(d?.speakers?.[k]?.gender)) err(`speaker ${k}: bad gender`);
  }
  if (d?.speakers?.A?.gender === d?.speakers?.B?.gender) err('speakers must be one female, one male');
  if (!(d?.lines?.length >= 8)) err('dialogue needs 8+ lines');
  d?.lines?.forEach((l, i) => {
    str(l, ['ko', 'vi'], `line ${i + 1}`);
    ko(l.ko, `line ${i + 1}`);
    if (!['A', 'B'].includes(l.speaker)) err(`line ${i + 1}: bad speaker`);
  });

  const want = { fill: 3, match: 1, reading: 2, 'listen-choice': 2, 'listen-order': 2 };
  const n = {};
  const prefix = id.replace('-', '');
  if (u.exercises?.length !== 10) err(`${u.exercises?.length} exercises (need 10)`);
  if (new Set(u.exercises?.map((e) => e.id)).size !== u.exercises?.length) err('duplicate exercise ids');
  for (const e of u.exercises ?? []) {
    n[e.type] = (n[e.type] ?? 0) + 1;
    str(e, ['id', 'prompt', 'explanation'], e.id);
    if (!e.id?.startsWith(`${prefix}-e`)) err(`${e.id}: id must start with ${prefix}-e`);
    if (e.options) {
      if (!(e.options.length >= 3 && e.options.length <= 4)) err(`${e.id}: need 3-4 options`);
      if (!Number.isInteger(e.answer) || !e.options[e.answer]) err(`${e.id}: answer out of range`);
      if (new Set(e.options.map((o) => o.trim())).size !== e.options.length) err(`${e.id}: duplicate options`);
    } else if (['fill', 'reading', 'listen-choice'].includes(e.type)) err(`${e.id}: no options`);
    if (e.type === 'fill' && (e.sentence?.split('___').length !== 2 || !e.sentenceVi)) err(`${e.id}: needs exactly one ___ and sentenceVi`);
    if (e.type === 'reading') {
      str(e, ['passage', 'passageVi', 'question'], e.id);
    }
    if (e.type === 'match') {
      if (e.pairs?.length !== 5) err(`${e.id}: need 5 pairs`);
      for (const k of ['ko', 'vi']) if (new Set(e.pairs?.map((p) => p[k])).size !== e.pairs?.length) err(`${e.id}: duplicate ${k}`);
    }
    if (e.type.startsWith('listen')) ko(e.audio, e.id);
    if (e.type === 'listen-order') {
      str(e, ['translation'], e.id);
      if (e.words?.join(' ') !== e.audio) err(`${e.id}: words joined with spaces must equal audio`);
      if (!(e.words?.length >= 3 && e.words.length <= 8)) err(`${e.id}: need 3-8 words`);
      if (new Set(e.words).size !== e.words?.length) err(`${e.id}: repeated word chip`);
    }
    if (/(đáp án|lựa chọn|câu) [ABCD1-4]\b/.test(e.explanation ?? '')) err(`${e.id}: do not refer to options by letter/number (they are shuffled)`);
  }
  for (const [t, c] of Object.entries(want)) if (n[t] !== c) err(`${n[t] ?? 0} "${t}" exercises (need ${c})`);
}
console.log(errors ? `${errors} problem(s)` : `OK: ${ids.length} unit(s)`);
process.exit(errors ? 1 : 0);
