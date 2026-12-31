// Curated plans shown on the home screen. Each is for fat loss, strength, or both, and the card's colour
// and icon follow that focus. Their workouts aren't attached yet.

export type Focus = 'fat' | 'strength' | 'both';
export type Level = 'Beginner' | 'Intermediate' | 'Advanced';
export type CuratedPlan = { name: string; weeks: number; level: Level; focus: Focus; db?: boolean }; // db: needs dumbbells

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

// ---- the week-by-week schedule, built from the exercise library ----
// Each session is one round of four moves, done for a number of rounds; rounds go up as the weeks go on.

const BW = {
  upper: ['Push Up', 'Bodyweight Knee Push Ups', 'Wide Push-Ups', 'Close-Grip Push-Up', 'Prone Y-T Raises', 'Supermans', 'Pike Push-Up', 'Hand Plank', 'Shadow Boxing'],
  lower: ['Bodyweight Squat', 'Forward Lunge', 'Glute Bridge', 'Bodyweight Reverse Lunge', 'Good Mornings', 'Bodyweight Alternating Lateral Lunge', 'Single Leg Glute Bridge', 'Squat to Calf Raise', 'Bodyweight Deadlift', 'Split Squat Isometric Hold', 'Fire Hydrants', 'Cossack Squat', 'Single Legged Romanian Deadlifts', 'Quadruped Bent-Knee Hip Extension'],
  core: ['Front Plank', 'Dead Bug', 'Crunches', 'Bicycle Crunches', 'Bird Dog', 'Reverse Crunch', 'Elbow Side Plank', 'Sit-Up', 'Bodyweight Russian Twist', 'Lying Leg Raise, straight legs', 'V-Up'],
  cardio: ['Jumping Jack', 'High-Knees Running', 'Mountain Climber', 'Squat Thrusts', 'Jump Rope', 'Bear Crawl', 'Jump Squats', 'Pogo Hops', 'Burpee'],
};
const DB = {
  upper: ['Dumbbell Row', 'Standing Dumbbell Overhead Press', 'Floor Press', 'Dumbbell Curl', 'Dumbbell Lateral Raise', 'Bent Over Two-Dumbbell Row Palms In', 'Dumbbell Tricep Kickback', 'Dumbbell Hammer Curl', 'Dumbbell Rear Delt Fly', 'Standing Alternating Dumbbell Press', 'Dumbbell Upright Row', 'Dumbbell Front Raise', 'Close-Grip Push-Up off a Dumbbell', 'Cuban Press', 'Z Press'],
  lower: ['Dumbbell Goblet Squat', 'Dumbbell Deadlift', 'Dumbbell Reverse Lunge', 'Stiff-Legged Dumbbell Deadlift', 'Dumbbell Sumo Squat', 'Dumbbell Goblet Split Squat', 'Dumbbell Front Squat', 'Dumbbell Lateral Lunge', 'Kickstand Dumbbell Romanian Deadlift', 'Dumbbell Alternating Forward Lunge', 'Dumbbell Goblet Alternating Curtsy Lunge', 'Single-Leg Standing Calf Raise', 'Hamstring Curl'],
  core: ['Dumbbell Russian Twist', 'Dumbbell Side Bend', 'Dead Bug (Weighted)', 'Dumbbell Situp', 'Dumbbell Side Plank', 'Dumbbell Windmill'],
  cardio: ['Dumbbell Swing', 'Dumbbell Thruster', 'Dumbbell Push Press', 'Dumbbell High Pull', 'Single-Arm DB Snatch'],
};
// moves held back from beginner plans
const HARD = new Set(['Pike Push-Up', 'Cossack Squat', 'Single Legged Romanian Deadlifts', 'V-Up', 'Lying Leg Raise, straight legs', 'Jump Squats', 'Pogo Hops', 'Burpee', 'Close-Grip Push-Up', 'Dumbbell Cossack Squat', 'Single-Arm DB Snatch', 'Cuban Press', 'Z Press', 'Dumbbell Windmill']);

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
// Each session is one round of four moves, repeated until it burns that day's calories; the rounds are
// worked out from your weight. One day a week is a brisk walk instead, sized the same way.
export type Session = { key: string; week: number; day: number; name: string; ex: string[]; s: number; n: number; kcal: number; walk?: number };

// Calories to burn each day, week by week (beginners train 3 days, intermediate 4, advanced 5). Plans longer
// than 8 weeks stay at the week-8 targets after that.
export const TARGETS: Record<Level, number[][]> = {
  Beginner: [[100, 100, 100], [125, 125, 125], [150, 150, 150], [175, 175, 175], [200, 200, 200], [225, 225, 225], [250, 250, 250], [275, 275, 275]],
  Intermediate: [[300, 250, 300, 300], [300, 275, 300, 325], [325, 275, 325, 325], [325, 300, 325, 350], [350, 300, 350, 350], [350, 325, 350, 375], [375, 325, 375, 400], [400, 350, 400, 425]],
  Advanced: [[400, 400, 350, 400, 450], [425, 425, 350, 425, 475], [450, 450, 375, 450, 500], [475, 475, 375, 475, 525], [500, 500, 400, 500, 550], [525, 525, 400, 525, 575], [550, 550, 425, 550, 600], [575, 575, 450, 575, 625]],
};
// which day of the week is the walk: the lighter day in each table
const WALK_DAY: Record<Level, number> = { Beginner: 1, Intermediate: 1, Advanced: 2 };
const SECS: Record<Level, number> = { Beginner: 30, Intermediate: 40, Advanced: 45 }; // seconds per move
const WALK_MET = 4.3; // a brisk walk
export const walkMinutes = (kcal: number, kg: number) => Math.max(10, Math.round(kcal / ((WALK_MET * 3.5 * kg) / 200)));

const hash = (t: string) => [...t].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

export function schedule(p: CuratedPlan, kg = 70): Session[][] {
  const lvl = p.level, beginner = lvl === 'Beginner', adv = lvl === 'Advanced';
  const s = SECS[lvl];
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
      const day = DAYS[p.focus][k % 4];
      const used = new Set<string>();
      const ex = day.slots.map((slot, j) => {
        const list = pool(slot, j);
        // advanced plans pick from the front (the hard moves) more often
        let i = adv ? (seed + w + d * 3 + j * 5) % Math.min(list.length, 6) : (seed + w * 3 + d * 5 + j * 7) % list.length;
        while (used.has(list[i])) i = (i + 1) % list.length;
        used.add(list[i]);
        return list[i];
      });
      const per = Math.max(1, quickEst({ ex, s, n: 1 }, kg).kcal); // calories in one round, for your weight
      week.push({ key: `${w}-${d}`, week: w + 1, day: d + 1, name: day.name, ex, s, n: Math.max(2, Math.ceil(kcal / per)), kcal });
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
  return { mins: Math.max(1, Math.round(e.secs / 60)), kcal: e.kcal };
}

// Only the first plan is free; the rest come with Revybe Pro.
export const FREE_PLAN = 'Beginner Fat Loss';
export const planLocked = (p: CuratedPlan, pro: boolean) => !pro && p.name !== FREE_PLAN;
