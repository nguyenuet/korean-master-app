/**
 * Shared by the API routes (this folder holds no route itself: it exports no onRequest handler).
 * Signing in, with an ID and password or with Google, gives the device a session token (see `newSession`);
 * every sync sends that token. Wrong passwords lock the account for a while (see `lockFor`).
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
  /** Password hash, see `hashPassword` */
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

const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

async function sha256(s: string) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return hex(new Uint8Array(h));
}

export const getUser = (db: D1Database, username: string) => db.prepare('SELECT * FROM users WHERE username = ?').bind(username).first<UserRow>();

// ---------------- ID + password ----------------

/** Accounts made with Google are named `g:<id>`, which this pattern can never match */
const ID = /^[\p{L}\p{N}_.-]{2,30}$/u;
const cleanId = (raw: unknown) =>
  String(raw ?? '')
    .trim()
    .toLowerCase();

const MIN_PASSWORD = 8;
const MAX_PASSWORD = 200;
/** The most rounds Cloudflare allows; kept in each hash, so it can change without breaking old accounts */
const ROUNDS = 100_000;

async function pbkdf2(password: string, salt: string, rounds: number) {
  const encode = (t: string) => new TextEncoder().encode(t);
  const key = await crypto.subtle.importKey('raw', encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: encode(salt), iterations: rounds }, key, 256)));
}

/** `pbkdf2$<rounds>$<salt>$<hash>`; accounts older than passwords hold a plain SHA-256 of their 4-digit PIN instead */
export async function hashPassword(password: string) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return `pbkdf2$${ROUNDS}$${salt}$${await pbkdf2(password, salt, ROUNDS)}`;
}

export const isPin = (stored: string) => /^[0-9a-f]{64}$/.test(stored);

async function matches(user: UserRow, password: string) {
  if (isPin(user.pin)) return user.pin === (await sha256(`korean-master:${user.username}:${password.trim()}`));
  const [kind, rounds, salt, hash] = user.pin.split('$');
  return kind === 'pbkdf2' && hash === (await pbkdf2(password, salt, Number(rounds)));
}

/** Why a new password is not accepted, or null */
export function passwordProblem(password: unknown): Response | null {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) return json({ error: `Mật khẩu phải có ít nhất ${MIN_PASSWORD} ký tự.` }, 400);
  if (password.length > MAX_PASSWORD) return json({ error: 'Mật khẩu quá dài.' }, 400);
  return null;
}

type Account = { username: string } | { error: Response };

export async function createAccount(db: D1Database, rawId: unknown, password: unknown): Promise<Account> {
  const username = cleanId(rawId);
  if (!ID.test(username)) return { error: json({ error: 'ID dài 2–30 ký tự, chỉ gồm chữ, số và các dấu _ . -' }, 400) };
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  const made = await db
    .prepare('INSERT OR IGNORE INTO users (username, pin) VALUES (?, ?)')
    .bind(username, await hashPassword(String(password)))
    .run();
  return made.meta.changes ? { username } : { error: json({ error: 'ID này đã có người dùng.' }, 409) };
}

/** Every 5th wrong password in a row locks the account: 15 minutes, then twice as long each time, at most a day */
const LOCK_EVERY = 5;
const lockFor = (fails: number) => (fails % LOCK_EVERY ? 0 : Math.min(86_400_000, 15 * 60_000 * 2 ** (fails / LOCK_EVERY - 1)));
const locked = (until: number) => json({ error: `Nhập sai mật khẩu nhiều lần. Thử lại sau ${Math.ceil((until - Date.now()) / 60_000)} phút.` }, 429);

export async function checkPassword(db: D1Database, rawId: unknown, rawPassword: unknown): Promise<Account> {
  const username = cleanId(rawId);
  const password = typeof rawPassword === 'string' ? rawPassword : '';
  const wrong = { error: json({ error: 'Sai ID hoặc mật khẩu.' }, 401) };
  if (!ID.test(username) || !password || password.length > MAX_PASSWORD) return wrong;

  const [user, failed] = await Promise.all([
    getUser(db, username),
    db.prepare('SELECT locked_until FROM login_failures WHERE username = ?').bind(username).first<{ locked_until: number }>(),
  ]);
  if (!user) return wrong;
  if (failed && failed.locked_until > Date.now()) return { error: locked(failed.locked_until) };

  if (!(await matches(user, password))) {
    // Counted inside the database, so guesses sent at the same moment all count
    const fails = await db
      .prepare('INSERT INTO login_failures (username, fails) VALUES (?, 1) ON CONFLICT(username) DO UPDATE SET fails = fails + 1 RETURNING fails')
      .bind(username)
      .first<number>('fails');
    const wait = lockFor(fails ?? 1);
    if (!wait) return wrong;
    const until = Date.now() + wait;
    await db.prepare('UPDATE login_failures SET locked_until = ? WHERE username = ?').bind(until, username).run();
    return { error: locked(until) };
  }
  if (failed) await db.prepare('DELETE FROM login_failures WHERE username = ?').bind(username).run();
  return { username };
}

// ---------------- Sessions ----------------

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

export const endOtherSessions = async (db: D1Database, username: string, token: string) =>
  db
    .prepare('DELETE FROM sessions WHERE username = ? AND token_hash <> ?')
    .bind(username, await sha256(token))
    .run();

/** Every table that holds something of a learner */
const LEARNER_TABLES = ['progress', 'reviews', 'collections', 'login_failures', 'google_accounts', 'sessions', 'users'];

export const deleteAccount = (db: D1Database, username: string) =>
  db.batch(LEARNER_TABLES.map((t) => db.prepare(`DELETE FROM ${t} WHERE username = ?`).bind(username)));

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
