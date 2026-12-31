// Curated plans shown on the home screen. Each is for fat loss, strength, or both, and the card's colour
// and icon follow that focus. Their workouts aren't attached yet.

export type Focus = 'fat' | 'strength' | 'both';
export type Level = 'Beginner' | 'Intermediate' | 'Advanced';
export type CuratedPlan = { name: string; weeks: number; level: Level; focus: Focus; db?: boolean; mine?: string[][]; kcal?: number }; // db: needs dumbbells; mine: your own plan's days, kcal: what each of its days aims to burn

export const CURATED: CuratedPlan[] = [
  { name: 'Beginner Fat Loss', weeks: 4, level: 'Beginner', focus: 'fat' },
  { name: 'Full Body Strength', weeks: 6, level: 'Intermediate', focus: 'strength' },
  { name: 'Lean & Strong', weeks: 8, level: 'Intermediate', focus: 'both' },
  { name: 'Fat Loss Boost', weeks: 4, level: 'Beginner', focus: 'fat' },
  { name: 'Strength Foundations', weeks: 6, level: 'Beginner', focus: 'strength' },
  { name: 'Burn & Build', weeks: 8, level: 'Intermediate', focus: 'both' },
  { name: '30-Day Fat Burn', weeks: 4, level: 'Beginner', focus: 'fat' },
  { name: 'Bodyweight Strength', weeks: 6, level: 'Beginner', focus: 'strength' },
  { name: 'Core & Conditioning', weeks: 4, level: 'Intermediate', focus: 'both' },
  { name: 'HIIT Shred', weeks: 4, level: 'Advanced', focus: 'fat' },
  { name: 'Upper Body Power', weeks: 6, level: 'Intermediate', focus: 'strength', db: true },
  { name: 'Dumbbell Sculpt', weeks: 6, level: 'Intermediate', focus: 'both', db: true },
  { name: 'Cardio Kickstart', weeks: 3, level: 'Beginner', focus: 'fat' },
  { name: 'Lower Body Strength', weeks: 6, level: 'Intermediate', focus: 'strength' },
  { name: 'Total Body Recomp', weeks: 12, level: 'Intermediate', focus: 'both', db: true },
  { name: 'Metabolic Burn', weeks: 6, level: 'Advanced', focus: 'fat' },
  { name: 'Glutes & Legs Builder', weeks: 8, level: 'Intermediate', focus: 'strength', db: true },
  { name: 'Strength Endurance', weeks: 8, level: 'Advanced', focus: 'both', db: true },
  { name: 'Advanced Fat Loss', weeks: 6, level: 'Advanced', focus: 'fat' },
  { name: 'Push-Pull Strength', weeks: 10, level: 'Advanced', focus: 'strength', db: true },
  // bodyweight plus dumbbells
  { name: 'Dumbbell Fat Burn', weeks: 4, level: 'Beginner', focus: 'fat', db: true },
  { name: 'Beginner Dumbbell Strength', weeks: 6, level: 'Beginner', focus: 'strength', db: true },
  { name: 'Sculpt & Burn', weeks: 6, level: 'Intermediate', focus: 'both', db: true },
  { name: 'Dumbbell HIIT', weeks: 4, level: 'Intermediate', focus: 'fat', db: true },
  { name: 'Dumbbell Full Body', weeks: 6, level: 'Intermediate', focus: 'strength', db: true },
  { name: 'Arms & Shoulders Builder', weeks: 6, level: 'Intermediate', focus: 'strength', db: true },
  { name: 'Dumbbell Shred', weeks: 6, level: 'Advanced', focus: 'fat', db: true },
  { name: 'Power & Conditioning', weeks: 8, level: 'Advanced', focus: 'both', db: true },
];

// card colours by focus: top-left tint, bottom-right shade, outline
export const FOCUS_TINT: Record<Focus, [string, string, string, string]> = {
  strength: ['#7A3414', '#1A0E09', 'rgba(255,140,90,0.32)', '#FF8A5C'],
  fat: ['#3E2275', '#120C22', 'rgba(170,130,255,0.32)', '#B08CFF'],
  both: ['#1A5A34', '#0A1A10', 'rgba(110,230,150,0.32)', '#6EE69A'],
};

import { quickEst } from './data';
import { BW_DAYS } from './bodyweight';

// ---- the week-by-week schedule, built from the exercise library ----
// Each session is one round of four moves, done for a number of rounds; rounds go up as the weeks go on.

