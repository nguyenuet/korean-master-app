import { useSyncExternalStore } from 'react';
import { addDays, dayOf } from '../lib/dates';
import { cleanCollections, mergeCollections, type Collection } from '../shared/collections';
import { cleanReviews, mergeReviews, type Reviews } from '../shared/reviews';
import type { ProgressState, UnitProgress } from '../types';

/**
 * Dual storage:
 *  - localStorage: every change is written instantly (0 ms perceived latency)
 *  - Cloudflare D1 via /api/progress: debounced background sync when the learner
 *    has signed in, with an ID and password or with Google (see /api/auth).
 */

const LS_KEY = 'km_progress_v1';
/** Left by versions that signed in with a 4-digit PIN; traded for a session at the next sync */
const LS_PIN = 'km_pin_v1';
const LS_SESSION = 'km_session_v1';
const MAX_ACTIVITY = 4000; // ~10 years of daily history

const defaultState: ProgressState = {
  username: null,
  streak: 0,
  last_active_date: null,
  activity: [],
  units: {},
  collections: [],
  reviews: {},
  lastSyncedAt: null,
};

export type SyncStatus = 'idle' | 'syncing' | 'ok' | 'error' | 'offline';

interface Session {
  token: string;
  /** The linked Google account, '' when there is none */
  email: string;
  /** The account still has its old 4-digit PIN instead of a password */
  weak: boolean;
}

interface Store {
  progress: ProgressState;
  sync: { status: SyncStatus; message: string };
  /** Set when signed in */
  session: Session | null;
}

function loadSession(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(LS_SESSION) || 'null');
    return s && typeof s.token === 'string' ? { token: s.token, email: typeof s.email === 'string' ? s.email : '', weak: s.weak === true } : null;
  } catch {
    return null;
  }
}

function setSession(session: Session | null) {
  try {
    if (session) localStorage.setItem(LS_SESSION, JSON.stringify(session));
    else localStorage.removeItem(LS_SESSION);
  } catch {
    /* storage blocked: the session lasts until the page closes */
  }
  store = { ...store, session };
  emit();
}

function load(): ProgressState {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return { ...defaultState };
    const parsed = JSON.parse(raw);
    return {
      username: parsed.username ?? null,
      streak: parsed.streak ?? 0,
      last_active_date: parsed.last_active_date ?? null,
      activity: Array.isArray(parsed.activity) ? parsed.activity : [],
      units: parsed.units ?? {},
      collections: cleanCollections(parsed.collections),
      reviews: cleanReviews(parsed.reviews),
      lastSyncedAt: parsed.lastSyncedAt ?? null,
    };
  } catch {
    return { ...defaultState };
  }
}

let store: Store = { progress: normalize(load()), sync: { status: 'idle', message: '' }, session: loadSession() };
const listeners = new Set<() => void>();
let syncTimer: ReturnType<typeof setTimeout> | null = null;

/** Recompute derived values (streak broken?) */
function normalize(p: ProgressState): ProgressState {
  const today = dayOf();
  const next = { ...p };
  if (next.last_active_date && next.last_active_date < addDays(today, -1)) {
    next.streak = 0; // streak broken
  }
  return next;
}

function emit() {
  listeners.forEach((l) => l());
}

/** Set while the page reloads after erasing: work still under way must not write the old progress back */
let erased = false;

function setProgress(updater: (p: ProgressState) => ProgressState, autoSync = true) {
  if (erased) return;
  const next = normalize(updater(store.progress));
  store = { ...store, progress: next };
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: keep going in memory, the account copy still syncs
    setSync('error', 'Bộ nhớ trình duyệt đã đầy, tiến độ mới chưa lưu được trên máy.');
  }
  emit();
  if (autoSync && next.username) scheduleSync();
}

function setSync(status: SyncStatus, message = '') {
  store = { ...store, sync: { status, message } };
  emit();
}

function scheduleSync() {
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncTimer = null;
    void syncNow();
  }, 1500);
}

function markActive(p: ProgressState): ProgressState {
  const today = dayOf();
  if (p.last_active_date === today && p.activity.includes(today)) return p;
  const streak = p.last_active_date === today ? p.streak : p.last_active_date === addDays(today, -1) ? p.streak + 1 : 1;
  const activity = [...new Set([...p.activity, today])].sort().slice(-MAX_ACTIVITY);
  return { ...p, streak, last_active_date: today, activity };
}

// ---------------- Public API ----------------

