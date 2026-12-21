/**
 * Shared by the API routes (this folder holds no route itself: it exports no onRequest handler).
 * Two ways into an account:
 *  - username + 4-digit PIN, sent with every sync; wrong PINs lock the account for a while (see `lockFor`)
 *  - Google sign-in, which trades a Google token for a session token kept on the device (see `newSession`)
 */

export interface Env {
  DB: D1Database;
  /** OAuth client id of the Google Cloud project; public, set in wrangler.toml */
  GOOGLE_CLIENT_ID?: string;
  /** Only for local tests: where to read signing keys instead of Google */
  GOOGLE_CERTS_URL?: string;
}

export interface UserRow {
  username: string;
  pin: string;
  streak: number;
  last_active_date: string | null;
  activity: string;
}

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

/** Browsers say where a request comes from; other sites may not call the API on a visitor's behalf */
export const crossSite = (request: Request) => request.headers.get('Sec-Fetch-Site') === 'cross-site';

export async function sha256(s: string) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const getUser = (db: D1Database, username: string) => db.prepare('SELECT * FROM users WHERE username = ?').bind(username).first<UserRow>();

// ---------------- Username + PIN ----------------

/** Accounts made with Google are named `g:<id>`, which this pattern can never match */
export const USERNAME = /^[\p{L}\p{N}_.-]{2,30}$/u;

/** Every 5th wrong PIN in a row locks the account: 15 minutes, then twice as long each time, at most a day */
const LOCK_EVERY = 5;
const lockFor = (fails: number) => (fails % LOCK_EVERY ? 0 : Math.min(86_400_000, 15 * 60_000 * 2 ** (fails / LOCK_EVERY - 1)));
const locked = (until: number) => json({ error: `Nhập sai mã PIN nhiều lần. Thử lại sau ${Math.ceil((until - Date.now()) / 60_000)} phút.` }, 429);

export type PinCheck = { error: Response } | { error?: undefined; username: string; pinHash: string; existing: UserRow | null };

/** Checks a username and PIN; an unknown username passes, so the caller can create the account */
export async function checkPin(db: D1Database, rawUsername: unknown, rawPin: unknown): Promise<PinCheck> {
  const username = String(rawUsername ?? '')
    .trim()
    .toLowerCase();
  const pin = String(rawPin ?? '').trim();
  if (!USERNAME.test(username)) return { error: json({ error: 'Tên học viên phải dài 2–30 ký tự, không chứa khoảng trắng.' }, 400) };
  if (!/^\d{4}$/.test(pin)) return { error: json({ error: 'Mã PIN phải gồm đúng 4 chữ số.' }, 400) };

  const pinHash = await sha256(`korean-master:${username}:${pin}`);
  const [existing, failed] = await Promise.all([
    getUser(db, username),
    db.prepare('SELECT fails, locked_until FROM login_failures WHERE username = ?').bind(username).first<{ fails: number; locked_until: number }>(),
  ]);
  if (failed && failed.locked_until > Date.now()) return { error: locked(failed.locked_until) };

  if (existing && existing.pin !== pinHash) {
    const fails = (failed?.fails ?? 0) + 1;
    const until = lockFor(fails) ? Date.now() + lockFor(fails) : 0;
    await db
      .prepare(
        `INSERT INTO login_failures (username, fails, locked_until) VALUES (?, ?, ?)
         ON CONFLICT(username) DO UPDATE SET fails = excluded.fails, locked_until = excluded.locked_until`,
      )
      .bind(username, fails, until)
      .run();
    return { error: until ? locked(until) : json({ error: 'Sai mã PIN cho tên học viên này.' }, 401) };
  }
  if (failed) await db.prepare('DELETE FROM login_failures WHERE username = ?').bind(username).run();
  return { username, pinHash, existing };
}

// ---------------- Sessions (Google sign-in) ----------------

/** A session lasts a year from its last use; using it pushes the end back at most once a month */
const SESSION_MS = 365 * 86_400_000;
const EXTEND_AFTER_MS = 30 * 86_400_000;

/** Starts a session and returns its token; only the token's hash is stored */
export async function newSession(db: D1Database, username: string) {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const token = btoa(String.fromCharCode(...raw))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const now = Date.now();
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
    db.prepare('INSERT INTO sessions (token_hash, username, expires_at) VALUES (?, ?, ?)').bind(await sha256(token), username, now + SESSION_MS),
  ]);
  return token;
}

/** The account a session token belongs to, or null when it is unknown or has run out */
export async function sessionUser(db: D1Database, token: unknown): Promise<string | null> {
  if (typeof token !== 'string' || !/^[\w-]{43}$/.test(token)) return null;
  const hash = await sha256(token);
  const row = await db
    .prepare('SELECT username, expires_at FROM sessions WHERE token_hash = ?')
    .bind(hash)
    .first<{ username: string; expires_at: number }>();
  const now = Date.now();
  if (!row || row.expires_at < now) return null;
  if (row.expires_at - now < SESSION_MS - EXTEND_AFTER_MS) {
    await db
      .prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?')
      .bind(now + SESSION_MS, hash)
      .run();
  }
  return row.username;
}

export async function endSession(db: D1Database, token: unknown) {
  if (typeof token !== 'string' || !/^[\w-]{43}$/.test(token)) return;
  await db
    .prepare('DELETE FROM sessions WHERE token_hash = ?')
    .bind(await sha256(token))
    .run();
}

// ---------------- Google's public keys ----------------

const CERTS = 'https://www.googleapis.com/oauth2/v3/certs';
let keys: { byKid: Map<string, JsonWebKey>; until: number; fetchedAt: number } | null = null;

/** Google rotates its keys every few weeks: keep them as long as Google says, fetch again for an unknown key (at most once a minute) */
export async function googleKey(kid: string, certsUrl = CERTS): Promise<JsonWebKey | null> {
  const now = Date.now();
  const fresh = keys && keys.until > now;
  if (fresh && keys!.byKid.has(kid)) return keys!.byKid.get(kid)!;
  if (fresh && now - keys!.fetchedAt < 60_000) return null;

  const res = await fetch(certsUrl);
  if (!res.ok) throw new Error(`Google keys: HTTP ${res.status}`);
  const body = (await res.json()) as { keys?: (JsonWebKey & { kid?: string })[] };
  const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get('Cache-Control') || '')?.[1]) || 3600;
  keys = {
    byKid: new Map((body.keys || []).filter((k) => typeof k.kid === 'string').map((k) => [k.kid!, k])),
    until: now + maxAge * 1000,
    fetchedAt: now,
  };
  return keys.byKid.get(kid) ?? null;
}
