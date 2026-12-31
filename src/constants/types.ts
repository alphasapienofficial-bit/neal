// Shapes of everything Revybe keeps on the phone.

/* ---------- habits and to-dos ---------- */
// A to-do is a habit whose repeat is 'once'. Repeats: '1d', '2d', '7d', '1m', '1y'.
export type Habit = {
  id: string;
  name: string;
  kind: string; // h habit, p pills, w plants, v vaccine
  time: string; // 'HH:MM' or '' for any time
  part?: string; // morning, afternoon, evening, night or any: its routine on Home
  rep: string;
  next: string; // date key of the next time it is due
  log: Record<string, number | boolean>;
  goal?: number; // ticks a day, for habits done several times
  undo?: string;
};
export type DayCount = { d: number; n: number };
export type HabitsData = {
  v: 3;
  habits: Habit[];
  days: Record<string, DayCount>;
  snooze: Record<string, number>;
};

/* ---------- focus timer ---------- */
export type FocusMode = 'focus' | 'short' | 'long';
export type FocusData = {
  mode: FocusMode;
  focus: number; // minutes
  left: number; // seconds left while paused
  end: number; // when it ends while running, else 0
  ask: boolean; // a finished focus is waiting for the break question
  day: { d: string; n: number; min: number };
  hist?: Record<string, { n: number; min: number }>; // finished focus sessions per day
  round?: number; // pomodoros finished in this set of four
  longMin?: number; // long break length, 15 to 30
  shortMin?: number; // short break length
  log?: Record<string, { t: string; m: number }[]>; // each focus session per day: its task and minutes
};

/* ---------- workouts ---------- */
export type Kind = 'r' | 'b' | 't' | 'c'; // r weight and reps, b reps only (bodyweight), t timed hold, c cardio minutes
export type Exercise = { name: string; part: string; eq: string; kind: Kind };
export type PlanItem = { name: string; kind: Kind; part?: string }; // part: the muscle group, for your own exercises
export type PlanDay = { name: string; items: PlanItem[] };
export type Plan = { id: string; name: string; src: string | null; next: number; days: PlanDay[] };
export type Equip = 'none' | 'db' | 'bb' | 'gym';
export type Goal = 'fat' | 'muscle' | 'fit';
export type Curated = { id: string; eq: Equip; goals: Goal[]; name: string; tag: string; blurb: string; days: [string, string[]][] };
export type SetEntry = { w: number; r: number; d: string }; // weight kg, reps or seconds, date key
export type ExRecord = { last?: SetEntry; best?: SetEntry; log?: SetEntry[] };
export type Session = { t: number; d: string; label: string; plan: string; dur: number; sets: number; vol: number; ex: number; kcal: number; part?: boolean }; // part: left unfinished
export type BurnEntry = { n: string; k: number; t: number; src?: string }; // src: the workout ('s'+time) or walk ('w'+time) it came from
// The workout in progress today. Only this decides which exercise cards show sets or a tick, so a new
// workout always starts clean. It is dropped when the workout is finished or the day changes.
export type Live = { quick?: boolean; pid?: string; day?: number; d: string; t0: number; clock: number; end?: number; pausedAt?: number; pausedMs?: number; sets: Record<string, SetEntry[]>; done: string[] }; // end: time of the last logged set
export type GymData = {
  plans: Plan[];
  active: string | null;
  quick: PlanItem[];
  ex: Record<string, ExRecord>;
  done: Record<string, string[]>;
  hist: Session[];
  burn: Record<string, BurnEntry[]>;
  live: Live | null;
  mine?: PlanItem[]; // your own exercises (up to 20), reusable in any plan or workout
  steps?: Record<string, number>; // steps logged by hand, by day
  stepGoal?: number;
  walks?: { t: number; d: string; km: number; sec: number; steps: number; kcal: number; kind?: 'walk' | 'run' }[]; // finished walks (last 60)
  rounds?: import('../rounds/data').RoundsData; // the Rounds workout: settings and each day's finished rounds
};

