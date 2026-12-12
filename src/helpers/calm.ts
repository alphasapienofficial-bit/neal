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

// Saves a session of `secs` seconds (a minute or more) and says so.
export function useSaveCalm() {
  const { setCalm, toast } = useStore();
  return (secs: number) => {
    const min = Math.floor(secs / 60);
    if (min < 1) return;
    setCalm((c) => { const k = today(); c[k] = { min: (c[k]?.min || 0) + min, n: (c[k]?.n || 0) + 1 }; });
    toast(content.meditate.saved(min));
  };
}
