/**
 * Checks a Google sign-in token (an RS256-signed JWT from Google Identity Services) with Web Crypto only,
 * so the same code runs on the server and in tests. Google's public keys are passed in by `keyFor`.
 */

export interface GoogleUser {
  /** Google's stable id of the person; the email can change, this never does */
  sub: string;
  email: string;
}

export type KeyFor = (kid: string) => Promise<JsonWebKey | null>;

const ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];
/** Seconds of clock difference tolerated between Google and this server */
const SKEW = 300;

function bytes(part: string): Uint8Array {
  const b64 = part.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (part.length % 4)) % 4);
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

const decode = (part: string) => JSON.parse(new TextDecoder().decode(bytes(part)));

/** The person the token belongs to, or null when the token is forged, expired or meant for another app */
export async function verifyGoogleToken(token: string, clientId: string, keyFor: KeyFor, now = Date.now() / 1000): Promise<GoogleUser | null> {
  const parts = typeof token === 'string' ? token.split('.') : [];
  if (parts.length !== 3 || !clientId) return null;
  try {
    const header = decode(parts[0]);
    const claims = decode(parts[1]);
    if (header?.alg !== 'RS256' || typeof header.kid !== 'string') return null;

    const jwk = await keyFor(header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const signed = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, bytes(parts[2]), signed))) return null;

    if (!ISSUERS.includes(claims.iss) || claims.aud !== clientId) return null;
    if (typeof claims.exp !== 'number' || claims.exp + SKEW < now) return null;
    if (typeof claims.iat === 'number' && claims.iat - SKEW > now) return null;
    if (typeof claims.sub !== 'string' || !/^[\w-]{1,255}$/.test(claims.sub)) return null;
    return { sub: claims.sub, email: typeof claims.email === 'string' ? claims.email.slice(0, 254) : '' };
  } catch {
    return null;
  }
}
