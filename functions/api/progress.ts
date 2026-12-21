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

  let body: { token?: unknown; data?: ClientData };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }
  const data: ClientData = body.data || {};

  // A page opened before passwords existed still sends a PIN: it must reload, and must not forget that PIN
  if (body.token === undefined) return json({ error: 'Tải lại trang để tiếp tục đồng bộ.' }, 401);
  const username = await sessionUser(env.DB, body.token);
  const existing = username ? await getUser(env.DB, username) : null;
  // signedOut: the device drops the session and asks to sign in again; its progress stays
  if (!username || !existing) return json({ error: 'Phiên đăng nhập đã hết. Đăng nhập lại để đồng bộ.', signedOut: true }, 401);

  // ---- Merge user-level stats ----
  const localDate = data.last_active_date && DATE_RE.test(data.last_active_date) ? data.last_active_date : null;
  const localStreak = Math.max(0, Math.floor(Number(data.streak) || 0));

  let streak = localStreak;
  let lastActive = localDate;
  let activity = cleanDates(data.activity);

  const srvDate = existing.last_active_date;
  if (!localDate || (srvDate && srvDate > localDate)) {
    streak = existing.streak;
    lastActive = srvDate;
  } else if (srvDate === localDate) {
    streak = Math.max(existing.streak, localStreak);
  }
  activity = [...new Set([...cleanDates(parseStored(existing.activity)), ...activity])];
  activity = activity.sort().slice(-4000); // full multi-year history (~10 years)
  // The merged history can join days studied on different devices into one longer streak
  streak = Math.max(streak, streakEndingAt(activity, lastActive));

  const stmts: D1PreparedStatement[] = [
    env.DB.prepare(
      `UPDATE users SET streak = ?, last_active_date = ?, activity = ?, updated_at = datetime('now')
       WHERE username = ?`,
    ).bind(streak, lastActive, JSON.stringify(activity), username),
  ];

  // ---- Merge unit progress (completed = OR, best_score = MAX) ----
  const units = Array.isArray(data.units) ? data.units.slice(0, 500) : [];
  for (const u of units) {
    if (!u || typeof u.unit_id !== 'string' || !RESULT_ID.test(u.unit_id)) continue;
    const completed = u.completed ? 1 : 0;
    const score = Math.min(100, Math.max(0, Math.round(Number(u.best_score) || 0)));
    stmts.push(
      env.DB.prepare(
        `INSERT INTO progress (username, unit_id, completed, best_score) VALUES (?, ?, ?, ?)
         ON CONFLICT(username, unit_id) DO UPDATE SET
           completed = MAX(progress.completed, excluded.completed),
           best_score = MAX(progress.best_score, excluded.best_score),
           updated_at = datetime('now')`,
      ).bind(username, u.unit_id, completed, score),
    );
  }

  try {
    // ---- Merge the JSON documents: collections and spaced review (the latest change of each item wins) ----
    const saveDoc = async <T>(table: 'collections' | 'reviews', clean: (input: unknown) => T, merge: (a: T, b: T) => T, sent: unknown) => {
      const row = await env.DB.prepare(`SELECT data FROM ${table} WHERE username = ?`).bind(username).first<{ data: string }>();
      const stored = clean(parseStored(row?.data));
      const merged = merge(stored, clean(sent));
      const text = JSON.stringify(merged);
      if (text.length > MAX_DOC) throw new TooLarge();
      if (text !== JSON.stringify(stored)) {
        stmts.push(
          env.DB.prepare(
            `INSERT INTO ${table} (username, data) VALUES (?, ?)
             ON CONFLICT(username) DO UPDATE SET data = excluded.data, updated_at = datetime('now')`,
          ).bind(username, text),
        );
      }
      return merged;
    };
    const collections = await saveDoc('collections', cleanCollections, mergeCollections, data.collections);
    const reviews = await saveDoc('reviews', cleanReviews, mergeReviews, data.reviews);

    await env.DB.batch(stmts);
    const { results } = await env.DB.prepare('SELECT unit_id, completed, best_score FROM progress WHERE username = ?')
      .bind(username)
      .all<{ unit_id: string; completed: number; best_score: number }>();

    return json({
      ok: true,
      user: { username, streak, last_active_date: lastActive, activity },
      units: (results || []).map((r) => ({
        unit_id: r.unit_id,
        completed: !!r.completed,
        best_score: r.best_score,
      })),
      collections,
      reviews,
      syncedAt: new Date().toISOString(),
    });
  } catch (e) {
    if (e instanceof TooLarge) return json({ error: 'Dữ liệu quá lớn để đồng bộ. Hãy xóa bớt bộ sưu tập.' }, 413);
    console.error('progress sync', e);
    return json({ error: 'Lỗi máy chủ, dữ liệu vẫn an toàn trên máy. Thử lại sau.' }, 500);
  }
};