const BW = { // bodyweight moves for the dumbbell plans' bodyweight slots: only the bodyweight plan moves
  upper: ['Push Up', 'Shadow Boxing', 'Standing Cross-Body Boxing Punches', 'Push Up with Knee Tuck', 'Crab Toe Touches', 'Explosive Push Ups'],
  lower: ['Bodyweight Squat', 'Forward Lunge', 'Step-Ups', 'Low-Impact Step-Back with Arm Opens', 'Prisoner Squat with Alternating Knee Raise', 'Standing Kick (Straight Leg Kicks)', 'Inner Thigh Heel Tap', 'Low-Impact Step-Back with Overhead Arm Raises', 'Jump Squats'],
  core: ['Front Plank', 'Crunches', 'Bicycle Crunches', 'Bodyweight Russian Twist', 'Flutter Kicks', 'Standing Oblique Crunch', 'Standing Side Knee Crunch', 'Standing Cross Knee Crunch', 'Standing Diagonal Arm Swing (Woodchop)', 'Standing Overhead Side Reach', 'Side Bend'],
  cardio: ['Jumping Jack', 'High-Knees Running', 'Spot Running', 'Butt Kicks', 'Lateral Step Tap', 'Standing Alternating Knee Raises', 'Standing Knee Raise with Under-Knee Clap', 'Alternating Overhead Knee Drive', 'Mountain Climber', 'Half Burpees', 'Burpee'],
};
const DB = {
  upper: ['Dumbbell Row', 'Standing Dumbbell Overhead Press', 'Floor Press', 'Dumbbell Curl', 'Dumbbell Lateral Raise', 'Bent Over Two-Dumbbell Row Palms In', 'Dumbbell Tricep Kickback', 'Dumbbell Hammer Curl', 'Dumbbell Rear Delt Fly', 'Standing Alternating Dumbbell Press', 'Dumbbell Upright Row', 'Dumbbell Front Raise', 'Close-Grip Push-Up off a Dumbbell', 'Cuban Press', 'Z Press'],
  lower: ['Dumbbell Goblet Squat', 'Dumbbell Deadlift', 'Dumbbell Reverse Lunge', 'Stiff-Legged Dumbbell Deadlift', 'Dumbbell Sumo Squat', 'Dumbbell Goblet Split Squat', 'Dumbbell Front Squat', 'Dumbbell Lateral Lunge', 'Kickstand Dumbbell Romanian Deadlift', 'Dumbbell Alternating Forward Lunge', 'Dumbbell Goblet Alternating Curtsy Lunge', 'Single-Leg Standing Calf Raise', 'Hamstring Curl'],
  core: ['Dumbbell Russian Twist', 'Dumbbell Side Bend', 'Dead Bug (Weighted)', 'Dumbbell Situp', 'Dumbbell Side Plank', 'Dumbbell Windmill'],
  cardio: ['Dumbbell Swing', 'Dumbbell Thruster', 'Dumbbell Push Press', 'Dumbbell High Pull', 'Single-Arm DB Snatch'],
};
// moves held back from beginner plans
const HARD = new Set(['Explosive Push Ups', 'Push Up with Knee Tuck', 'Crab Toe Touches', 'Pike Push-Up', 'Cossack Squat', 'Single Legged Romanian Deadlifts', 'V-Up', 'Lying Leg Raise, straight legs', 'Jump Squats', 'Pogo Hops', 'Burpee', 'Close-Grip Push-Up', 'Dumbbell Cossack Squat', 'Single-Arm DB Snatch', 'Cuban Press', 'Z Press', 'Dumbbell Windmill']);