/* ---------- food ---------- */
// breakfast, lunch, dinner, pre, post, or the id of a meal you added (see FoodData.extra).
export type Meal = string;
export type FoodEntry = { f?: string; m?: string; q: number }; // f: database food, m: your own food
export type MyFood = { id: string; n: string; k: number };
export type FoodData = { log: Record<string, Record<Meal, FoodEntry[]>>; mine: MyFood[]; extra: { id: string; n: string }[]; diet?: 'indian' | 'chinese' | 'english' | 'american' | 'continental' | 'european'; quick: Record<string, Record<string, number>> }; // quick: day -> meal -> kcal typed in
export type Profile = { weightKg?: number; heightCm?: number; age?: number; sex?: 'male' | 'female'; activity?: 'desk' | 'feet' | 'physical'; own?: number; goalKcal?: number; loseKg?: number; weeks?: number }; // goalKcal: calories to eat a day; loseKg in weeks: the weight-loss goal

/* ---------- recipes ---------- */
export type Recipe = {
  id: string;
  name: string;
  type: 'veg' | 'nonveg';
  meta?: string;
  ingredients: [string, string][]; // ['#', 'Heading'] starts a group
  steps: [string, string][];
  serve?: string;
  tips?: [string, string][];
  stats?: [string, string][];
  mine?: boolean;
};
export type MyRecipes = { add: Recipe[]; del: string[] };

/* ---------- mood ---------- */
// One check-in a day. m: 1 awful to 5 great, 0 when skipped.
export type MoodLog = Record<string, { m: number; t: number }>;

/* ---------- focus desk ---------- */
// Study: a vision board of photos and notes. Work: what you're doing, what it's for, and a checklist
// whose items can be tied to to-dos (task is the to-do's id).
export type BoardItem = { id: string; t: 'img' | 'note'; v: string }; // v: a data: image, or the note
export type CheckItem = { id: string; text: string; done: boolean; task?: string };
export type Desk = { view: 'study' | 'work'; what: string; why: string; list: CheckItem[]; studyFor?: string; workFor?: string; shape?: Shape };
export type Shape = 'circle' | 'square' | 'triangle';

/* ---------- sleep ---------- */
// One night per morning: the date you woke up -> bed and wake times ('HH:MM').
export type SleepLog = Record<string, { bed: string; wake: string }>;

/* ---------- meditation ---------- */
// Minutes and sessions per day (yyyy-mm-dd).
export type CalmLog = Record<string, { min: number; n: number; b?: number; bn?: number }>; // b: minutes of that spent on Breathe, bn: Breathe sessions

/* ---------- flash cards ---------- */
// A side holds text, a photo (a small data: image), or both.
export type CardSide = { t?: string; img?: string };
export type FlashCard = { id: string; front: CardSide; back: CardSide; at: number; subject?: string; chapter?: string };

/* ---------- quick notes ---------- */
export type NoteItem = { id: string; text: string; done: boolean };
export type Note = { id: string; kind: 'text' | 'list'; text: string; items: NoteItem[]; at: number };

/* ---------- app ---------- */
export type Prefs = { onboarded?: boolean; planDb?: boolean; plan?: { name: string; at: number; done: Record<string, string>; mine?: boolean }; myPlan?: { name: string; days: string[][] }; train?: { eq: Equip; goals: Goal[] }; pro: boolean; asked: boolean; sound: boolean; homeView?: 'stack' | 'grid'; weekShut?: boolean; sync?: { email: string; at: number; hash: string; name?: string }; theme?: 'violet' | 'obsidian'; mode?: 'dark' | 'light' | 'system'; focusSeen?: string; ess?: Record<string, Partial<Record<'workout' | 'meditate' | 'breathe' | 'focus', boolean>>> }; // ess: essential habits ticked or unticked by hand, by day
export type Tab = 'home' | 'habits' | 'todo' | 'study' | 'focus' | 'workout' | 'sleep' | 'meditate' | 'breathe' | 'food' | 'recipes' | 'steps' | 'settings';
