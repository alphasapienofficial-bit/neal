// Exercise library and curated plans. [name, body part, equipment, type]: "c" cardio in minutes, "t" timed hold in seconds,
// "n" a cardio drill done for time. Bodyweight moves log reps only; everything else logs weight and reps.
import { Curated, Exercise, Kind } from './types';

const REPS_ONLY = new Set(['Burpees', 'Ab Wheel Rollout']);
const TIMED = new Set(['Battle Ropes']);

export const LIB: Exercise[] = [
  ["Barbell Bench Press","Chest","Barbell",""],["Incline Barbell Bench Press","Chest","Barbell",""],["Decline Bench Press","Chest","Barbell",""],
  ["Dumbbell Bench Press","Chest","Dumbbell",""],["Incline Dumbbell Press","Chest","Dumbbell",""],["Dumbbell Flyes","Chest","Dumbbell",""],["Dumbbell Pullover","Chest","Dumbbell",""],
  ["Chest Press Machine","Chest","Machine",""],["Pec Deck Fly","Chest","Machine",""],["Smith Machine Bench Press","Chest","Machine",""],
  ["Cable Crossover","Chest","Cable",""],["Low-to-High Cable Fly","Chest","Cable",""],["Push-Ups","Chest","Bodyweight",""],["Chest Dips","Chest","Bodyweight",""],
  ["Deadlift","Back","Barbell",""],["Barbell Row","Back","Barbell",""],["T-Bar Row","Back","Barbell",""],["One-Arm Dumbbell Row","Back","Dumbbell",""],["Dumbbell Shrugs","Back","Dumbbell",""],
  ["Lat Pulldown","Back","Machine",""],["Assisted Pull-Up Machine","Back","Machine",""],["Seated Row Machine","Back","Machine",""],["Seated Cable Row","Back","Cable",""],
  ["Straight-Arm Pulldown","Back","Cable",""],["Pull-Ups","Back","Bodyweight",""],["Chin-Ups","Back","Bodyweight",""],["Back Extension","Back","Machine",""],
  ["Overhead Barbell Press","Shoulders","Barbell",""],["Upright Row","Shoulders","Barbell",""],["Dumbbell Shoulder Press","Shoulders","Dumbbell",""],["Arnold Press","Shoulders","Dumbbell",""],
  ["Lateral Raises","Shoulders","Dumbbell",""],["Front Raises","Shoulders","Dumbbell",""],["Rear Delt Fly","Shoulders","Dumbbell",""],["Shoulder Press Machine","Shoulders","Machine",""],
  ["Reverse Pec Deck","Shoulders","Machine",""],["Face Pulls","Shoulders","Cable",""],["Cable Lateral Raise","Shoulders","Cable",""],
  ["Barbell Curl","Biceps","Barbell",""],["EZ-Bar Preacher Curl","Biceps","Barbell",""],["Dumbbell Bicep Curl","Biceps","Dumbbell",""],["Hammer Curls","Biceps","Dumbbell",""],
  ["Concentration Curl","Biceps","Dumbbell",""],["Incline Dumbbell Curl","Biceps","Dumbbell",""],["Preacher Curl Machine","Biceps","Machine",""],["Cable Curl","Biceps","Cable",""],["Rope Hammer Curl","Biceps","Cable",""],
  ["Skull Crushers","Triceps","Barbell",""],["Close-Grip Bench Press","Triceps","Barbell",""],["Overhead Tricep Extension","Triceps","Dumbbell",""],["Tricep Kickbacks","Triceps","Dumbbell",""],
  ["Tricep Pushdown","Triceps","Cable",""],["Overhead Cable Extension","Triceps","Cable",""],["Tricep Dip Machine","Triceps","Machine",""],["Bench Dips","Triceps","Bodyweight",""],
  ["Wrist Curls","Forearms","Dumbbell",""],["Reverse Curls","Forearms","Barbell",""],["Farmer's Walk","Forearms","Dumbbell","t"],["Dead Hang","Forearms","Bodyweight","t"],
  ["Barbell Back Squat","Legs","Barbell",""],["Front Squat","Legs","Barbell",""],["Romanian Deadlift","Legs","Barbell",""],["Goblet Squat","Legs","Dumbbell",""],
  ["Dumbbell Lunges","Legs","Dumbbell",""],["Bulgarian Split Squat","Legs","Dumbbell",""],["Step-Ups","Legs","Dumbbell",""],["Leg Press","Legs","Machine",""],
  ["Leg Extension","Legs","Machine",""],["Lying Leg Curl","Legs","Machine",""],["Seated Leg Curl","Legs","Machine",""],["Hack Squat","Legs","Machine",""],
  ["Standing Calf Raise","Legs","Machine",""],["Seated Calf Raise","Legs","Machine",""],
  ["Barbell Hip Thrust","Glutes","Barbell",""],["Cable Kickback","Glutes","Cable",""],["Hip Abduction Machine","Glutes","Machine",""],["Glute Bridge","Glutes","Bodyweight",""],
  ["Plank","Core","Bodyweight","t"],["Side Plank","Core","Bodyweight","t"],["Hanging Leg Raise","Core","Bodyweight",""],["Cable Crunch","Core","Cable",""],
  ["Ab Crunch Machine","Core","Machine",""],["Russian Twists","Core","Dumbbell",""],["Ab Wheel Rollout","Core","Other",""],
  ["Treadmill Run","Cardio","Machine","c"],["Incline Treadmill Walk","Cardio","Machine","c"],["Stationary Bike","Cardio","Machine","c"],["Elliptical","Cardio","Machine","c"],
  ["Rowing Machine","Cardio","Machine","c"],["Stair Climber","Cardio","Machine","c"],["Skipping Rope","Cardio","Other","c"],["Battle Ropes","Cardio","Other","c"],
  ["Kettlebell Swing","Full Body","Kettlebell",""],["Dumbbell Thrusters","Full Body","Dumbbell",""],["Clean and Press","Full Body","Barbell",""],
  ["Free Squats","Legs","Bodyweight",""],["Alternating Hammer Curls","Biceps","Dumbbell",""],["Dumbbell Lunges (Bodyweight)","Legs","Bodyweight",""],
  ["Spot Run","Cardio","Bodyweight","n"],["March in Place","Cardio","Bodyweight","n"],["High Knees","Cardio","Bodyweight","n"],["High Knees Claps","Cardio","Bodyweight","n"],
  ["Jumping Jacks","Cardio","Bodyweight","n"],["Punches","Cardio","Bodyweight","n"],["Burpees","Cardio","Bodyweight","n"],["Mountain Climbers","Cardio","Bodyweight","n"],
  ["Butt Kicks","Cardio","Bodyweight","n"],["Skaters","Cardio","Bodyweight","n"],["Brisk Walk","Cardio","Other","c"],["Outdoor Run","Cardio","Other","c"],["Cycling","Cardio","Other","c"]
].map(([name, part, eq, ty]) => ({ name, part, eq, kind: kindFor(name, eq, ty) }) as Exercise);

