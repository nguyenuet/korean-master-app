/**
 * Cloudflare Pages Function: /api/auth – Google sign-in
 *  - GET    → { clientId } for the sign-in button (null when Google sign-in is not set up)
 *  - POST   { credential, username?, pin? } → { token, username, email }
 *        Signs in with a Google token. The first sign-in creates an account, unless the device is signed in
 *        with a username and PIN: then that account gets linked, so either way leads into it from then on.
 *  - DELETE { token } → ends the session (signing out on one device)
 */

import { verifyGoogleToken } from '../../src/shared/googleToken';
import { checkPin, crossSite, endSession, googleKey, json, newSession, type Env } from '../_lib/auth';

export const onRequestGet: PagesFunction<Env> = async ({ env }) => json({ clientId: env.GOOGLE_CLIENT_ID || null });

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (crossSite(request)) return json({ error: 'Forbidden' }, 403);
  if (!env.DB || !env.GOOGLE_CLIENT_ID) return json({ error: 'Chưa bật đăng nhập Google.' }, 503);

  let body: { credential?: unknown; username?: unknown; pin?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }

  try {
    const google = await verifyGoogleToken(String(body.credential ?? ''), env.GOOGLE_CLIENT_ID, (kid) => googleKey(kid, env.GOOGLE_CERTS_URL));
    if (!google) return json({ error: 'Không xác minh được tài khoản Google. Thử lại.' }, 401);

    const db = env.DB;
    const linkedTo = () => db.prepare('SELECT username FROM google_accounts WHERE sub = ?').bind(google.sub).first<string>('username');
    let username = await linkedTo();

    if (!username && body.username !== undefined) {
      // Link the account this device is signed in to with a PIN
      const pin = await checkPin(db, body.username, body.pin);
      if (pin.error) return pin.error;
      if (!pin.existing) return json({ error: 'Không tìm thấy tài khoản để liên kết.' }, 404);
      const other = await db.prepare('SELECT 1 FROM google_accounts WHERE username = ?').bind(pin.username).first();
      if (other) return json({ error: 'Tài khoản này đã liên kết với một tài khoản Google khác.' }, 409);
      await db
        .prepare('INSERT OR IGNORE INTO google_accounts (sub, username, email) VALUES (?, ?, ?)')
        .bind(google.sub, pin.username, google.email)
        .run();
      username = await linkedTo();
      // Ignored insert: another device linked this account to a different Google account at the same moment
      if (!username) return json({ error: 'Tài khoản này đã liên kết với một tài khoản Google khác.' }, 409);
    } else if (!username) {
      // First sign-in: a new account of its own (OR IGNORE: two tabs may sign in at the same moment)
      const name = `g:${google.sub}`;
      await db.batch([
        db.prepare("INSERT OR IGNORE INTO users (username, pin) VALUES (?, '!')").bind(name),
        db.prepare('INSERT OR IGNORE INTO google_accounts (sub, username, email) VALUES (?, ?, ?)').bind(google.sub, name, google.email),
      ]);
      username = await linkedTo();
    } else {
      await db.prepare('UPDATE google_accounts SET email = ? WHERE sub = ? AND email <> ?').bind(google.email, google.sub, google.email).run();
    }
    if (!username) throw new Error('google account row missing after insert');

    return json({ token: await newSession(db, username), username, email: google.email });
  } catch (e) {
    console.error('google sign-in', e);
    return json({ error: 'Lỗi máy chủ, thử lại sau.' }, 500);
  }
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  if (crossSite(request)) return json({ error: 'Forbidden' }, 403);
  try {
    const body = (await request.json()) as { token?: unknown };
    await endSession(env.DB, body.token);
  } catch (e) {
    console.error('sign out', e);
  }
  return json({ ok: true });
};
