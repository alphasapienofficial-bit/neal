// Dates are kept as 'YYYY-MM-DD' keys in local time.
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const pad = (n: number) => (n < 10 ? '0' : '') + n;
export const key = (d: Date = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => key(new Date());
export function parse(k: string) {
  const p = k.split('-');
  return new Date(+p[0], +p[1] - 1, +p[2]);
}
export function addDays(k: string, n: number) {
  const d = parse(k);
  d.setDate(d.getDate() + n);
  return key(d);
}
export const diff = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5);
export function addMonths(k: string, n: number) {
  const d = parse(k), day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return key(d);
}
// The next date after `k` for a repeat like '1d', '2d', '7d', '1m' or '1y'.
export function step(k: string, rep: string) {
  const m = /^(\d+)([dmy])$/.exec(rep);
  const n = m ? +m[1] : 1, u = m ? m[2] : 'd';
  return u === 'd' ? addDays(k, n) : addMonths(k, u === 'y' ? n * 12 : n);
}
export function at(k: string, t: string) {
  const d = parse(k), p = t.split(':');
  d.setHours(+p[0], +p[1], 0, 0);
  return d.getTime();
}
export function nice(k: string) {
  const d = parse(k), y = d.getFullYear();
  return `${WEEK[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}${y === new Date().getFullYear() ? '' : ' ' + y}`;
}
export function clock(t: string) {
  const p = t.split(':'), h = +p[0];
  return `${h % 12 || 12}:${p[1]} ${h < 12 ? 'am' : 'pm'}`;
}
export const clockAt = (ms: number) => {
  const d = new Date(ms);
  return clock(`${d.getHours()}:${pad(d.getMinutes())}`);
};
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
export function fmtClock(s: number) {
  s = Math.max(0, Math.round(s));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return h ? `${h}:${pad(m)}:${pad(x)}` : `${m}:${pad(x)}`;
}
export const shortDate = (k: string) => {
  const d = parse(k);
  return `${d.getDate()} ${MON[d.getMonth()]}`;
};
export const longDay = (d: Date = new Date()) => `${WEEKDAY[d.getDay()]}, ${d.getDate()} ${MON[d.getMonth()]}`;
// Monday of this week, then the seven day keys.
export function weekKeys(k: string = today()) {
  const off = (parse(k).getDay() + 6) % 7, mon = addDays(k, -off);
  return Array.from({ length: 7 }, (_, i) => addDays(mon, i));
}
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const fmtK = (n: number) => Math.round(n).toLocaleString('en-IN');
export function greeting(d: Date = new Date()) {
  const h = d.getHours();
  // 3am–noon morning, noon–5pm afternoon, 5–8pm evening, 8pm–3am night.
  return h < 3 ? 'night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 20 ? 'evening' : 'night';
}
