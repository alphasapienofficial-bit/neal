// What is due, what is done, streaks and day counts for habits and to-dos.
import { content } from '../constants/content';
import { DayCount, Habit, HabitsData } from '../constants/types';
import { addDays, at, clock, clockAt, diff, plural, step, today } from './dates';

export const emptyHabits = (): HabitsData => ({ v: 3, habits: [], days: {}, snooze: {} });

// Saved data from this app, or the earlier version (tending-v1), cleaned up.
export function readHabits(o: any): HabitsData {
  if (!o || !Array.isArray(o.habits)) return emptyHabits();
  const cut = addDays(today(), -120);
  const trim = (log: any) => {
    const out: Record<string, any> = {};
    Object.keys(log || {}).forEach((k) => { if (k >= cut) out[k] = log[k]; });
    return out;
  };
  return {
    v: 3,
    habits: o.habits.filter((h: any) => h && h.id && h.name).map((h: any) => ({
      id: String(h.id), name: String(h.name), kind: h.kind || 'h', time: h.time || '', rep: h.rep || '1d',
      next: h.next || today(), log: trim(h.log), ...(h.goal ? { goal: Number(h.goal) } : {}), ...(h.part ? { part: String(h.part) } : {}), ...(h.undo ? { undo: h.undo } : {}),
    })),
    days: trim(o.days),
    snooze: o.snooze && typeof o.snooze === 'object' ? o.snooze : {},
  };
}

export const isTask = (h: Habit) => h.rep === 'once';
export const cnt = (h: Habit, k: string) => {
  const v = h.log[k];
  return v === true ? 1 : Number(v) || 0;
};
export const fin = (h: Habit, k: string) => (h.goal ? cnt(h, k) >= h.goal : !!h.log[k]);

export function repText(rep: string) {
  if (rep === 'once') return content.habits.oneTime;
  const f = content.reps.find((r) => r[1] === rep);
  if (f) return f[0];
  const m = /^(\d+)([dmy])$/.exec(rep);
  return m ? 'Every ' + plural(+m[1], ({ d: 'day', m: 'month', y: 'year' } as any)[m[2]]) : content.reps[0][0];
}

export type Status = { h: Habit; done: boolean; due: boolean; tag: string; when: string; at: number };
export function status(data: HabitsData, h: Habit, now = Date.now()): Status {
  const t = today();
  const out: Status = { h, done: fin(h, t), due: h.next <= t, tag: '', when: '', at: 0 };
  if (out.done || !out.due) return out;
  const late = h.rep === '1d' ? 0 : diff(h.next, t);
  if (h.time) {
    const base = at(t, h.time), snz = data.snooze[h.id];
    out.at = snz && snz > base ? snz : base;
    out.when = out.at > now ? (out.at === base ? clock(h.time) : content.habits.snoozedTo(clockAt(out.at))) : '';
    if (out.at <= now) out.tag = content.habits.due(clockAt(out.at));
  }
  if (late > 0) out.tag = content.habits.late(late);
  return out;
}

export function streak(h: Habit) {
  if (h.rep !== '1d') return 0;
  let k = today(), n = 0;
  if (!fin(h, k)) k = addDays(k, -1);
  for (let i = 0; i < 120 && fin(h, k); i++) { n++; k = addDays(k, -1); }
  return n;
}

export function dayCount(data: HabitsData): DayCount {
  const day = data.habits.filter((h) => !isTask(h)).map((h) => status(data, h)).filter((s) => s.due || s.done);
  return { d: day.filter((s) => s.done).length, n: day.length };
}
export function countsFor(data: HabitsData, k: string): DayCount {
  if (k === today()) return dayCount(data);
  if (data.days[k]) return data.days[k];
  const d = data.habits.filter((h) => !isTask(h) && fin(h, k)).length;
  return { d, n: Math.max(d, data.habits.filter((h) => h.rep === '1d').length) };
}

export function allDone(data: HabitsData, task: boolean) {
  const day = data.habits.filter((h) => isTask(h) === task).map((h) => status(data, h)).filter((x) => x.due || x.done);
  return day.length > 0 && day.every((x) => x.done);
}

// Ticks a habit (mutates). Returns what to tell the person.
export function toggle(data: HabitsData, h: Habit): { msg: string; party: boolean } {
  const t = today(), task = isTask(h), before = allDone(data, task);
  if (fin(h, t)) {
    delete h.log[t];
    if (!task) { h.next = h.undo || t; delete h.undo; }
    return { msg: '', party: false };
  }
  if (h.goal && cnt(h, t) + 1 < h.goal) {
    h.log[t] = cnt(h, t) + 1;
    return { msg: content.habits.countToast(h.name, cnt(h, t), h.goal), party: false };
  }
  h.log[t] = h.goal || 1;
  delete data.snooze[h.id];
  if (!task) { h.undo = h.next; h.next = step(t, h.rep); }
  if (!before && allDone(data, task)) return { msg: task ? content.habits.allTasksDone : content.habits.allHabitsDone, party: true };
  return { msg: content.habits.doneToast(h.name), party: false };
}

// Drops to-dos from past days that were done.
export function tidy(data: HabitsData) {
  const t = today();
  data.habits = data.habits.filter((h) => !isTask(h) || !Object.keys(h.log || {}).some((k) => k < t));
}

// Reminder times in the next `days` days, for the phone's alarms.
export function upcoming(data: HabitsData, days = 14) {
  const end = addDays(today(), days), out: { id: string; at: number; title: string; habitId: string }[] = [], now = Date.now();
  data.habits.forEach((h) => {
    if (!h.time) return;
    if (isTask(h)) {
      if (at(h.next, h.time) > now && !h.log[h.next]) out.push({ id: h.id + '@' + h.next, at: at(h.next, h.time), title: h.name, habitId: h.id });
      return;
    }
    let k = h.next < today() ? today() : h.next;
    for (let i = 0; k <= end && i < 60; k = step(k, h.rep), i++) {
      if (at(k, h.time) > now && !h.log[k]) out.push({ id: h.id + '@' + k, at: at(k, h.time), title: h.name, habitId: h.id });
    }
    const s = data.snooze[h.id];
    if (s && s > now) out.push({ id: h.id + '@s', at: s, title: h.name, habitId: h.id });
  });
  return out.sort((a, b) => a.at - b.at).slice(0, 60);
}