// What each exercise logs. Plank: time. Bench press: weight and reps. Push-ups: reps only.
function kindFor(name: string, eq: string, ty: string): Kind {
  if (REPS_ONLY.has(name)) return 'b';
  if (TIMED.has(name)) return 't';
  if (ty === 'c') return 'c';
  if (ty === 't' || ty === 'n') return 't';
  return eq === 'Bodyweight' ? 'b' : 'r';
}

export const BY_NAME: Record<string, Exercise> = Object.fromEntries(LIB.map((x) => [x.name, x]));
export const PARTS = ['All', 'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Forearms', 'Legs', 'Glutes', 'Core', 'Full Body'];
// each muscle group's colour, for exercise cards and the library's group list
export const PART_TINT: Record<string, string> = { Chest: '#F87171', Back: '#60A5FA', Legs: '#34D399', Glutes: '#F472B6', Shoulders: '#FBBF24', Biceps: '#A78BFA', Triceps: '#C084FC', Forearms: '#818CF8', Core: '#FB923C', Cardio: '#22D3EE', 'Full Body': '#E879F9', Yours: '#F5C04A' };
export const KIND_TXT = { r: 'Weight & reps', b: 'Reps', t: 'Time', c: 'Cardio' } as const;
// your own exercises, by name: the muscle group you picked and what they log (kept in step with gym.mine by the store)
const CUSTOM: Record<string, { part?: string; kind: Kind }> = {};
export const registerMine = (mine: { name: string; kind: Kind; part?: string }[] = []) => { mine.forEach((x) => { CUSTOM[x.name] = { part: x.part, kind: x.kind }; }); };
export const partOf = (name: string) => BY_NAME[name]?.part || CUSTOM[name]?.part || 'Custom';
export const kindOf = (name: string) => BY_NAME[name]?.kind || CUSTOM[name]?.kind || 'r';

