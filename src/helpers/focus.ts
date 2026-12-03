// The focus timer keeps time from saved timestamps, so it is right even after the app was closed.
import { FocusData, FocusMode } from '../constants/types';
import { today } from './dates';

export const BREAK_MIN = { short: 5, long: 15 } as const;
export const PRESETS = [1, 5, 10, 15, 20];
export const FREE_MIN = 1;

export const freshDay = () => ({ d: today(), n: 0, min: 0 });
export function readFocus(o: any, pro: boolean): FocusData {
  const f: FocusData = { mode: 'focus', focus: FREE_MIN, left: FREE_MIN * 60, end: 0, ask: false, day: freshDay() };
  if (o && typeof o === 'object') {
    f.mode = o.mode === 'short' || o.mode === 'long' ? o.mode : 'focus';
    f.focus = Number(o.focus) >= 1 && Number(o.focus) <= 180 ? Math.round(o.focus) : FREE_MIN;
    f.left = typeof o.left === 'number' ? o.left : minsOf(f, f.mode) * 60;
    f.end = Number(o.end) || 0;
    f.ask = !!o.ask;
    if (o.day && o.day.d === today()) f.day = o.day;
  }
  if (!pro && f.focus !== FREE_MIN) {
    f.focus = FREE_MIN;
    if (f.mode === 'focus' && !f.end) f.left = FREE_MIN * 60;
  }
  return f;
}
export const minsOf = (f: FocusData, m: FocusMode) => (m === 'focus' ? f.focus : BREAK_MIN[m]);
export const leftOf = (f: FocusData, now = Date.now()) => (f.end ? Math.max(0, Math.round((f.end - now) / 1000)) : f.left);
export function setMode(f: FocusData, m: FocusMode, run = false) {
  f.mode = m;
  f.left = minsOf(f, m) * 60;
  f.end = run ? Date.now() + f.left * 1000 : 0;
}
// Called when the time runs out. A finished focus counts towards today and asks about a break.
export function finish(f: FocusData) {
  const wasFocus = f.mode === 'focus';
  if (wasFocus) {
    if (f.day.d !== today()) f.day = freshDay();
    f.day.n++;
    f.day.min += f.focus;
    f.ask = true;
  }
  setMode(f, 'focus');
  return wasFocus;
}
export const fmt = (s: number) => {
  const m = Math.floor(s / 60), x = s % 60;
  return `${m < 10 ? '0' : ''}${m}:${x < 10 ? '0' : ''}${x}`;
};
export const focusedToday = (f: FocusData) => (f.day.d === today() ? f.day : freshDay());
