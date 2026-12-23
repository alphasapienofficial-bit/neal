// Workout logic: plans, sets, bests and the calories a session burns.
import { CURATED, kindOf, partOf } from '../constants/exercises';
import { Curated, Equip, Goal, GymData, Kind, Live, Plan, SetEntry } from '../constants/types';
import { today, weekKeys } from './dates';

export const emptyGym = (): GymData => ({ plans: [], active: null, quick: [], ex: {}, done: {}, hist: [], burn: {}, live: null });
export function readGym(o: any): GymData {
  const g = emptyGym();
  if (!o || typeof o !== 'object') return g;
  const out: GymData = {
    plans: Array.isArray(o.plans) ? o.plans : g.plans,
    active: o.active || null,
    quick: Array.isArray(o.quick) ? o.quick : [],
    ex: o.ex && typeof o.ex === 'object' ? o.ex : {},
    done: o.done && typeof o.done === 'object' ? o.done : {},
    hist: Array.isArray(o.hist) ? o.hist : [],
    burn: o.burn && typeof o.burn === 'object' ? o.burn : {},
    live: o.live && typeof o.live === 'object' && o.live.sets ? o.live : null,
  };
  // An unfinished workout from an earlier day goes into history with what was logged.
  if (out.live && out.live.d !== today()) archiveLive(out);
  return out;
}

export const CUR: Record<string, Curated> = Object.fromEntries(CURATED.map((c) => [c.id, c]));
export const fromTpl = (t: Curated): Plan => ({ id: t.id, name: t.name, src: t.id, next: 0, days: t.days.map(([n, ex]) => ({ name: n, items: ex.map((x) => ({ name: x, kind: kindOf(x) })) })) });
export const stored = (g: GymData, id: string | null) => (id ? g.plans.find((p) => p.id === id) : undefined);
export const getPlan = (g: GymData, id: string) => stored(g, id) || (CUR[id] ? fromTpl(CUR[id]) : undefined);
export const allPlans = (g: GymData) => [...CURATED.map((c) => getPlan(g, c.id)!), ...g.plans.filter((p) => !CUR[p.id])];
// The ready-made plans for your equipment whose goals are all among yours, the exact match first,
// then your own plans. Without answers yet, every ready-made plan.
export const exactFor = (c: Curated, t?: { eq: Equip; goals: Goal[] }) => !!t && c.eq === t.eq && c.goals.length === t.goals.length && c.goals.every((x) => t.goals.includes(x));
export function plansFor(g: GymData, t?: { eq: Equip; goals: Goal[] }) {
  const fit = CURATED.filter((c) => !t || (c.eq === t.eq && c.goals.every((x) => t.goals.includes(x))))
    .sort((a, b) => Number(exactFor(b, t)) - Number(exactFor(a, t)) || b.goals.length - a.goals.length);
  return [...fit.map((c) => getPlan(g, c.id)!), ...g.plans.filter((p) => !CUR[p.id])];
}
export function exCount(p: Plan) {
  const n = p.days.map((d) => d.items.length).filter(Boolean);
  if (!n.length) return '0';
  const lo = Math.min(...n), hi = Math.max(...n);
  return lo === hi ? `${lo}` : `${lo}–${hi}`;
}

export const kg = (w: number) => String(Math.round(w * 10) / 10);
export function fmtSet(e: SetEntry | undefined, k: Kind) {
  if (!e) return '—';
  if (k === 'r') return `${e.w ? kg(e.w) + ' kg' : 'BW'} × ${e.r}`;
  if (k === 'b') return `${e.r} reps`;
  if (k === 'c') return `${Math.round(e.r / 60)} min`;
  return `${e.r} s`;
}
export const better = (a: SetEntry, b: SetEntry | null | undefined, k: Kind) => (!b ? true : k !== 'r' ? a.r > b.r : a.w > b.w || (a.w === b.w && a.r > b.r));

