/**
 * Cloudflare Pages Function: /api/auth – accounts. Every way in ends with a session token for the device.
 *  - GET    → { clientId } for the Google button (null when Google sign-in is not set up)
 *  - POST   { id, password }               → signs in
 *           { id, password, create: true } → makes a new account
 *           { credential, token? }         → signs in with Google; the first time it makes an account, or links
 *                                            the account `token` is signed in to
 *  - PUT    { token, password } → sets a new password and signs the other devices out
 *  - DELETE { token }                  → signs this device out
 *           { token, what: 'others' }  → signs the other devices out
 *           { token, what: 'google' }  → unlinks Google (not from an account that has no ID)
 *           { token, what: 'account' } → deletes the account and everything in it
 * POST and PUT answer { token, username, email, weak }: email of the linked Google account ('' when none),
 * weak = the account still has its old 4-digit PIN and should set a password.
 */

import { verifyGoogleToken } from '../../src/shared/googleToken';
import {
  checkPassword,
  createAccount,
  crossSite,
  deleteAccount,
  endOtherSessions,
  endSession,
  getUser,
  googleKey,
  hashPassword,
  isPin,
  json,
  newSession,
  passwordProblem,
  sessionUser,
  type Env,
} from '../_lib/auth';

interface Body {
  id?: unknown;
  password?: unknown;
  create?: unknown;
  credential?: unknown;
  token?: unknown;
  what?: unknown;
}

const SIGNED_OUT = { error: 'Phiên đăng nhập đã hết. Đăng nhập lại.', signedOut: true };

async function signedIn(db: D1Database, username: string) {
  const [token, email, user] = await Promise.all([
    newSession(db, username),
    db.prepare('SELECT email FROM google_accounts WHERE username = ?').bind(username).first<string>('email'),
    getUser(db, username),
  ]);
  return json({ token, username, email: email ?? '', weak: !!user && isPin(user.pin) });
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) => json({ clientId: env.GOOGLE_CLIENT_ID || null });

/** Shared by the handlers below: refuses other sites, reads the body, hides server errors */
const handler =
  (run: (body: Body, env: Env) => Promise<Response>): PagesFunction<Env> =>
  async ({ request, env }) => {
    if (crossSite(request)) return json({ error: 'Forbidden' }, 403);
    if (!env.DB) return json({ error: 'Cơ sở dữ liệu chưa được cấu hình (thiếu binding DB).' }, 503);
    let body: Body | null;
    try {
      body = await request.json();
    } catch {
      body = null;
    }
    if (!body || typeof body !== 'object') return json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
    try {
      return await run(body, env);
    } catch (e) {
      console.error(`auth ${request.method}`, e);
      return json({ error: 'Lỗi máy chủ, thử lại sau.' }, 500);
    }
  };

export const onRequestPost = handler(async (body, env) => {
  if (body.credential !== undefined) return withGoogle(body, env);
  const result = body.create === true ? await createAccount(env.DB, body.id, body.password) : await checkPassword(env.DB, body.id, body.password);
  return 'error' in result ? result.error : signedIn(env.DB, result.username);
});

async function withGoogle(body: Body, env: Env): Promise<Response> {
  if (!env.GOOGLE_CLIENT_ID) return json({ error: 'Chưa bật đăng nhập Google.' }, 503);
  const google = await verifyGoogleToken(String(body.credential), env.GOOGLE_CLIENT_ID, (kid) => googleKey(kid, env.GOOGLE_CERTS_URL));
  if (!google) return json({ error: 'Không xác minh được tài khoản Google. Thử lại.' }, 401);

  const db = env.DB;
  const linkedTo = () => db.prepare('SELECT username FROM google_accounts WHERE sub = ?').bind(google.sub).first<string>('username');
  const link = (username: string) =>
    db.prepare('INSERT OR IGNORE INTO google_accounts (sub, username, email) VALUES (?, ?, ?)').bind(google.sub, username, google.email);
  let username = await linkedTo();

  if (username) {
    await db.prepare('UPDATE google_accounts SET email = ? WHERE sub = ? AND email <> ?').bind(google.email, google.sub, google.email).run();
  } else if (body.token !== undefined) {
    // Link the account this device is signed in to
    const current = await sessionUser(db, body.token);
    if (!current) return json(SIGNED_OUT, 401);
    await link(current).run();
    username = await linkedTo();
    // The insert was ignored: an account takes only one Google account
    if (!username) return json({ error: 'Tài khoản này đã liên kết với một tài khoản Google khác.' }, 409);
  } else {
    // First sign-in: a new account of its own (OR IGNORE: two tabs may sign in at the same moment)
    const name = `g:${google.sub}`;
    await db.batch([db.prepare("INSERT OR IGNORE INTO users (username, pin) VALUES (?, '!')").bind(name), link(name)]);
    username = await linkedTo();
  }
  if (!username) throw new Error('google account row missing after insert');
  await endSession(db, body.token); // replaced by the new one
  return signedIn(db, username);
}

/** A signed-in device may set a new password without the old one, so forgetting it is no dead end */
export const onRequestPut = handler(async (body, env) => {
  const username = await sessionUser(env.DB, body.token);
  if (!username) return json(SIGNED_OUT, 401);
  const problem = passwordProblem(body.password);
  if (problem) return problem;
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET pin = ?, updated_at = datetime('now') WHERE username = ?").bind(
      await hashPassword(String(body.password)),
      username,
    ),
    env.DB.prepare('DELETE FROM sessions WHERE username = ?').bind(username),
    env.DB.prepare('DELETE FROM login_failures WHERE username = ?').bind(username),
  ]);
  return signedIn(env.DB, username);
});

export const onRequestDelete = handler(async (body, env) => {
  if (body.what === undefined) {
    await endSession(env.DB, body.token);
    return json({ ok: true });
  }
  const username = await sessionUser(env.DB, body.token);
  if (!username) return json(SIGNED_OUT, 401);
  if (body.what === 'others') await endOtherSessions(env.DB, username, String(body.token));
  else if (body.what === 'account') await deleteAccount(env.DB, username);
  else if (body.what === 'google' && !username.startsWith('g:'))
    await env.DB.prepare('DELETE FROM google_accounts WHERE username = ?').bind(username).run();
  else return json({ error: 'Yêu cầu không hợp lệ.' }, 400);
  return json({ ok: true });
});
