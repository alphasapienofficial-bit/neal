// Backup and restore with Google (Pro). Google Sign-In gives an ID token; the Revybe Worker on Cloudflare
// (revybeApi repo) checks it, checks Pro with RevenueCat and keeps one row per Google account.
// What is backed up: up to 30 habits with the last 60 days of ticks (not to-dos), up to 5 workout plans and
// which one is active, up to 20 of your own exercises, and personal bests for up to 50 exercises.
// Your email (masked and hashed) and name are taken by the server from Google's sign-in, not sent by the app.
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import Purchases from 'react-native-purchases';
import { GymData, HabitsData } from '../constants/types';
import { addDays, today } from '../helpers/dates';
import { isTask } from '../helpers/habits';

const API = 'https://revybe-sync.alphasapienofficial.workers.dev/backup';
const WEB_CLIENT_ID = '1093590737001-i50intnh4h1bfomolcmbhk9tm2fm502d.apps.googleusercontent.com';
const APP_VERSION = '4.0.0';
export const SYNC_GAP = 12 * 3600_000; // at most one automatic backup every 12 hours
export const LIMITS = { habits: 30, plans: 5, exercises: 20, bests: 50 };

export type Backup = {
  habits: HabitsData['habits'];
  plans: { list: GymData['plans']; active: string | null };
  exercises: NonNullable<GymData['mine']>;
  bests: GymData['ex'];
};

let ready = false;
const setup = () => {
  if (ready) return;
  GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });
  ready = true;
};

// Shows Google's account picker. Ties RevenueCat to the same Google account, so Pro follows it to a new phone.
export async function signIn(): Promise<{ email: string; name: string } | null> {
  setup();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const r = await GoogleSignin.signIn();
  if (r.type !== 'success') return null;
  try { await Purchases.logIn(r.data.user.id); } catch (e) {}
  const u = r.data.user;
  return { email: u.email, name: u.givenName || (u.name || '').split(' ')[0] || '' };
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
  return { status: res.status, body: j as Partial<Backup> & { updatedAt?: number; saved?: boolean; error?: string } };
}

// What goes into a backup, trimmed to the limits above.
export function makeBackup(habits: HabitsData, gym: GymData): Backup {
  const from = addDays(today(), -60);
  const recent = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o || {}).filter(([d]) => d >= from));
  const bests = Object.entries(gym.ex || {})
    .filter(([, r]) => r.best)
    .sort((a, b) => (b[1].last?.d || '').localeCompare(a[1].last?.d || ''))
    .slice(0, LIMITS.bests)
    .map(([n, r]) => [n, { best: r.best, last: r.last }]);
  return {
    habits: habits.habits.filter((h) => !isTask(h)).slice(0, LIMITS.habits).map((h) => ({ ...h, log: recent(h.log) })),
    plans: { list: gym.plans.slice(0, LIMITS.plans), active: gym.active },
    exercises: (gym.mine || []).slice(0, LIMITS.exercises),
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
  const r = await call('PUT', { updatedAt: Date.now(), schemaV: 2, appVersion: APP_VERSION, ...b });
  if (r.status === 403) throw new Error('not_pro');
  if (r.status !== 200) throw new Error(r.body.error || 'failed');
  return r.body;
}

export async function download(): Promise<{ data: Backup; at: number } | null> {
  const r = await call('GET');
  if (r.status === 404) return null;
  if (r.status !== 200) throw new Error(r.body.error || 'failed');
  const b = r.body;
  return { data: { habits: b.habits || [], plans: b.plans || { list: [], active: null }, exercises: b.exercises || [], bests: b.bests || {} }, at: b.updatedAt || 0 };
}

export async function remove() {
  const r = await call('DELETE');
  if (r.status !== 200) throw new Error(r.body.error || 'failed');
}

// Puts a backup back: habits replace the phone's (to-dos on the phone stay), plans, your own exercises and
// bests are merged in by id and name.
export function applyBackup(b: Backup, setHabits: (fn: (d: HabitsData) => void) => void, setGym: (fn: (d: GymData) => void) => void) {
  setHabits((d) => {
    d.habits = [...b.habits, ...d.habits.filter((h) => isTask(h))];
  });
  setGym((g) => {
    const ids = new Set(b.plans.list.map((p) => p.id));
    g.plans = [...b.plans.list, ...g.plans.filter((p) => !ids.has(p.id))];
    if (b.plans.active) g.active = b.plans.active;
    const names = new Set(b.exercises.map((x) => x.name.toLowerCase()));
    g.mine = [...b.exercises, ...(g.mine || []).filter((x) => !names.has(x.name.toLowerCase()))].slice(0, LIMITS.exercises);
    for (const [n, r] of Object.entries(b.bests || {})) {
      const cur = g.ex[n] || {};
      const best = !cur.best || (r.best && r.best.w * Math.max(1, r.best.r) > cur.best.w * Math.max(1, cur.best.r)) ? r.best : cur.best;
      g.ex[n] = { ...cur, best, last: cur.last || r.last };
    }
  });
}