export const CURATED: Curated[] = [
  {id:"ppl", name:"Push Pull Legs", tag:"3 days", blurb:"Push muscles, pull muscles, then legs.", days:[
    ["Push", ["Barbell Bench Press","Incline Dumbbell Press","Dumbbell Shoulder Press","Lateral Raises","Tricep Pushdown","Overhead Tricep Extension"]],
    ["Pull", ["Lat Pulldown","Barbell Row","Seated Cable Row","Face Pulls","Barbell Curl","Hammer Curls"]],
    ["Legs", ["Barbell Back Squat","Romanian Deadlift","Leg Press","Lying Leg Curl","Leg Extension","Standing Calf Raise"]]]},
  {id:"bro", name:"Bro split", tag:"5 days", blurb:"One muscle group each day.", days:[
    ["Chest", ["Barbell Bench Press","Incline Dumbbell Press","Pec Deck Fly","Cable Crossover","Chest Dips"]],
    ["Back", ["Deadlift","Lat Pulldown","Barbell Row","Seated Cable Row","Straight-Arm Pulldown"]],
    ["Shoulders", ["Overhead Barbell Press","Lateral Raises","Rear Delt Fly","Face Pulls","Dumbbell Shrugs"]],
    ["Arms", ["Barbell Curl","Skull Crushers","Hammer Curls","Tricep Pushdown","Cable Curl","Overhead Cable Extension"]],
    ["Legs", ["Barbell Back Squat","Leg Press","Romanian Deadlift","Leg Extension","Seated Leg Curl","Standing Calf Raise"]]]},
  {id:"full", name:"Full body", tag:"3 days", blurb:"Whole body every session.", days:[
    ["Full body A", ["Barbell Back Squat","Barbell Bench Press","Barbell Row","Dumbbell Shoulder Press","Plank"]],
    ["Full body B", ["Deadlift","Incline Dumbbell Press","Lat Pulldown","Dumbbell Lunges","Hanging Leg Raise"]],
    ["Full body C", ["Goblet Squat","Dumbbell Bench Press","Seated Cable Row","Arnold Press","Barbell Hip Thrust","Russian Twists"]]]},
  {id:"ul", name:"Upper / Lower", tag:"4 days", blurb:"Upper body and lower body, twice a week.", days:[
    ["Upper A", ["Barbell Bench Press","Barbell Row","Overhead Barbell Press","Lat Pulldown","Barbell Curl","Tricep Pushdown"]],
    ["Lower A", ["Barbell Back Squat","Romanian Deadlift","Leg Press","Lying Leg Curl","Standing Calf Raise"]],
    ["Upper B", ["Incline Dumbbell Press","One-Arm Dumbbell Row","Arnold Press","Pull-Ups","Hammer Curls","Skull Crushers"]],
    ["Lower B", ["Deadlift","Bulgarian Split Squat","Hack Squat","Seated Leg Curl","Seated Calf Raise","Ab Wheel Rollout"]]]},
];
