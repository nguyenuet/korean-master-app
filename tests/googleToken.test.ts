import { beforeAll, describe, expect, it } from 'vitest';
import { verifyGoogleToken } from '../src/shared/googleToken';

const CLIENT = 'test-client.apps.googleusercontent.com';
const NOW = 1_800_000_000;
const alg = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };

let google: CryptoKeyPair;
let stranger: CryptoKeyPair;
let publicJwk: JsonWebKey;

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const part = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));

async function token(claims: Record<string, unknown>, key = google.privateKey, header: Record<string, unknown> = { alg: 'RS256', kid: 'k1' }) {
  const body = `${part(header)}.${part(claims)}`;
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(body));
  return `${body}.${b64url(new Uint8Array(sig))}`;
}

const good = { iss: 'https://accounts.google.com', aud: CLIENT, sub: '1234567890', email: 'a@b.c', iat: NOW - 10, exp: NOW + 3600 };
const keyFor = async (kid: string) => (kid === 'k1' ? publicJwk : null);
const check = (t: string, client = CLIENT) => verifyGoogleToken(t, client, keyFor, NOW);

beforeAll(async () => {
  google = (await crypto.subtle.generateKey(alg, true, ['sign', 'verify'])) as CryptoKeyPair;
  stranger = (await crypto.subtle.generateKey(alg, true, ['sign', 'verify'])) as CryptoKeyPair;
  publicJwk = await crypto.subtle.exportKey('jwk', google.publicKey);
});

describe('verifyGoogleToken', () => {
  it('accepts a token Google signed for this app', async () => {
    expect(await check(await token(good))).toEqual({ sub: '1234567890', email: 'a@b.c' });
    expect(await check(await token({ ...good, iss: 'accounts.google.com' }))).not.toBeNull();
  });

  it('refuses a token signed by anyone else', async () => {
    expect(await check(await token(good, stranger.privateKey))).toBeNull();
  });

  it('refuses a token whose claims were changed after signing', async () => {
    const [h, , s] = (await token(good)).split('.');
    expect(await check(`${h}.${part({ ...good, sub: '999' })}.${s}`)).toBeNull();
  });

  it('refuses a token for another app, from another issuer, expired or from the future', async () => {
    expect(await check(await token(good), 'other-app')).toBeNull();
    expect(await check(await token({ ...good, iss: 'https://evil.example' }))).toBeNull();
    expect(await check(await token({ ...good, exp: NOW - 600 }))).toBeNull();
    expect(await check(await token({ ...good, iat: NOW + 3600 }))).toBeNull();
  });

  it('refuses unknown keys, other algorithms and junk', async () => {
    expect(await check(await token(good, google.privateKey, { alg: 'RS256', kid: 'k2' }))).toBeNull();
    expect(await check(await token(good, google.privateKey, { alg: 'none', kid: 'k1' }))).toBeNull();
    expect(await check(await token({ ...good, sub: 'g:1' }))).toBeNull();
    expect(await check('')).toBeNull();
    expect(await check('a.b.c')).toBeNull();
    expect(await check(await token(good), '')).toBeNull();
  });
});
