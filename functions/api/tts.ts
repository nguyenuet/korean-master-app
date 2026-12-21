/**
 * Cloudflare Pages Function: GET /api/tts?text=...&voice=female|male&rate=1.0|0.75
 *
 * Returns real-time Korean speech (audio/mpeg). No static mp3 files are stored.
 *  1) Azure Speech (official Microsoft neural voices) when AZURE_SPEECH_KEY and
 *     AZURE_SPEECH_REGION are set: ko-KR-SunHiNeural = female, ko-KR-InJoonNeural = male.
 *  2) Google Translate TTS (no key, one female voice) otherwise, or if Azure fails.
 * GET /api/tts?info=1 tells the client which engine is configured.
 * The browser additionally falls back to window.speechSynthesis if this endpoint fails.
 */

interface Env {
  AZURE_SPEECH_KEY?: string;
  AZURE_SPEECH_REGION?: string;
}

const VOICES: Record<string, string> = {
  female: 'ko-KR-SunHiNeural',
  male: 'ko-KR-InJoonNeural',
};
const MAX_LEN = 200; // Google Translate TTS limit
const UPSTREAM_TIMEOUT_MS = 4000; // two attempts must fit in the client's 9 s timeout

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

function escapeXml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

async function readAudio(r: Response, name: string): Promise<ArrayBuffer> {
  if (!r.ok) throw new Error(`${name} ${r.status}`);
  const buf = await r.arrayBuffer();
  if (buf.byteLength < 100) throw new Error(`${name} returned no audio`);
  return buf;
}

async function azureTts(text: string, voice: string, rate: number, key: string, region: string) {
  const r = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    headers: {
      'Ocp-Apim-Subscription-Key': key,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      'User-Agent': 'korean-master-app',
    },
    body:
      `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='ko-KR'>` +
      `<voice name='${voice}'><prosody rate='${Math.round((rate - 1) * 100)}%'>${escapeXml(text)}</prosody></voice></speak>`,
  });
  return readAudio(r, 'Azure TTS');
}

/** ttsspeed is not linear: 0.4 still plays at normal speed, 0.1 gives about 0.72x */
async function googleTts(text: string, rate: number) {
  const url =
    `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ko&ttsspeed=${rate < 1 ? '0.1' : '1'}` + `&q=${encodeURIComponent(text)}`;
  const r = await fetch(url, {
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://translate.google.com/' },
  });
  return readAudio(r, 'Google TTS');
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env, waitUntil }) => {
  // Other sites may not use this as a free speech service (browsers tell where a request comes from)
  if (request.headers.get('Sec-Fetch-Site') === 'cross-site') return json({ error: 'Forbidden' }, 403);
  const reqUrl = new URL(request.url);
  const { AZURE_SPEECH_KEY: key, AZURE_SPEECH_REGION: region } = env;
  const preferred = key && region ? 'azure' : 'google';
  if (reqUrl.searchParams.has('info')) return json({ engine: preferred });

  const text = (reqUrl.searchParams.get('text') || '').trim();
  const voice = reqUrl.searchParams.get('voice') === 'male' ? 'male' : 'female';
  const rate = reqUrl.searchParams.get('rate') === '0.75' ? 0.75 : 1;

  if (!text) return json({ error: 'Missing "text" parameter' }, 400);
  if (text.length > MAX_LEN) return json({ error: `Text too long (max ${MAX_LEN})` }, 413);

  const cache = (caches as unknown as { default: Cache }).default;
  const cacheKey = new Request(`${reqUrl.origin}/api/tts?v=3&engine=${preferred}&voice=${voice}&rate=${rate}&text=${encodeURIComponent(text)}`);
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  let audio: ArrayBuffer | null = null;
  let engine = preferred;
  if (key && region) {
    try {
      audio = await azureTts(text, VOICES[voice], rate, key, region);
    } catch (e) {
      console.warn('Azure TTS failed, falling back to Google:', (e as Error).message);
      engine = 'google';
    }
  }
  if (!audio) {
    try {
      audio = await googleTts(text, rate);
    } catch (e) {
      return json({ error: 'TTS unavailable', detail: (e as Error).message }, 502);
    }
  }

  // A fallback answer must not stick: only the preferred engine's audio is cached for long.
  const isPreferred = engine === preferred;
  const response = new Response(audio, {
    headers: {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': isPreferred ? 'public, max-age=604800' : 'no-store',
      'X-TTS-Engine': engine,
    },
  });
  if (isPreferred) waitUntil(cache.put(cacheKey, response.clone()));
  return response;
};