export const progressStore = {
  get: () => store,

  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  /** Count today as a study day (keeps the streak alive) */
  markStudied() {
    setProgress((p) => markActive(p));
  },

  /** Keep the best result of a lesson or an exam (score in percent); only a pass counts as a study day */
  completeUnit(unitId: string, score: number, passed: boolean) {
    setProgress((p) => {
      const prev: UnitProgress = p.units[unitId] || { unit_id: unitId, completed: false, best_score: 0 };
      const next: ProgressState = {
        ...p,
        units: {
          ...p.units,
          [unitId]: {
            unit_id: unitId,
            completed: prev.completed || passed,
            best_score: Math.max(prev.best_score, score),
          },
        },
      };
      return passed ? markActive(next) : next;
    });
  },

  updateCollections(fn: (list: Collection[]) => Collection[]) {
    setProgress((p) => ({ ...p, collections: fn(p.collections) }));
  },

  updateReviews(fn: (all: Reviews) => Reviews) {
    setProgress((p) => ({ ...p, reviews: fn(p.reviews) }));
  },

  /** Sign in with an ID and password, or make a new account, and merge progress */
  signIn: (id: string, password: string, create: boolean) => startSession('POST', { id, password, create }),

  /** Sign in with the token Google gave the sign-in button; a signed-in device links its account to Google instead */
  signInWithGoogle: (credential: string) => startSession('POST', { credential, token: store.session?.token }),

  /** Set a new password; the other devices are signed out */
  setPassword: (password: string) => startSession('PUT', { token: store.session?.token, password }),

  /** Sign out on this device only: progress stays here, the account stays in the cloud */
  logout() {
    const token = store.session?.token;
    if (token) {
      void fetch('/api/auth', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
        keepalive: true,
      }).catch(() => {});
    }
    signOutHere();
  },

  /** Sign out and empty this device, but only once the account holds everything on it */
  async logoutAndErase(): Promise<Result> {
    if (!store.session) await syncNow(); // still on an old PIN: trade it for a session first
    // A sync already under way may have left before the latest change
    while (running) await running;
    const token = store.session?.token;
    const r = token ? await callApi(token) : { ok: false, message: store.sync.message };
    if (!r.ok) return { ok: false, message: `Chưa xóa vì chưa gửi được tiến độ lên tài khoản. ${r.message}`.trim() };
    progressStore.logout();
    eraseDevice();
    return r;
  },

  signOutOthers: () => endSessions('others'),

  async unlinkGoogle(): Promise<Result> {
    const r = await endSessions('google');
    if (r.ok && store.session) setSession({ ...store.session, email: '' });
    return r;
  },

  /** Deletes the account in the cloud and everything on this device */
  async deleteAccount(): Promise<Result> {
    const r = await endSessions('account');
    if (r.ok) eraseDevice();
    return r;
  },

  syncNow: () => syncNow(),
};

async function endSessions(what: 'others' | 'google' | 'account'): Promise<Result> {
  try {
    const res = await fetch('/api/auth', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: store.session?.token, what }),
    });
    if (res.ok) return { ok: true, message: '' };
    const body = await res.json().catch(() => ({}));
    if (body.signedOut) signOutHere();
    return { ok: false, message: body.error || `Lỗi máy chủ (${res.status})` };
  } catch {
    return { ok: false, message: 'Không kết nối được máy chủ.' };
  }
}

/** Forgets everything learned on this device (only the colours stay) and starts afresh */
export function eraseDevice() {
  erased = true;
  if (syncTimer) clearTimeout(syncTimer);
  for (const key of Object.keys(localStorage)) if (key.startsWith('km_') && key !== 'km_color_mode') localStorage.removeItem(key);
  window.location.replace(window.location.pathname);
}

