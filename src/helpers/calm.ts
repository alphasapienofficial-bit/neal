// The calm log, shared by Meditate and Breathe: minutes and sessions per day.
import { content } from '../constants/content';
import { CalmLog } from '../constants/types';
import { useEssentials } from './essentials';
import { useStore } from '../store';
import { addDays, today } from './dates';

// Days in a row with at least one session, counting from today (or yesterday if nothing yet today).
export function calmStreak(calm: CalmLog) {
  let k = calm[today()]?.min ? today() : addDays(today(), -1), n = 0;
  while (n < 3650 && calm[k]?.min) { n++; k = addDays(k, -1); }
  return n;
}

// Saves a session of `secs` seconds (a minute or more) and says so. Breathing minutes are also kept apart (b).
export function useSaveCalm(kind: 'meditate' | 'breathe') {
  const { setCalm, toast } = useStore();
  const ess = useEssentials();
  return (secs: number) => {
    const min = Math.floor(secs / 60);
    if (min < 1) return;
    setCalm((c) => {
      const k = today(), was = c[k];
      c[k] = { min: (was?.min || 0) + min, n: (was?.n || 0) + 1, b: (was?.b || 0) + (kind === 'breathe' ? min : 0), bn: (was?.bn ?? (was?.b ? 1 : 0)) + (kind === 'breathe' ? 1 : 0) };
    });
    toast(content.meditate.saved(min));
    if (kind === 'meditate') ess.ask('meditate'); // then ask to tick Meditate in Essentials
  };
}

// What today's log says about the two: minutes meditated and minutes breathed.
export const calmToday = (calm: CalmLog) => {
  const d = calm[today()];
  return { meditated: Math.max(0, (d?.min || 0) - (d?.b || 0)), breathed: d?.b || 0 };
};

// The latest day with meditation (or breath work) in the log, and its minutes.
export function lastCalm(calm: CalmLog, kind: 'meditate' | 'breathe') {
  for (const d of Object.keys(calm).sort().reverse()) {
    const x = calm[d], m = kind === 'breathe' ? x?.b || 0 : (x?.min || 0) - (x?.b || 0);
    if (m > 0) return { d, m };
  }
  return null;
}

// sessions on day k: breathing sessions are counted apart (bn); older days without it count one if any breathing
export const breatheN = (calm: CalmLog, k: string) => calm[k]?.bn ?? (calm[k]?.b ? 1 : 0);
export const meditateN = (calm: CalmLog, k: string) => Math.max(0, (calm[k]?.n || 0) - breatheN(calm, k));
