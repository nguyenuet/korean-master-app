/**
 * Cloudflare Pages Function: /api/progress
 *  - GET  → health check (is D1 bound?)
 *  - POST { token, data? } → merges the device's progress with the cloud copy (never loses data)
 *         and returns the merged state. The token comes from /api/auth.
 */

import { cleanCollections, mergeCollections } from '../../src/shared/collections';
import { RESULT_ID } from '../../src/shared/ids';
import { cleanReviews, mergeReviews } from '../../src/shared/reviews';
import { getUser, json, sessionUser, type Env } from '../_lib/auth';

interface UnitRow {
  unit_id: string;
  completed: boolean | number;
  best_score: number;
}

interface ClientData {
  streak?: number;
  last_active_date?: string | null;
  activity?: string[];
  units?: UnitRow[];
  collections?: unknown;
  reviews?: unknown;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const MAX_DOC = 600_000;
class TooLarge extends Error {}
/** How often a sync starts over because another device wrote first */
const MAX_ROUNDS = 8;

/** A stored document that no longer parses is treated as empty rather than blocking every sync */
function parseStored(text: string | undefined): unknown {
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

function cleanDates(arr: unknown): string[] {
  if (!Array.isArray(arr)) return [];
  return arr.filter((d): d is string => typeof d === 'string' && DATE_RE.test(d));
}

/** Consecutive study days ending at `last` */
function streakEndingAt(activity: string[], last: string | null): number {
  const days = new Set(activity);
  let n = 0;
  for (let t = last ? Date.parse(last) : NaN; !isNaN(t) && days.has(new Date(t).toISOString().slice(0, 10)); t -= 86_400_000) n++;
  return n;
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  if (!env.DB) return json({ ok: false, error: 'D1 binding "DB" not configured' }, 503);
  try {
    await env.DB.prepare('SELECT 1 FROM users LIMIT 1').first();
    return json({ ok: true });
  } catch (e) {
    console.error('health check', e);
    return json({ ok: false }, 500);
  }
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.DB) return json({ error: 'Cơ sở dữ liệu chưa được cấu hình (thiếu binding DB).' }, 503);

  let body: { token?: unknown; data?: ClientData } | null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  if (!body || typeof body !== 'object') return json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  // A page opened before passwords existed still sends a PIN: it must reload, and must not forget that PIN
  if (body.token === undefined) return json({ error: 'Tải lại trang để tiếp tục đồng bộ.' }, 401);

  try {
    const username = await sessionUser(env.DB, body.token);
    const sent = readSent(body.data || {});
    for (let round = 0; username && round < MAX_ROUNDS; round++) {
      const result = await mergeOnce(env.DB, username, sent);
      if (result === 'gone') break;
      if (result !== 'overtaken') return json({ ok: true, ...result, syncedAt: new Date().toISOString() });
      await new Promise((r) => setTimeout(r, Math.random() * 60 * (round + 1)));
    }
    // signedOut: the device drops the session and asks to sign in again; its progress stays
    if (!username || !(await getUser(env.DB, username)))
      return json({ error: 'Phiên đăng nhập đã hết. Đăng nhập lại để đồng bộ.', signedOut: true }, 401);
    return json({ error: 'Nhiều máy đang đồng bộ cùng lúc. Thử lại sau giây lát.' }, 503);
  } catch (e) {
    if (e instanceof TooLarge) return json({ error: 'Dữ liệu quá lớn để đồng bộ. Hãy xóa bớt bộ sưu tập.' }, 413);
    console.error('progress sync', e);
    return json({ error: 'Lỗi máy chủ, dữ liệu vẫn an toàn trên máy. Thử lại sau.' }, 500);
  }
};

/** What the device sent, with anything malformed left out */
function readSent(data: ClientData) {
  const units = Array.isArray(data.units) ? data.units.slice(0, 1000) : [];
  return {
    lastActive: data.last_active_date && DATE_RE.test(data.last_active_date) ? data.last_active_date : null,
    streak: Math.max(0, Math.floor(Number(data.streak) || 0)),
    activity: cleanDates(data.activity),
    units: units
      .filter((u) => u && typeof u.unit_id === 'string' && RESULT_ID.test(u.unit_id))
      .map((u) => ({ id: u.unit_id, done: u.completed ? 1 : 0, score: Math.min(100, Math.max(0, Math.round(Number(u.best_score) || 0))) })),
    collections: cleanCollections(data.collections),
    reviews: cleanReviews(data.reviews),
  };
}

/**
 * Reads the cloud copy, merges and writes back only what changed. Another device may write between the
 * read and the write: each write therefore names the text it replaces, and when that is no longer there
 * the answer is 'overtaken' and the merge runs again. Merging twice does no harm.
 */
async function mergeOnce(db: D1Database, username: string, sent: ReturnType<typeof readSent>) {
  const [user, collectionsRow, reviewsRow] = await Promise.all([
    getUser(db, username),
    db.prepare('SELECT data FROM collections WHERE username = ?').bind(username).first<{ data: string }>(),
    db.prepare('SELECT data FROM reviews WHERE username = ?').bind(username).first<{ data: string }>(),
  ]);
  if (!user) return 'gone';

  // ---- Study days: the history is the union, the streak belongs to the latest day ----
  const cloudDay = user.last_active_date;
  const cloudIsLater = !sent.lastActive || (!!cloudDay && cloudDay > sent.lastActive);
  const lastActive = cloudIsLater ? cloudDay : sent.lastActive;
  const activity = [...new Set([...cleanDates(parseStored(user.activity)), ...sent.activity])].sort().slice(-4000); // ~10 years
  const streak = Math.max(
    cloudIsLater ? user.streak : cloudDay === sent.lastActive ? Math.max(user.streak, sent.streak) : sent.streak,
    // The merged history can join days studied on different devices into one longer streak
    streakEndingAt(activity, lastActive),
  );
  const activityText = JSON.stringify(activity);

  /** Writes that must find what was read above */
  const guarded: D1PreparedStatement[] = [];
  if (streak !== user.streak || lastActive !== cloudDay || activityText !== user.activity) {
    guarded.push(
      db
        .prepare(
          `UPDATE users SET streak = ?, last_active_date = ?, activity = ?, updated_at = datetime('now')
           WHERE username = ? AND streak = ? AND last_active_date IS ? AND activity = ?`,
        )
        .bind(streak, lastActive, activityText, username, user.streak, cloudDay, user.activity),
    );
  }

  // ---- Collections and spaced review: the latest change of each item wins ----
  const merge = <T>(table: 'collections' | 'reviews', row: { data: string } | null, clean: (v: unknown) => T, join: (a: T, b: T) => T, mine: T) => {
    const stored = clean(parseStored(row?.data));
    const merged = join(stored, mine);
    const text = JSON.stringify(merged);
    if (text.length > MAX_DOC) throw new TooLarge();
    if (text !== JSON.stringify(stored)) {
      guarded.push(
        row
          ? db.prepare(`UPDATE ${table} SET data = ?, updated_at = datetime('now') WHERE username = ? AND data = ?`).bind(text, username, row.data)
          : db.prepare(`INSERT OR IGNORE INTO ${table} (username, data) VALUES (?, ?)`).bind(username, text),
      );
    }
    return merged;
  };
  const collections = merge('collections', collectionsRow, cleanCollections, mergeCollections, sent.collections);
  const reviews = merge('reviews', reviewsRow, cleanReviews, mergeReviews, sent.reviews);

  // ---- Results: completed once stays completed, the best score stays; safe in any order ----
  const results = db
    .prepare(
      `INSERT INTO progress (username, unit_id, completed, best_score)
       SELECT ?, value ->> 'id', value ->> 'done', value ->> 'score' FROM json_each(?) WHERE true
       ON CONFLICT(username, unit_id) DO UPDATE SET
         completed = MAX(completed, excluded.completed),
         best_score = MAX(best_score, excluded.best_score),
         updated_at = datetime('now')
       WHERE excluded.completed > completed OR excluded.best_score > best_score`,
    )
    .bind(username, JSON.stringify(sent.units));
  const all = db.prepare('SELECT unit_id, completed, best_score FROM progress WHERE username = ?').bind(username);

  const done = await db.batch([...guarded, results, all]);
  if (done.slice(0, guarded.length).some((r) => !r.meta.changes)) return 'overtaken';
  const units = done[done.length - 1].results as { unit_id: string; completed: number; best_score: number }[];
  return {
    user: { username, streak, last_active_date: lastActive, activity },
    units: units.map((u) => ({ ...u, completed: !!u.completed })),
    collections,
    reviews,
  };
}
