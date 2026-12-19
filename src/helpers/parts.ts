// Parts of the day: Morning, Afternoon, Evening, Night or Anytime. A habit's part groups it into that
// routine on Home, sets its reminder time to start with, and decides when it shows in the focus sheet.
import { Habit } from '../constants/types';

export type Part = 'morning' | 'afternoon' | 'evening' | 'night' | 'any';
export const PARTS: Part[] = ['morning', 'afternoon', 'evening', 'night', 'any'];
// the reminder each part starts with (you can still change the time)
export const PART_TIME: Record<Part, string> = { morning: '08:00', afternoon: '13:00', evening: '18:00', night: '21:30', any: '' };

export const partFromTime = (t: string): Part => {
  if (!t) return 'any';
  const h = Number(t.split(':')[0]);
  return h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : h >= 17 && h < 21 ? 'evening' : 'night';
};
// older habits have no part yet: it follows their reminder time
export const partOf = (h: Habit): Part => (h.part as Part) || partFromTime(h.time);
export const partNow = (d = new Date()): Part => partFromTime(`${d.getHours()}:00`);
