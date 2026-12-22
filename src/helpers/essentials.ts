// Essentials: Workout and Meditate sit at the top of your habits for everyone. They're ticked by hand
// (or after a session, once you confirm), and kept per day in prefs.ess.
import { content } from '../constants/content';
import { Prefs } from '../constants/types';
import { HABITS_ON } from '../api/notifications';
import { useStore } from '../store';
import { today } from './dates';

export type EssKey = 'workout' | 'meditate';
// habit names that belong to Essentials instead of your own list
export const ESS_RE = /work\s*out|exercis|gym|yoga|meditat/i;

export const essOf = (prefs: Prefs, day: string): Partial<Record<string, boolean>> => {
  const v = prefs.ess?.[day] as unknown;
  if (Array.isArray(v)) return Object.fromEntries(v.map((id) => [id, true])); // older saves kept a list
  return (v as Partial<Record<string, boolean>>) || {};
};
export const essDoneOn = (prefs: Prefs, id: EssKey, day: string) => !!essOf(prefs, day)[id];

export function useEssentials() {
  const { prefs, setPrefs, confirm } = useStore();
  const set = (id: EssKey, day: string, v: boolean) => setPrefs((p) => {
    const cur = { ...essOf(p, day) };
    if (v) cur[id] = true; else delete cur[id];
    p.ess = { ...(p.ess || {}), [day]: cur };
  });
  // after a session: ask before ticking it for today (skipped when it's already ticked)
  const ask = (id: EssKey, after?: () => void) => {
    if (!HABITS_ON) return; // habits and Essentials are set aside for now: no prompt after a session
    if (essDoneOn(prefs, id, today())) { after?.(); return; }
    const X = content.ess;
    setTimeout(() => confirm({ title: X.askTitle(X.names[id]), text: X.askText, ok: X.markDone, onOk: () => { set(id, today(), true); after?.(); } }), 1400);
  };
  return { set, ask, done: (id: EssKey, day: string) => essDoneOn(prefs, id, day) };
}
