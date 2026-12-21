import { useSyncExternalStore } from 'react';
import { addDays, dayOf } from '../lib/dates';
import { cleanCollections, mergeCollections, type Collection } from '../shared/collections';
import { cleanReviews, mergeReviews, type Reviews } from '../shared/reviews';
import type { ProgressState, UnitProgress } from '../types';

/**
 * Dual storage:
 *  - localStorage: every change is written instantly (0 ms perceived latency)
 *  - Cloudflare D1 via /api/progress: debounced background sync when the learner
 *    has signed in, either with Google (a session token) or with a username + 4-digit PIN.
 */

const LS_KEY = 'km_progress_v1';
const LS_PIN = 'km_pin_v1';
/** Google sign-in: the session token from /api/auth and the email to show */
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
  email: string;
}

interface Store {
  progress: ProgressState;
  sync: { status: SyncStatus; message: string };
  /** Set when signed in with Google */
  session: Session | null;
}

function loadSession(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(LS_SESSION) || 'null');
    return s && typeof s.token === 'string' ? { token: s.token, email: typeof s.email === 'string' ? s.email : '' } : null;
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

function setProgress(updater: (p: ProgressState) => ProgressState, autoSync = true) {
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

  /** Keep the best result of a lesson or an exam (score in percent) */
  completeUnit(unitId: string, score: number, passed: boolean) {
    setProgress((p) => {
      const prev: UnitProgress = p.units[unitId] || { unit_id: unitId, completed: false, best_score: 0 };
      return markActive({
        ...p,
        units: {
          ...p.units,
          [unitId]: {
            unit_id: unitId,
            completed: prev.completed || passed,
            best_score: Math.max(prev.best_score, score),
          },
        },
      });
    });
  },

  updateCollections(fn: (list: Collection[]) => Collection[]) {
    setProgress((p) => ({ ...p, collections: fn(p.collections) }));
  },

  updateReviews(fn: (all: Reviews) => Reviews) {
    setProgress((p) => ({ ...p, reviews: fn(p.reviews) }));
  },

  /** Sign in with a username + PIN (a new username creates the account) and merge progress */
  async login(username: string, pin: string): Promise<{ ok: boolean; message: string; created?: boolean }> {
    const r = await callApi({ username, pin });
    if (r.ok) {
      localStorage.setItem(LS_PIN, pin);
      setSession(null);
      return {
        ok: true,
        created: r.created,
        message: r.created ? 'Đã tạo tài khoản mới và lưu tiến độ lên đám mây!' : 'Đã khôi phục & đồng bộ tiến độ thành công!',
      };
    }
    return { ok: false, message: r.message };
  },

  /**
   * Sign in with the token Google gave the sign-in button. A device signed in with a PIN links
   * that account to Google, so a forgotten PIN no longer locks the learner out.
   */
  async loginGoogle(credential: string): Promise<{ ok: boolean; message: string }> {
    const pin = localStorage.getItem(LS_PIN);
    const linking = store.progress.username && pin ? { username: store.progress.username, pin } : {};
    let body: { token?: string; email?: string; error?: string };
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential, ...linking }),
      });
      body = await res.json().catch(() => ({}));
      if (!res.ok || !body.token) return { ok: false, message: body.error || `Lỗi máy chủ (${res.status})` };
    } catch {
      return { ok: false, message: 'Không kết nối được máy chủ.' };
    }
    localStorage.removeItem(LS_PIN);
    setSession({ token: body.token, email: body.email || '' });
    const r = await callApi({ token: body.token });
    return r.ok ? { ok: true, message: 'Đã đăng nhập và đồng bộ.' } : r;
  },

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

  syncNow: () => syncNow(),
};

function signOutHere() {
  localStorage.removeItem(LS_PIN);
  setSession(null);
  setProgress((p) => ({ ...p, username: null, lastSyncedAt: null }), false);
  setSync('idle');
}

/** The name to show for the signed-in account */
export const accountName = (s: Store) => (s.progress.username ? s.session?.email || s.progress.username : null);

async function syncNow() {
  const token = store.session?.token;
  const pin = localStorage.getItem(LS_PIN);
  if (token) await callApi({ token });
  else if (store.progress.username && pin) await callApi({ username: store.progress.username, pin });
}

type Credentials = { token: string } | { username: string; pin: string };

async function callApi(credentials: Credentials): Promise<{ ok: boolean; message: string; created?: boolean }> {
  if (!navigator.onLine) {
    setSync('offline', 'Đang ngoại tuyến – dữ liệu vẫn được lưu trên máy.');
    return { ok: false, message: 'Bạn đang ngoại tuyến.' };
  }
  setSync('syncing', 'Đang đồng bộ…');
  const p = store.progress;
  try {
    const res = await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...credentials,
        data: {
          streak: p.streak,
          last_active_date: p.last_active_date,
          activity: p.activity,
          units: Object.values(p.units),
          collections: p.collections,
          reviews: p.reviews,
        },
      }),
    });
    const body = await res.json().catch(() => ({}));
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
    return { ok: true, message: 'OK', created: body.created };
  } catch {
    setSync('error', 'Không kết nối được máy chủ – dữ liệu vẫn an toàn trên máy.');
    return { ok: false, message: 'Không kết nối được máy chủ.' };
  }
}

// Sync once at startup & whenever we come back online
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => void syncNow());
  setTimeout(() => void syncNow(), 800);
}

export function useProgress() {
  return useSyncExternalStore(progressStore.subscribe, progressStore.get);
}
