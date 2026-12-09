// The Pomodoro timer: 25 minutes of focus, then a 5 minute break; after four pomodoros a long break
// (15 to 30 minutes). It keeps time from saved timestamps, so it is right even after the app was closed.
import { FocusData, FocusMode } from '../constants/types';
import { today } from './dates';

export const POMO_MIN = 25;
export const SHORT_MIN = 5;
export const LONG_CHOICES = [15, 20, 25, 30];
export const PRESETS = [25];
export const FREE_MIN = POMO_MIN;

export const freshDay = () => ({ d: today(), n: 0, min: 0 });
export function readFocus(o: any, pro: boolean): FocusData {
  const f: FocusData = { mode: 'focus', focus: FREE_MIN, left: FREE_MIN * 60, end: 0, ask: false, day: freshDay() };
  if (o && typeof o === 'object') {
    f.mode = o.mode === 'short' || o.mode === 'long' ? o.mode : 'focus';
    f.focus = Number(o.focus) >= 1 && Number(o.focus) <= 180 ? Math.round(o.focus) : FREE_MIN;
    f.left = typeof o.left === 'number' ? o.left : minsOf(f, f.mode) * 60;
    f.end = Number(o.end) || 0;
    f.ask = false;
    f.round = Number(o.round) >= 0 && Number(o.round) < 4 ? Math.round(o.round) : 0;
    f.longMin = LONG_CHOICES.includes(Number(o.longMin)) ? Number(o.longMin) : 15;
    if (o.day && o.day.d === today()) f.day = o.day;
    if (o.hist && typeof o.hist === 'object') f.hist = o.hist;
    if (o.day && o.day.d && o.day.n) f.hist = { ...(f.hist || {}), [o.day.d]: { n: o.day.n, min: o.day.min } };
  }
  // a pomodoro is always 25 minutes
  if (f.focus !== POMO_MIN) {
    f.focus = POMO_MIN;
    if (f.mode === 'focus' && !f.end) f.left = POMO_MIN * 60;
  }
  return f;
}
export const minsOf = (f: FocusData, m: FocusMode) => (m === 'focus' ? f.focus : m === 'short' ? SHORT_MIN : f.longMin || 15);
// The break that follows the pomodoro now running: long after every fourth.
export const nextBreak = (f: FocusData): FocusMode => (((f.round || 0) + 1) % 4 === 0 ? 'long' : 'short');
export const leftOf = (f: FocusData, now = Date.now()) => (f.end ? Math.max(0, Math.round((f.end - now) / 1000)) : f.left);
export function setMode(f: FocusData, m: FocusMode, run = false) {
  f.mode = m;
  f.left = minsOf(f, m) * 60;
  f.end = run ? Date.now() + f.left * 1000 : 0;
}
// Called when the time runs out (or a phase is skipped). A finished pomodoro counts towards today and its
// break starts straight away; when a break ends the next pomodoro waits for play.
export function finish(f: FocusData, counted = true) {
  const wasFocus = f.mode === 'focus';
  if (wasFocus && counted) {
    if (f.day.d !== today()) f.day = freshDay();
    f.day.n++;
    f.day.min += f.focus;
    const h = (f.hist = f.hist || {});
    h[f.day.d] = { n: f.day.n, min: f.day.min };
    const keys = Object.keys(h).sort();
    keys.slice(0, Math.max(0, keys.length - 120)).forEach((k) => delete h[k]);
  }
  f.ask = false;
  if (wasFocus) {
    const brk = nextBreak(f);
    f.round = ((f.round || 0) + 1) % 4;
    setMode(f, brk, true);
  } else setMode(f, 'focus');
  return wasFocus;
}
export const fmt = (s: number) => {
  const m = Math.floor(s / 60), x = s % 60;
  return `${m < 10 ? '0' : ''}${m}:${x < 10 ? '0' : ''}${x}`;
};
export const focusedToday = (f: FocusData) => (f.day.d === today() ? f.day : freshDay());
