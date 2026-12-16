// Backup and restore with Google (Pro). Google Sign-In gives an ID token; the Revybe Worker on Cloudflare
// checks it, checks Pro with RevenueCat and keeps one small backup per Google account.
// What is backed up: up to 30 habits with the last 60 days of ticks, up to 5 workout plans (with any of
// your own exercises in them), which plan is active, and personal bests for up to 50 exercises.
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import Purchases from 'react-native-purchases';
import { GymData, HabitsData } from '../constants/types';
import { addDays, today } from '../helpers/dates';

const API = 'https://revybe-sync.alphasapienofficial.workers.dev/backup';
const WEB_CLIENT_ID = '1093590737001-i50intnh4h1bfomolcmbhk9tm2fm502d.apps.googleusercontent.com';
export const SYNC_GAP = 6 * 3600_000; // at most one automatic backup every 6 hours

export type Backup = {
  v: 1;
  habits: HabitsData['habits'];
  days: HabitsData['days'];
  plans: GymData['plans'];
  active: string | null;
  bests: GymData['ex'];
};

let ready = false;
const setup = () => {
  if (ready) return;
  GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });
  ready = true;
};

// Shows Google's account picker. Ties RevenueCat to the same Google account, so Pro follows it to a new phone.
export async function signIn(): Promise<{ email: string } | null> {
  setup();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const r = await GoogleSignin.signIn();
  if (r.type !== 'success') return null;
  try { await Purchases.logIn(r.data.user.id); } catch (e) {}
  return { email: r.data.user.email };
}

export async function signOut() {
  setup();
  try { await GoogleSignin.signOut(); } catch (e) {}
  try { await Purchases.logOut(); } catch (e) {}
}

// A fresh ID token (they last an hour), refreshed quietly from the signed-in account.
async function token(): Promise<string> {
  setup();
  try { await GoogleSignin.signInSilently(); } catch (e) {}
  const t = await GoogleSignin.getTokens();
  if (!t.idToken) throw new Error('signed_out');
  return t.idToken;
}

async function call(method: 'GET' | 'PUT' | 'DELETE', body?: unknown) {
  const res = await fetch(API, {
    method,
    headers: { Authorization: `Bearer ${await token()}`, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await res.json().catch(() => ({}));
  return { status: res.status, body: j as { data?: Backup | null; updatedAt?: number; saved?: boolean; error?: string } };
}

// What goes into a backup, trimmed to the limits above.
export function makeBackup(habits: HabitsData, gym: GymData): Backup {
  const from = addDays(today(), -60);
  const recent = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o || {}).filter(([d]) => d >= from));
  const bests = Object.entries(gym.ex || {})
    .filter(([, r]) => r.best)
    .sort((a, b) => (b[1].last?.d || '').localeCompare(a[1].last?.d || ''))
    .slice(0, 50)
    .map(([n, r]) => [n, { best: r.best, last: r.last }]);
  return {
    v: 1,
    habits: habits.habits.slice(0, 30).map((h) => ({ ...h, log: recent(h.log) })),
    days: recent(habits.days),
    plans: gym.plans.slice(0, 5),
    active: gym.active,
    bests: Object.fromEntries(bests),
  };
}

// A short fingerprint of a backup, to tell whether anything changed since the last one.
export function fingerprint(b: Backup) {
  const s = JSON.stringify(b);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return String(h >>> 0);
}

export async function upload(b: Backup) {
  const r = await call('PUT', { updatedAt: Date.now(), data: b });
  if (r.status === 403) throw new Error('not_pro');
  if (r.status !== 200) throw new Error(r.body.error || 'failed');
  return r.body;
}

export async function download(): Promise<{ data: Backup; at: number } | null> {
  const r = await call('GET');
  if (r.status === 404) return null;
  if (r.status !== 200 || !r.body.data) throw new Error(r.body.error || 'failed');
  return { data: r.body.data, at: r.body.updatedAt || 0 };
}

export async function remove() {
  const r = await call('DELETE');
  if (r.status !== 200) throw new Error(r.body.error || 'failed');
}

// Puts a backup back: habits replace the phone's, plans and bests are merged in by id and name.
export function applyBackup(b: Backup, setHabits: (fn: (d: HabitsData) => void) => void, setGym: (fn: (d: GymData) => void) => void) {
  setHabits((d) => {
    d.habits = b.habits;
    d.days = { ...d.days, ...b.days };
  });
  setGym((g) => {
    const ids = new Set(b.plans.map((p) => p.id));
    g.plans = [...b.plans, ...g.plans.filter((p) => !ids.has(p.id))];
    if (b.active) g.active = b.active;
    for (const [n, r] of Object.entries(b.bests || {})) {
      const cur = g.ex[n] || {};
      const best = !cur.best || (r.best && r.best.w * Math.max(1, r.best.r) > cur.best.w * Math.max(1, cur.best.r)) ? r.best : cur.best;
      g.ex[n] = { ...cur, best, last: cur.last || r.last };
    }
  });
}