type Slot = 'upper' | 'lower' | 'core' | 'cardio';
const DAYS: Record<Focus, { name: string; slots: Slot[] }[]> = {
  strength: [
    { name: 'Full body', slots: ['lower', 'upper', 'lower', 'core'] },
    { name: 'Upper body', slots: ['upper', 'upper', 'upper', 'core'] },
    { name: 'Lower body', slots: ['lower', 'lower', 'lower', 'core'] },
    { name: 'Full body', slots: ['upper', 'lower', 'upper', 'lower'] },
  ],
  fat: [
    { name: 'HIIT', slots: ['cardio', 'lower', 'cardio', 'core'] },
    { name: 'Full body burn', slots: ['cardio', 'upper', 'lower', 'cardio'] },
    { name: 'Cardio and core', slots: ['cardio', 'core', 'cardio', 'core'] },
    { name: 'HIIT', slots: ['cardio', 'lower', 'cardio', 'upper'] },
  ],
  both: [
    { name: 'Strength and cardio', slots: ['lower', 'cardio', 'upper', 'core'] },
    { name: 'Upper and core', slots: ['upper', 'cardio', 'upper', 'core'] },
    { name: 'Lower and cardio', slots: ['lower', 'cardio', 'lower', 'core'] },
    { name: 'Full body', slots: ['cardio', 'upper', 'lower', 'cardio'] },
  ],
};
// Each session is one round of moves, repeated (with rests) until it burns that day's calories or reaches
// the level's time cap; the rounds are worked out from your weight. One day a week is a brisk walk instead, sized the same way.
// s: seconds of work per move, re: rest after each move, rr: rest between rounds (seconds); cap: the most minutes it may take
export type Session = { key: string; week: number; day: number; name: string; ex: string[]; s: number; n: number; kcal: number; walk?: number; re?: number; rr?: number; cap?: number };

// Calories to burn each day, week by week (beginners train 3 days, intermediate 4, advanced 5, one of them a
// walk), plus one more workout day a week at the level's usual target for that week. Plans longer than 8 weeks
// stay at the week-8 targets after that.
const BASE: Record<Level, number[][]> = {
  Beginner: [[100, 100, 100], [125, 125, 125], [150, 150, 150], [175, 175, 175], [200, 200, 200], [225, 225, 225], [250, 250, 250], [275, 275, 275]],
  Intermediate: [[300, 250, 300, 300], [300, 275, 300, 325], [325, 275, 325, 325], [325, 300, 325, 350], [350, 300, 350, 350], [350, 325, 350, 375], [375, 325, 375, 400], [400, 350, 400, 425]],
  Advanced: [[400, 400, 350, 400, 450], [425, 425, 350, 425, 475], [450, 450, 375, 450, 500], [475, 475, 375, 475, 525], [500, 500, 400, 500, 550], [525, 525, 400, 525, 575], [550, 550, 425, 550, 600], [575, 575, 450, 575, 625]],
};
export const TARGETS = Object.fromEntries(Object.entries(BASE).map(([l, weeks]) => [l, weeks.map((t) => [...t, t[0]])])) as Record<Level, number[][]>;
// which day of the week is the walk: the lighter day in each table
const WALK_DAY: Record<Level, number> = { Beginner: 1, Intermediate: 1, Advanced: 2 };
// How each level trains, in two-week blocks: moves per round, seconds of work, rest after each move, rest
// between rounds, and the longest a session may run (minutes).
const SHAPE: Record<Level, { moves: number[]; work: number; re: number; rr: number; cap: number[] }> = {
  Beginner: { moves: [4, 4, 5, 5], work: 30, re: 30, rr: 120, cap: [25, 35, 45, 50] },
  Intermediate: { moves: [5, 5, 6, 6], work: 40, re: 20, rr: 90, cap: [45, 50, 55, 60] },
  Advanced: { moves: [6, 7, 7, 8], work: 45, re: 15, rr: 60, cap: [60, 65, 70, 75] },
};
// a session's length in seconds: the work, the rests between moves, and the rests between rounds
// rest still burns a little: an easy recovery pace
export const REST_MET = 2;
const restKcal = (secs: number, kg: number) => (REST_MET * 3.5 * kg) / 200 * (secs / 60);
export const sessSecs = (nMoves: number, n: number, work: number, re: number, rr: number) => n * (nMoves * work + (nMoves - 1) * re) + Math.max(0, n - 1) * rr;
const WALK_MET = 4.3; // a brisk walk
export const walkMinutes = (kcal: number, kg: number) => Math.max(10, Math.round(kcal / ((WALK_MET * 3.5 * kg) / 200)));

const hash = (t: string) => [...t].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

// your own plan: no weeks, just your days; each repeats its round (40s on, 20s rest, 60s between rounds)
// until it burns your session goal, for an hour at most
export const OWN = { work: 40, re: 20, rr: 60, cap: 60 };
function ownDays(p: CuratedPlan, kg: number): Session[][] {
  const kcal = p.kcal || 100;
  return [p.mine!.map((ex, i) => {
    const per = Math.max(1, quickEst({ ex, s: OWN.work, n: 1 }, kg).kcal + restKcal((ex.length - 1) * OWN.re + OWN.rr, kg));
    let n = Math.max(1, Math.ceil(kcal / per));
    while (n > 1 && sessSecs(ex.length, n, OWN.work, OWN.re, OWN.rr) > OWN.cap * 60) n--;
    return { key: `0-${i}`, week: 1, day: i + 1, name: 'Day ' + (i + 1), ex: [...ex], s: OWN.work, n, kcal, re: OWN.re, rr: OWN.rr, cap: OWN.cap };
  })];
}