// Today's unfinished workout, if any. One from an earlier day counts as gone.
export const liveNow = (g: GymData): Live | null => (g.live && g.live.d === today() ? g.live : null);
export const newLive = (o: { quick?: boolean; pid?: string; day?: number }): Live => ({ ...o, d: today(), t0: Date.now(), clock: 0, sets: {}, done: [] });
// Seconds on the workout clock, leaving out paused time.
export const liveElapsed = (l: Live | null, now = Date.now()) => (l && l.clock ? Math.max(0, ((l.pausedAt || now) - l.clock - (l.pausedMs || 0)) / 1000) : 0);
export function pauseLive(l: Live, on: boolean) {
  if (on && !l.pausedAt && l.clock) l.pausedAt = Date.now();
  if (!on && l.pausedAt) { l.pausedMs = (l.pausedMs || 0) + Date.now() - l.pausedAt; delete l.pausedAt; }
}
export const liveCount = (l: Live) => Object.values(l.sets).reduce((a, x) => a + x.length, 0) + l.done.length;
// Close the unfinished workout. If anything was logged it is kept in history (marked unfinished), so progress
// is never lost; the card states are cleared either way.
export function archiveLive(g: GymData) {
  const l = g.live;
  g.live = null;
  if (!l || !liveCount(l)) return;
  let sets = 0, vol = 0;
  Object.entries(l.sets).forEach(([n, es]) => { sets += es.length; if (kindOf(n) === 'r') es.forEach((e) => { vol += (e.w || 0) * e.r; }); });
  const p = l.pid ? g.plans.find((x) => x.id === l.pid) : undefined;
  const label = !l.quick && p ? p.days[l.day || 0]?.name || p.name : 'Quick workout';
  const ex = new Set([...Object.keys(l.sets).filter((k) => l.sets[k].length), ...l.done]).size;
  const dur = l.clock ? Math.min(3 * 3600, Math.max(0, Math.round(((l.end || l.clock) - l.clock - (l.pausedMs || 0)) / 1000))) : 0;
  g.hist.unshift({ t: l.t0, d: l.d, label, plan: p && !l.quick ? p.name : '', dur, sets, vol: Math.round(vol), ex, kcal: 0, part: true });
  g.hist.sort((a, b) => b.t - a.t);
  g.hist = g.hist.slice(0, 120);
}
export const setsToday = (g: GymData, name: string) => (g.ex[name]?.log || []).filter((e) => e.d === today());
export const isDone = (g: GymData, name: string) => (g.done[today()] || []).includes(name);

// About 5 METs for resistance training at an average 70 kg.
// Calories for a workout so far, from what you actually did plus the time between sets.
// Each logged set adds its work: weight sets at about 3 s a rep, harder the heavier the weight is for
// your body (5 to 8 METs); bodyweight reps at 2.5 s a rep (6 METs); timed holds by their seconds (4 METs);
// cardio by its minutes (8 METs). The rest of the workout clock (between sets and exercises) counts at
// 2.5 METs. The clock leaves out paused time, so nothing is added while you're paused.
export function liveKcal(l: Live | null, kgBody = 70) {
  if (!l) return 0;
  const kgB = kgBody > 20 ? kgBody : 70;
  let work = 0, workSec = 0;
  Object.entries(l.sets || {}).forEach(([name, ss]) => {
    const k = kindOf(name), cardioPart = partOf(name) === 'Cardio';
    (ss || []).forEach((e) => {
      const reps = Math.max(0, e.r || 0);
      let sec = 0, met = 0;
      if (k === 'r') { sec = reps * 3; met = 5 + Math.min(3, ((e.w || 0) / kgB) * 4); }
      else if (k === 'b') { sec = reps * 2.5; met = 6; }
      else if (k === 'c') { sec = reps; met = 8; }
      else { sec = reps; met = cardioPart ? 8 : 4; }
      sec = Math.min(sec, 3 * 3600); // guard against a mistyped huge entry
      work += (met * kgB * sec) / 3600;
      workSec += sec;
    });
  });
  const rest = Math.max(0, liveElapsed(l) - workSec);
  return Math.round(work + (2.5 * kgB * rest) / 3600);
}
export const sessionKcal = (dur: number, kgBody = 70) => Math.round((5 * kgBody * dur) / 3600);
export const gymKcalOn = (g: GymData, k: string) => g.hist.filter((h) => h.d === k).reduce((a, h) => a + (h.kcal || 0), 0);
export const manualOn = (g: GymData, k: string) => (g.burn[k] || []).reduce((a, e) => a + (e.k || 0), 0);
export const burnOn = (g: GymData, k: string = today()) => gymKcalOn(g, k) + manualOn(g, k);
export function trainedOn(g: GymData, k: string) {
  return g.hist.some((x) => x.d === k) || (g.done[k] || []).length > 0;
}
export const weekCount = (g: GymData) => weekKeys().filter((k) => g.hist.some((h) => h.d === k)).length;
