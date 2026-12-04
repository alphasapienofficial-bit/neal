// Workout logic: plans, sets, bests and the calories a session burns.
import { CURATED, kindOf } from '../constants/exercises';
import { Curated, GymData, Kind, Live, Plan, SetEntry } from '../constants/types';
import { today, weekKeys } from './dates';

export const emptyGym = (): GymData => ({ plans: [], active: null, quick: [], ex: {}, done: {}, hist: [], burn: {}, live: null });
export function readGym(o: any): GymData {
  const g = emptyGym();
  if (!o || typeof o !== 'object') return g;
  return {
    plans: Array.isArray(o.plans) ? o.plans : g.plans,
    active: o.active || null,
    quick: Array.isArray(o.quick) ? o.quick : [],
    ex: o.ex && typeof o.ex === 'object' ? o.ex : {},
    done: o.done && typeof o.done === 'object' ? o.done : {},
    hist: Array.isArray(o.hist) ? o.hist : [],
    burn: o.burn && typeof o.burn === 'object' ? o.burn : {},
    live: o.live && typeof o.live === 'object' && o.live.d === today() ? o.live : null,
  };
}

export const CUR: Record<string, Curated> = Object.fromEntries(CURATED.map((c) => [c.id, c]));
export const fromTpl = (t: Curated): Plan => ({ id: t.id, name: t.name, src: t.id, next: 0, days: t.days.map(([n, ex]) => ({ name: n, items: ex.map((x) => ({ name: x, kind: kindOf(x) })) })) });
export const stored = (g: GymData, id: string | null) => (id ? g.plans.find((p) => p.id === id) : undefined);
export const getPlan = (g: GymData, id: string) => stored(g, id) || (CUR[id] ? fromTpl(CUR[id]) : undefined);
export const allPlans = (g: GymData) => [...CURATED.map((c) => getPlan(g, c.id)!), ...g.plans.filter((p) => !CUR[p.id])];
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
  if (k === 'c') return `${Math.round(e.r / 60)} min`;
  return `${e.r} s`;
}
export const better = (a: SetEntry, b: SetEntry | null | undefined, k: Kind) => (!b ? true : k !== 'r' ? a.r > b.r : a.w > b.w || (a.w === b.w && a.r > b.r));

// Today's unfinished workout, if any. One from an earlier day counts as gone.
export const liveNow = (g: GymData): Live | null => (g.live && g.live.d === today() ? g.live : null);
export const newLive = (o: { quick?: boolean; pid?: string; day?: number }): Live => ({ ...o, d: today(), t0: Date.now(), clock: 0, sets: {}, done: [] });
export const liveCount = (l: Live) => Object.values(l.sets).reduce((a, x) => a + x.length, 0) + l.done.length;
export const setsToday = (g: GymData, name: string) => (g.ex[name]?.log || []).filter((e) => e.d === today());
export const isDone = (g: GymData, name: string) => (g.done[today()] || []).includes(name);

// About 5 METs for resistance training at an average 70 kg.
export const sessionKcal = (dur: number, kgBody = 70) => Math.round((5 * kgBody * dur) / 3600);
export const gymKcalOn = (g: GymData, k: string) => g.hist.filter((h) => h.d === k).reduce((a, h) => a + (h.kcal || 0), 0);
export const manualOn = (g: GymData, k: string) => (g.burn[k] || []).reduce((a, e) => a + (e.k || 0), 0);
export const burnOn = (g: GymData, k: string = today()) => gymKcalOn(g, k) + manualOn(g, k);
export function trainedOn(g: GymData, k: string) {
  return g.hist.some((x) => x.d === k) || (g.done[k] || []).length > 0;
}
export const weekCount = (g: GymData) => weekKeys().filter((k) => g.hist.some((h) => h.d === k)).length;