/** The learner's own data as a file, without the session */
export function downloadProgress() {
  const { username: _, ...data } = store.progress;
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `korean-master-${dayOf()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function signOutHere() {
  localStorage.removeItem(LS_PIN);
  setSession(null);
  setProgress((p) => ({ ...p, username: null, lastSyncedAt: null }), false);
  setSync('idle');
}

/** Accounts made with Google have no ID of their own (`g:…`) and go by their email */
export const hasId = (s: Store) => !!s.progress.username && !s.progress.username.startsWith('g:');

/** The name to show for the signed-in account */
export const accountName = (s: Store) => (hasId(s) ? s.progress.username : s.progress.username && (s.session?.email || 'Google'));

/** refused: the server said no to the ID, password or token (rather than failing to answer) */
type Result = { ok: boolean; message: string; refused?: boolean };

/** Asks /api/auth for a session, keeps it on this device and syncs */
async function startSession(method: 'POST' | 'PUT', request: Record<string, unknown>): Promise<Result> {
  let body: { token?: string; username?: string; email?: string; weak?: boolean; error?: string; signedOut?: boolean };
  try {
    const res = await fetch('/api/auth', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request) });
    body = await res.json().catch(() => ({}));
    if (!res.ok || !body.token) {
      if (body.signedOut) signOutHere();
      return { ok: false, message: body.error || `Lỗi máy chủ (${res.status})`, refused: res.status === 401 };
    }
  } catch {
    return { ok: false, message: 'Không kết nối được máy chủ.' };
  }
  localStorage.removeItem(LS_PIN);
  setSession({ token: body.token, email: body.email || '', weak: !!body.weak });
  // Signed in from here on; the first sync runs on its own and can be repeated
  setProgress((p) => ({ ...p, username: body.username ?? null }), false);
  void callApi(body.token);
  return { ok: true, message: '' };
}

let trading = false;

async function syncNow() {
  const token = store.session?.token;
  if (token) return void (await callApi(token));
  const id = store.progress.username;
  const pin = localStorage.getItem(LS_PIN);
  if (!id || !pin || trading || !navigator.onLine) return;
  trading = true;
  const r = await startSession('POST', { id, password: pin });
  trading = false;
  if (r.ok) return;
  // The password was changed on another device: trying the old PIN at every start would lock the account
  if (r.refused) signOutHere();
  setSync('error', r.refused ? 'Mật khẩu đã đổi. Đăng nhập lại để đồng bộ.' : r.message);
}

let running: Promise<Result> | null = null;
let again = false;

/** One sync at a time; a change made meanwhile starts one more afterwards */
function callApi(token: string): Promise<Result> {
  if (running) {
    again = true;
    return running;
  }
  running = sendProgress(token).finally(() => {
    running = null;
    if (!again) return;
    again = false;
    void syncNow();
  });
  return running;
}

/** Browsers send at most 64 KB once the page is closing */
const KEEPALIVE_MAX = 60_000;

async function sendProgress(token: string): Promise<Result> {
  if (!navigator.onLine) {
    setSync('offline', 'Đang ngoại tuyến – dữ liệu vẫn được lưu trên máy.');
    return { ok: false, message: 'Bạn đang ngoại tuyến.' };
  }
  setSync('syncing', 'Đang đồng bộ…');
  const p = store.progress;
  // Signed out or into another account while this was under way: the answer is about somebody else
  const stale = () => store.session?.token !== token;
  const text = JSON.stringify({
    token,
    data: {
      streak: p.streak,
      last_active_date: p.last_active_date,
      activity: p.activity,
      units: Object.values(p.units),
      collections: p.collections,
      reviews: p.reviews,
    },
  });
  try {
    const res = await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: text,
      keepalive: new Blob([text]).size < KEEPALIVE_MAX,
    });
    const body = await res.json().catch(() => ({}));
    if (stale()) return { ok: false, message: '' };
    if (!res.ok) {
      const msg = body.error || `Lỗi máy chủ (${res.status})`;
      if (body.signedOut) signOutHere();
      setSync('error', msg);
      return { ok: false, message: msg };
    }
    // Merge instead of overwrite: the learner may have finished something while the request was in flight
    setProgress((cur) => {
      const units = { ...cur.units };
      for (const u of body.units as UnitProgress[]) {
        const mine = units[u.unit_id];
        units[u.unit_id] = {
          unit_id: u.unit_id,
          completed: u.completed || !!mine?.completed,
          best_score: Math.max(u.best_score, mine?.best_score ?? 0),
        };
      }
      const next = {
        ...cur,
        username: body.user.username,
        streak: body.user.streak,
        last_active_date: body.user.last_active_date,
        activity: body.user.activity as string[],
        units,
        collections: mergeCollections(cur.collections, cleanCollections(body.collections)),
        reviews: mergeReviews(cur.reviews, cleanReviews(body.reviews)),
        lastSyncedAt: body.syncedAt,
      };
      return cur.activity.includes(dayOf()) ? markActive(next) : next;
    }, false);
    setSync('ok', 'Đã đồng bộ');
    return { ok: true, message: 'OK' };
  } catch {
    if (stale()) return { ok: false, message: '' };
    setSync('error', 'Không kết nối được máy chủ – dữ liệu vẫn an toàn trên máy.');
    return { ok: false, message: 'Không kết nối được máy chủ.' };
  }
}

/** Coming back to a page left open this long fetches what other devices did meanwhile */
const STALE_MS = 20_000;

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => void syncNow());
  // Erased in another tab: start afresh here too, or this tab would write its copy back
  window.addEventListener('storage', (e) => {
    if (e.key !== LS_KEY || e.newValue !== null) return;
    erased = true;
    window.location.reload();
  });
  setTimeout(() => void syncNow(), 800);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      const last = store.progress.lastSyncedAt;
      if (!last || store.sync.status !== 'ok' || Date.now() - Date.parse(last) > STALE_MS) void syncNow();
    } else if (syncTimer) {
      // Leaving, perhaps for good: send the latest change now instead of in a moment
      clearTimeout(syncTimer);
      syncTimer = null;
      void syncNow();
    }
  });
}

export function useProgress() {
  return useSyncExternalStore(progressStore.subscribe, progressStore.get);
}
