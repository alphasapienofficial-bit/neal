// The calm log, shared by Meditate and Breathe: minutes and sessions per day.
import { content } from '../constants/content';
import { CalmLog } from '../constants/types';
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
  return (secs: number) => {
    const min = Math.floor(secs / 60);
    if (min < 1) return;
    setCalm((c) => {
      const k = today(), was = c[k];
      c[k] = { min: (was?.min || 0) + min, n: (was?.n || 0) + 1, b: (was?.b || 0) + (kind === 'breathe' ? min : 0) };
    });
    toast(content.meditate.saved(min));
  };
}

// What today's log says about the two: minutes meditated and minutes breathed.
export const calmToday = (calm: CalmLog) => {
  const d = calm[today()];
  return { meditated: Math.max(0, (d?.min || 0) - (d?.b || 0)), breathed: d?.b || 0 };
};