export function schedule(p: CuratedPlan, kg = 70): Session[][] {
  if (p.mine) return ownDays(p, kg);
  const lvl = p.level, beginner = lvl === 'Beginner', adv = lvl === 'Advanced';
  const shape = SHAPE[lvl], s = shape.work;
  // the moves for each slot: beginners skip the hard ones; advanced plans lead with them
  const pool = (slot: Slot, j: number) => {
    const src = p.db && j % 2 === 0 ? DB[slot] : BW[slot];
    const list = beginner ? src.filter((e) => !HARD.has(e)) : adv ? [...src.filter((e) => HARD.has(e)), ...src.filter((e) => !HARD.has(e))] : src;
    return list.length ? list : BW[slot];
  };
  let seed = hash(p.name);
  const out: Session[][] = [];
  for (let w = 0; w < p.weeks; w++) {
    const t = TARGETS[lvl][Math.min(w, 7)];
    const week: Session[] = [];
    let k = 0; // workout days so far this week
    t.forEach((kcal, d) => {
      if (d === WALK_DAY[lvl]) {
        week.push({ key: `${w}-${d}`, week: w + 1, day: d + 1, name: 'Brisk walk', ex: [], s: 0, n: 0, kcal, walk: walkMinutes(kcal, kg) });
        return;
      }
      const block = Math.min(3, Math.floor(w / 2)); // weeks 1-2, 3-4, 5-6, 7-8 (and on)
      const cap = shape.cap[block];
      const set = !p.db ? BW_DAYS[p.name] : undefined; // a bodyweight plan's own days
      let ex: string[], name: string;
      if (set) {
        const list = set[k % set.length];
        ex = list.slice(0, Math.min(shape.moves[block], list.length));
        name = 'Day ' + 'ABCDE'[k % set.length];
      } else {
      const day = DAYS[p.focus][k % 4];
      const used = new Set<string>();
      const moves = shape.moves[block];
      const slots = Array.from({ length: moves }, (_, j) => day.slots[j % day.slots.length]);
      name = day.name;
      ex = slots.map((slot, j) => {
        const list = pool(slot, j);
        // advanced plans pick from the front (the hard moves) more often
        let i = adv ? (seed + w + d * 3 + j * 5) % Math.min(list.length, 6) : (seed + w * 3 + d * 5 + j * 7) % list.length;
        while (used.has(list[i])) i = (i + 1) % list.length;
        used.add(list[i]);
        return list[i];
      });
      }
      const moves = ex.length;
      // rounds: enough to burn the day's calories for your weight, but never longer than the level's cap
      const per = Math.max(1, quickEst({ ex, s, n: 1 }, kg).kcal + restKcal((moves - 1) * shape.re + shape.rr, kg));
      let n = Math.max(1, Math.ceil(kcal / per));
      while (n > 1 && sessSecs(moves, n, s, shape.re, shape.rr) > cap * 60) n--;
      week.push({ key: `${w}-${d}`, week: w + 1, day: d + 1, name, ex, s, n, kcal, re: shape.re, rr: shape.rr, cap });
      k++;
    });
    seed = (seed * 13 + 11) >>> 0;
    out.push(week);
  }
  return out;
}

// how long a session takes and what it burns (a walk: its minutes and target)
export function sessEst(x: Session, kg: number) {
  if (x.walk) return { mins: x.walk, kcal: x.kcal };
  const e = quickEst({ ex: x.ex, s: x.s, n: x.n }, kg);
  const rest = x.n * (x.ex.length - 1) * (x.re || 0) + Math.max(0, x.n - 1) * (x.rr || 0);
  return { mins: Math.max(1, Math.round(sessSecs(x.ex.length, x.n, x.s, x.re || 0, x.rr || 0) / 60)), kcal: Math.round(e.kcal + restKcal(rest, kg)) };
}

// Only the first plan is free; the rest come with Revybe Pro.
export const FREE_PLAN = 'Beginner Fat Loss';
export const planLocked = (p: CuratedPlan, pro: boolean) => !pro && !p.mine && p.name !== FREE_PLAN;
