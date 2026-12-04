// A short written summary of the day from habits, workouts, food, focus and mood.
// Rule-based for now; the same inputs can later go to a model.
import { content } from '../constants/content';
import { FocusData, FoodData, GymData, HabitsData, MoodLog, Profile } from '../constants/types';
import { fmtK, today, weekKeys } from './dates';
import { focusedToday } from './focus';
import { bodyBurn, eatenOn, loggedOn } from './food';
import { burnOn, trainedOn } from './gym';
import { dayCount, isTask, status, streak } from './habits';

export type Summary = { headline: string; body: string };

export function summarize(h: HabitsData, g: GymData, f: FoodData, p: Profile, fo: FocusData, mood: MoodLog, pro: boolean, now = new Date()): Summary {
  const t = today(), hour = now.getHours();
  const { d, n } = dayCount(h);
  const tasks = h.habits.filter(isTask).map((x) => status(h, x)).filter((x) => x.due || x.done);
  const tasksLeft = tasks.filter((x) => !x.done).length;
  const session = g.hist.find((x) => x.d === t);
  const week = weekKeys().filter((k) => trainedOn(g, k)).length;
  const burnt = burnOn(g, t);
  const focusMin = focusedToday(fo).min;
  const m = mood[t]?.m || 0;
  const best = h.habits.filter((x) => !isTask(x)).map((x) => ({ name: x.name, run: streak(x) })).sort((a, b) => b.run - a.run)[0];

  // How the day is going, 0 to 1, from what has been done so far.
  let score = 0, parts = 0;
  if (n) { score += d / n; parts++; }
  if (session || burnt > 150) { score += 1; parts++; } else if (hour >= 12) parts++;
  if (focusMin) { score += Math.min(1, focusMin / 25); parts++; }
  const s = parts ? score / parts : 0;

  const S = content.summary;
  let headline: string;
  if (n && d >= n && (session || focusMin)) headline = S.h.allIn;
  else if (s >= 0.7) headline = S.h.strong;
  else if (s >= 0.35) headline = S.h.good;
  else if (hour < 12) headline = m && m <= 2 ? S.h.gentle : S.h.fresh;
  else if (hour >= 20) headline = S.h.wind;
  else headline = m && m <= 2 ? S.h.gentle : S.h.time;

  const bits: string[] = [];
  // habits
  if (!h.habits.some((x) => !isTask(x))) bits.push(S.noHabits);
  else if (!n) bits.push(S.nothingDue);
  else if (d >= n) bits.push(S.allHabits(n));
  else if (!d) bits.push(S.habitsWaiting(n));
  else bits.push(S.habitsSome(d, n));
  if (best && best.run >= 3) bits.push(S.streak(best.name, best.run));
  // workout
  if (session) bits.push(S.trained(session.label, Math.round(session.dur / 60), session.kcal));
  else if (week) bits.push(S.week(week));
  else bits.push(hour < 18 ? S.noWorkout : S.noWorkoutLate);
  if (burnt && !session) bits.push(S.burnt(fmtK(burnt)));
  // food
  if (pro && loggedOn(f, t)) {
    const eaten = eatenOn(f, t), out = bodyBurn(p).kcal + burnt, left = out - eaten;
    bits.push(left >= 0 ? S.foodUnder(fmtK(eaten), fmtK(left)) : S.foodOver(fmtK(eaten), fmtK(-left)));
  }
  // focus
  if (focusMin) bits.push(S.focus(focusMin));
  // to-dos
  if (tasksLeft) bits.push(S.tasks(tasksLeft));
  // mood
  if (m) bits.push(S.mood[m - 1]);

  return { headline, body: bits.slice(0, 4).join(' ') };
}
