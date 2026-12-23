import { recordingName, type VoiceId } from '../shared/voices';
import type { Voice } from '../types';

/**
 * AudioService – Korean pronunciation.
 *
 * Engine order:
 *  1. The app's own recordings (ten voices, see shared/voices.ts and scripts/voices/).
 *  2. Microsoft's natural voices, when the browser itself offers them (Edge).
 *  3. Cloudflare Pages Function `/api/tts` (Azure neural voices if configured, else Google)
 *     streamed as audio/mpeg into an HTML5 Audio() element.
 *  4. Any other Korean voice of the browser, when the network API fails.
 */

export type Speed = 1 | 0.75;

interface State {
  playingId: string | null;
  speed: Speed;
  loading: boolean;
}

/** A voice of the recordings, or none for a word or an example, which has just one recording */
type Reader = VoiceId | undefined;

const genderOf = (reader: Reader): Voice => (reader?.startsWith('M') ? 'male' : 'female');

const RECORDINGS = 'https://korean-master-voice.pages.dev/';

type Listener = (s: State) => void;

const LS_SPEED = 'km_audio_speed';

class AudioServiceImpl {
  private state: State = {
    playingId: null,
    speed: (Number(localStorage.getItem(LS_SPEED)) === 0.75 ? 0.75 : 1) as Speed,
    loading: false,
  };
  private listeners = new Set<Listener>();
  private audio: HTMLAudioElement | null = null;
  private token = 0;
  private apiDownUntil = 0;
  private naturalDownUntil = 0;
  private koVoices: SpeechSynthesisVoice[] = [];

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const load = () => {
        this.koVoices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('ko'));
      };
      load();
      window.speechSynthesis.addEventListener?.('voiceschanged', load);
    }
  }

  getState() {
    return this.state;
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private set(patch: Partial<State>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l(this.state));
  }

  setSpeed(speed: Speed) {
    localStorage.setItem(LS_SPEED, String(speed));
    this.set({ speed });
  }

  stop() {
    this.token++;
    if (this.audio) {
      this.audio.onended = null;
      this.audio.onerror = null;
      this.audio.pause();
      this.audio.src = '';
      this.audio = null;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    this.set({ playingId: null, loading: false });
  }

  /** Play a single text. Resolves when playback ends (or is stopped). */
  async play(text: string, opts: { id?: string; voice?: VoiceId; speed?: Speed } = {}): Promise<void> {
    this.stop();
    const myToken = this.token;
    const id = opts.id ?? text;
    this.set({ playingId: id, loading: true });
    try {
      await this.speak(text, opts.voice, opts.speed ?? this.state.speed, myToken);
    } finally {
      if (this.token === myToken) this.set({ playingId: null, loading: false });
    }
  }

  /** Play several lines sequentially (e.g. a whole dialogue). */
  async playSequence(items: { text: string; voice: VoiceId; id: string }[], gapMs = 450): Promise<void> {
    this.stop();
    const myToken = this.token;
    for (const it of items) {
      if (this.token !== myToken) return;
      this.set({ playingId: it.id, loading: true });
      await this.speak(it.text, it.voice, this.state.speed, myToken);
      if (this.token !== myToken) return;
      await new Promise((r) => setTimeout(r, gapMs));
    }
    if (this.token === myToken) this.set({ playingId: null, loading: false });
  }

  /** Edge offers Microsoft's natural voices (SunHi, InJoon) to web pages; they beat the server's single voice */
  private naturalVoice(voice: Voice) {
    // Edge spells the names in Hangul or in Latin letters, depending on its version
    const name = voice === 'male' ? /injoon|인준/i : /sunhi|선히/i;
    return this.koVoices.find((v) => /natural/i.test(v.name) && name.test(v.name));
  }

  private async speak(text: string, reader: Reader, speed: Speed, myToken: number) {
    try {
      return await this.playUrl(`${RECORDINGS}${recordingName(text, reader)}.mp3`, speed, myToken);
    } catch {
      if (this.token !== myToken) return;
    }
    const voice = genderOf(reader);
    const natural = this.naturalVoice(voice);
    if (natural && Date.now() > this.naturalDownUntil) {
      const ok = await this.playBrowser(text, natural, speed, myToken);
      if (ok || this.token !== myToken) return;
      this.naturalDownUntil = Date.now() + 60_000;
    }
    if (Date.now() > this.apiDownUntil) {
      try {
        await this.playUrl(`/api/tts?text=${encodeURIComponent(text)}&voice=${voice}&rate=${speed === 1 ? '1.0' : '0.75'}`, 1, myToken);
        return;
      } catch (e) {
        if (this.token !== myToken) return;
        console.warn('[AudioService] API TTS failed → Web Speech fallback', e);
        this.apiDownUntil = Date.now() + 60_000;
      }
    }
    await this.playBrowser(text, this.anyVoice(voice), speed, myToken);
  }

  private playUrl(url: string, rate: number, myToken: number): Promise<void> {
    return new Promise((resolve, reject) => {
      const a = new Audio();
      a.preload = 'auto';
      // slower, not lower: browsers keep the pitch
      a.defaultPlaybackRate = a.playbackRate = rate;
      this.audio = a;
      let started = false;
      const timeout = setTimeout(() => {
        if (!started) {
          a.pause();
          reject(new Error('TTS timeout'));
        }
      }, 9000);
      a.onplaying = () => {
        started = true;
        clearTimeout(timeout);
        if (this.token === myToken) this.set({ loading: false });
      };
      a.onended = () => {
        clearTimeout(timeout);
        resolve();
      };
      a.onerror = () => {
        clearTimeout(timeout);
        reject(new Error('Audio element error'));
      };
      a.src = url;
      a.play().catch((err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });
  }

  private anyVoice(voice: Voice): SpeechSynthesisVoice | undefined {
    const voices = this.koVoices;
    return (
      voices.find((v) => (voice === 'male' ? /injoon|인준|\bmale|남/i.test(v.name) : /sunhi|선히|female|yuna|heami|여/i.test(v.name))) ||
      voices.find((v) => /google/i.test(v.name)) ||
      voices[0]
    );
  }

  /** Resolves true once the text was read to the end, false when the voice failed or never started */
  private playBrowser(text: string, voice: SpeechSynthesisVoice | undefined, speed: Speed, myToken: number): Promise<boolean> {
    return new Promise((resolve) => {
      if (!('speechSynthesis' in window) || this.token !== myToken) return resolve(false);
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      u.rate = speed;
      if (voice) u.voice = voice;
      const timeout = setTimeout(() => {
        if (this.token === myToken) window.speechSynthesis.cancel();
        resolve(false);
      }, 5000);
      u.onstart = () => {
        clearTimeout(timeout);
        if (this.token === myToken) this.set({ loading: false });
      };
      const done = (ok: boolean) => () => {
        clearTimeout(timeout);
        resolve(ok);
      };
      u.onend = done(true);
      u.onerror = done(false);
      window.speechSynthesis.speak(u);
    });
  }
}

export const AudioService = new AudioServiceImpl();
