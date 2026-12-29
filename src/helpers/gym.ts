// Workout data: the Rounds workout (settings and each day's finished rounds) and calories burnt you've added
// on Calories. Older fields (plans, sets) are kept as they were, so backups still read and restore.
import { CalmLog, GymData } from '../constants/types';
import { addDays, today } from './dates';
import { emptyRounds, Round, RoundsData } from '../rounds/data';

export const emptyGym = (): GymData => ({ plans: [], active: null, quick: [], ex: {}, done: {}, hist: [], burn: {}, live: null, rounds: emptyRounds() });

function readRounds(o: any): RoundsData { // eslint-disable-line @typescript-eslint/no-explicit-any
  const r = emptyRounds();
  if (!o || typeof o !== 'object') return r;
  const c = o.cfg || {};
  const n = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && v >= lo && v <= hi ? Math.round(v) : d);
  r.cfg = { p: n(c.p, 1, 3, 1), l: n(c.l, 1, 5, 1), k: n(c.k, 1, 4, 1), e: n(c.e, 0, 2, 0), x: c.x && typeof c.x === 'object' ? c.x : {}, g: n(c.g, 10, 2000, 100), b: n(c.b, 0, 2000, 0), sound: c.sound !== false };
  if (o.days && typeof o.days === 'object') for (const [d, list] of Object.entries(o.days)) {
    if (/^\d{4}-\d\d-\d\d$/.test(d) && Array.isArray(list)) r.days[d] = (list as Round[]).filter((x) => x && typeof x.at === 'number').map((x) => ({ at: x.at, secs: Math.max(0, +x.secs || 0), kcal: Math.max(0, +x.kcal || 0) }));
  }
  return r;
}

export function readGym(o: any): GymData { // eslint-disable-line @typescript-eslint/no-explicit-any
  const g = emptyGym();
  if (!o || typeof o !== 'object') return g;
  return {
    plans: Array.isArray(o.plans) ? o.plans : [],
    active: o.active || null,
    quick: Array.isArray(o.quick) ? o.quick : [],
    ex: o.ex && typeof o.ex === 'object' ? o.ex : {},
    done: o.done && typeof o.done === 'object' ? o.done : {},
    hist: Array.isArray(o.hist) ? o.hist : [],
    burn: o.burn && typeof o.burn === 'object' ? o.burn : {},
    live: null,
    mine: Array.isArray(o.mine) ? o.mine : undefined,
    steps: o.steps && typeof o.steps === 'object' ? o.steps : {},
    walks: Array.isArray(o.walks) ? o.walks.slice(0, 60) : [],
    rounds: readRounds(o.rounds),
  };
}

// calories burnt you've added on Calories today (or on day k)
export const manualOn = (g: GymData, k: string) => (g.burn[k] || []).reduce((a, e) => a + (e.k || 0), 0);

// Today's (or day k's) workout rounds that count automatically. Rounds added by hand in an older version
// left a marker (src 'r' + the last round's time) and are already in the manual total, so they're skipped.
export function roundsOn(g: GymData, k: string) {
  const marks = (g.burn[k] || []).map((e) => e.src || '').filter((x) => x.startsWith('r')).map((x) => Number(x.slice(1)) || 0);
  const after = marks.length ? Math.max(...marks) : 0;
  return (g.rounds?.days[k] || []).filter((r) => r.at > after);
}
// Everything burnt in activity on day k: workout rounds, walks and what you added yourself.
export const roundsKcal = (g: GymData, k: string) => Math.round(roundsOn(g, k).reduce((a, r) => a + r.kcal, 0));
// walks you finished on day k (Go for a walk), which also count by themselves
export const walksOn = (g: GymData, k: string) => (g.walks || []).filter((w) => w.d === k);
export const walksKcal = (g: GymData, k: string) => walksOn(g, k).reduce((a, w) => a + (w.kcal || 0), 0);
export const burntOn = (g: GymData, k: string) => manualOn(g, k) + roundsKcal(g, k) + walksKcal(g, k);

// Days in a row you did something (a workout round, a walk, meditation or breathing), counting back from
// today, or from yesterday if today has nothing yet.
export function activeStreak(g: GymData, calm: CalmLog) {
  const did = (k: string) => (g.rounds?.days[k]?.length || 0) > 0 || (g.walks || []).some((w) => w.d === k) || (calm[k]?.min || 0) > 0;
  let k = did(today()) ? today() : addDays(today(), -1), n = 0;
  while (n < 3650 && did(k)) { n++; k = addDays(k, -1); }
  return n;
}
