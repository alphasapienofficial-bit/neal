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
  ["Butt Kicks","Cardio","Bodyweight","n"],["Skaters","Cardio","Bodyweight","n"],["Brisk Walk","Cardio","Other","c"],["Outdoor Run","Cardio","Other","c"],["Cycling","Cardio","Other","c"],
  ["Bodyweight Lunge","Legs","Bodyweight",""],["Pike Push-Ups","Shoulders","Bodyweight",""],["Prone Y-T Raise","Back","Bodyweight",""],["Split Squat","Legs","Bodyweight",""],["Single-Leg Glute Bridge","Glutes","Bodyweight",""],["Bodyweight Calf Raise","Legs","Bodyweight",""],["Superman","Back","Bodyweight",""],["Tabata Squats","Cardio","Bodyweight","n"],["Wall Sit","Legs","Bodyweight","t"],["Crunches","Core","Bodyweight",""],["Chair Step-Ups","Legs","Bodyweight",""],["Chair Dips","Triceps","Bodyweight",""],["Push-Up with Rotation","Chest","Bodyweight",""],["Jog","Cardio","Other","c"],["Dumbbell Floor Press","Chest","Dumbbell",""],["Dumbbell Romanian Deadlift","Legs","Dumbbell",""],["Dumbbell Split Squat","Legs","Dumbbell",""],["Dumbbell Calf Raise","Legs","Dumbbell",""],["Dumbbell Swing","Full Body","Dumbbell",""],["Barbell Lunge","Legs","Barbell",""],["Cardio Session","Cardio","Other","c"]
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

// The ready-made plans: 7 for each kind of equipment, one per goal or mix of goals.
// eq: none (no equipment), db (dumbbells), bb (barbell), gym (full gym). goals: fat, muscle, fit.
export const CURATED: Curated[] = [
  {id:"bw-burn", eq:"none", goals:["fat"], name:"Bodyweight Burn", tag:"Circuit · 4 days", blurb:"4 rounds, 40 s on / 20 s off.", days:[
    ["Circuit", ["Free Squats", "Push-Ups", "Mountain Climbers", "Bodyweight Lunge", "High Knees"]]]},
  {id:"bw-builder", eq:"none", goals:["muscle"], name:"Bodyweight Builder", tag:"Upper/Lower · 4 days", blurb:"Upper 4×8–15, lower 4×10–20.", days:[
    ["Upper · 4×8–15", ["Push-Ups", "Pike Push-Ups", "Prone Y-T Raise"]],
    ["Lower · 4×10–20", ["Split Squat", "Single-Leg Glute Bridge", "Bodyweight Calf Raise"]]]},
  {id:"bw-basics", eq:"none", goals:["fit"], name:"Bodyweight Basics", tag:"Full Body · 3 days", blurb:"3×12, then a 3×30 s plank.", days:[
    ["Full body · 3×12", ["Free Squats", "Push-Ups", "Glute Bridge", "Superman", "Plank"]]]},
  {id:"bw-lean", eq:"none", goals:["fat", "muscle"], name:"Lean Bodyweight", tag:"Full Body · 4 days", blurb:"4×10–15, then a 4-minute Tabata.", days:[
    ["Full body · 4×10–15", ["Split Squat", "Push-Ups", "Single-Leg Glute Bridge", "Prone Y-T Raise", "Tabata Squats"]]]},
  {id:"bw-7min", eq:"none", goals:["fat", "fit"], name:"7-Minute Shred", tag:"Circuit · 4 days", blurb:"2–3 rounds, 30 s on / 10 s off, then a 20-minute brisk walk.", days:[
    ["Circuit · 30/10 s", ["Jumping Jacks", "Wall Sit", "Push-Ups", "Crunches", "Chair Step-Ups", "Free Squats", "Chair Dips", "Plank", "High Knees", "Bodyweight Lunge", "Push-Up with Rotation", "Side Plank", "Brisk Walk"]]]},
  {id:"bw-athletic", eq:"none", goals:["muscle", "fit"], name:"Athletic Bodyweight", tag:"Full Body · 3 days", blurb:"4×8–15, then a 15-minute jog.", days:[
    ["Full body · 4×8–15", ["Split Squat", "Push-Ups", "Pike Push-Ups", "Single-Leg Glute Bridge", "Jog"]]]},
  {id:"bw-total", eq:"none", goals:["fat", "muscle", "fit"], name:"Total Bodyweight", tag:"Hybrid · 4 days", blurb:"Upper and lower strength, then two circuit days.", days:[
    ["Upper · 4×8–15", ["Push-Ups", "Pike Push-Ups", "Prone Y-T Raise"]],
    ["Lower · 4×10–20", ["Split Squat", "Single-Leg Glute Bridge", "Bodyweight Calf Raise"]],
    ["Circuit 1 · 40/20 s", ["Free Squats", "Push-Ups", "Mountain Climbers", "Bodyweight Lunge", "High Knees"]],
    ["Circuit 2 · 40/20 s", ["Free Squats", "Push-Ups", "Mountain Climbers", "Bodyweight Lunge", "High Knees"]]]},
  {id:"db-burn", eq:"db", goals:["fat"], name:"Dumbbell Burn", tag:"Circuit · 4 days", blurb:"4 rounds of 12 reps each.", days:[
    ["Circuit · 4×12", ["Goblet Squat", "One-Arm Dumbbell Row", "Dumbbell Floor Press", "Dumbbell Romanian Deadlift", "Dumbbell Thrusters"]]]},
  {id:"db-builder", eq:"db", goals:["muscle"], name:"Dumbbell Builder", tag:"Upper/Lower · 4 days", blurb:"Main lifts 4×8–12, accessories 3×12–15.", days:[
    ["Upper", ["Dumbbell Bench Press", "One-Arm Dumbbell Row", "Dumbbell Shoulder Press", "Dumbbell Bicep Curl", "Overhead Tricep Extension"]],
    ["Lower", ["Dumbbell Split Squat", "Dumbbell Romanian Deadlift", "Dumbbell Calf Raise"]]]},
  {id:"db-basics", eq:"db", goals:["fit"], name:"Dumbbell Basics", tag:"Full Body · 3 days", blurb:"3×10–12, then a 3×30 s plank.", days:[
    ["Full body · 3×10–12", ["Goblet Squat", "Dumbbell Floor Press", "One-Arm Dumbbell Row", "Dumbbell Romanian Deadlift", "Plank"]]]},
  {id:"db-lean", eq:"db", goals:["fat", "muscle"], name:"Lean Dumbbell", tag:"Full Body · 4 days", blurb:"4×8–12, then 6×20 s swings.", days:[
    ["Full body · 4×8–12", ["Goblet Squat", "Dumbbell Bench Press", "One-Arm Dumbbell Row", "Dumbbell Romanian Deadlift", "Dumbbell Swing"]]]},
  {id:"db-shred", eq:"db", goals:["fat", "fit"], name:"Dumbbell Superset Shred", tag:"Supersets · 3 days", blurb:"Two supersets, 3×12–15, then a 20-minute brisk walk.", days:[
    ["Supersets · 3×12–15", ["Goblet Squat", "Dumbbell Bench Press", "One-Arm Dumbbell Row", "Dumbbell Lunges", "Brisk Walk"]]]},
  {id:"db-athletic", eq:"db", goals:["muscle", "fit"], name:"Athletic Dumbbell", tag:"Full Body · 3 days", blurb:"4×8–12, then a 15-minute jog.", days:[
    ["Full body · 4×8–12", ["Dumbbell Split Squat", "Dumbbell Bench Press", "One-Arm Dumbbell Row", "Dumbbell Romanian Deadlift", "Dumbbell Shoulder Press", "Jog"]]]},
  {id:"db-total", eq:"db", goals:["fat", "muscle", "fit"], name:"Total Dumbbell", tag:"Hybrid · 4 days", blurb:"Upper and lower strength, then two circuit days.", days:[
    ["Upper", ["Dumbbell Bench Press", "One-Arm Dumbbell Row", "Dumbbell Shoulder Press", "Dumbbell Bicep Curl", "Overhead Tricep Extension"]],
    ["Lower", ["Dumbbell Split Squat", "Dumbbell Romanian Deadlift", "Dumbbell Calf Raise"]],
    ["Circuit 1 · 4×12", ["Goblet Squat", "One-Arm Dumbbell Row", "Dumbbell Floor Press", "Dumbbell Romanian Deadlift", "Dumbbell Thrusters"]],
    ["Circuit 2 · 4×12", ["Goblet Squat", "One-Arm Dumbbell Row", "Dumbbell Floor Press", "Dumbbell Romanian Deadlift", "Dumbbell Thrusters"]]]},
  {id:"bb-burn", eq:"bb", goals:["fat"], name:"Barbell Burn", tag:"Full Body · 3 days", blurb:"3×10–12, then a 25-minute brisk walk.", days:[
    ["Full body · 3×10–12", ["Barbell Back Squat", "Barbell Bench Press", "Barbell Row", "Romanian Deadlift", "Brisk Walk"]]]},
  {id:"bb-builder", eq:"bb", goals:["muscle"], name:"Barbell Builder", tag:"Upper/Lower · 4 days", blurb:"Main lifts 4×6–10, accessories 3×10–12.", days:[
    ["Upper", ["Barbell Bench Press", "Barbell Row", "Overhead Barbell Press", "Barbell Curl"]],
    ["Lower", ["Barbell Back Squat", "Romanian Deadlift", "Barbell Hip Thrust"]]]},
  {id:"bb-5x5", eq:"bb", goals:["fit"], name:"Barbell 5×5 Basics", tag:"5×5 A/B · 3 days", blurb:"5 sets of 5, deadlift 1×5.", days:[
    ["A · 5×5", ["Barbell Back Squat", "Barbell Bench Press", "Barbell Row"]],
    ["B · 5×5", ["Barbell Back Squat", "Overhead Barbell Press", "Deadlift"]]]},
  {id:"bb-lean", eq:"bb", goals:["fat", "muscle"], name:"Lean Barbell", tag:"Full Body A/B · 4 days", blurb:"4×8–10, with a 20-minute walk after each.", days:[
    ["A · 4×8–10", ["Barbell Back Squat", "Barbell Bench Press", "Barbell Row", "Brisk Walk"]],
    ["B · 4×8–10", ["Romanian Deadlift", "Overhead Barbell Press", "Barbell Lunge", "Brisk Walk"]]]},
  {id:"bb-shred", eq:"bb", goals:["fat", "fit"], name:"Light Barbell Shred", tag:"Full Body · 3 days", blurb:"3×12, then a 15-minute jog.", days:[
    ["Full body · 3×12", ["Barbell Back Squat", "Overhead Barbell Press", "Barbell Row", "Romanian Deadlift", "Jog"]]]},
  {id:"bb-athletic", eq:"bb", goals:["muscle", "fit"], name:"Athletic Barbell", tag:"Full Body · 3 days", blurb:"4×6–10, RDL 3×8, then a 15-minute jog.", days:[
    ["Full body · 4×6–10", ["Barbell Back Squat", "Barbell Bench Press", "Barbell Row", "Romanian Deadlift", "Jog"]]]},
  {id:"bb-total", eq:"bb", goals:["fat", "muscle", "fit"], name:"Total Barbell", tag:"Hybrid · 4 days", blurb:"Upper and lower strength, then two light days with cardio.", days:[
    ["Upper", ["Barbell Bench Press", "Barbell Row", "Overhead Barbell Press", "Barbell Curl"]],
    ["Lower", ["Barbell Back Squat", "Romanian Deadlift", "Barbell Hip Thrust"]],
    ["Light 1 · 3×12", ["Barbell Back Squat", "Overhead Barbell Press", "Barbell Row", "Cardio Session"]],
    ["Light 2 · 3×12", ["Barbell Back Squat", "Overhead Barbell Press", "Barbell Row", "Cardio Session"]]]},
  {id:"gym-burn", eq:"gym", goals:["fat"], name:"Gym Burn", tag:"Full Body + Cardio · 4 days", blurb:"3×12, then a 25-minute incline walk.", days:[
    ["Full body · 3×12", ["Leg Press", "Chest Press Machine", "Lat Pulldown", "Lying Leg Curl", "Incline Treadmill Walk"]]]},
  {id:"gym-ppl", eq:"gym", goals:["muscle"], name:"Push Pull Legs Builder", tag:"Push Pull Legs · 6 days", blurb:"Everything 3–4×8–12, each day twice a week.", days:[
    ["Push", ["Barbell Bench Press", "Dumbbell Shoulder Press", "Lateral Raises", "Tricep Pushdown"]],
    ["Pull", ["Lat Pulldown", "Seated Cable Row", "Face Pulls", "Dumbbell Bicep Curl"]],
    ["Legs", ["Barbell Back Squat", "Romanian Deadlift", "Lying Leg Curl", "Standing Calf Raise"]]]},
  {id:"gym-basics", eq:"gym", goals:["fit"], name:"Gym Basics", tag:"Machine Full Body · 3 days", blurb:"3×10–12, then a 15-minute bike.", days:[
    ["Full body · 3×10–12", ["Leg Press", "Chest Press Machine", "Seated Cable Row", "Shoulder Press Machine", "Stationary Bike"]]]},
  {id:"gym-lean", eq:"gym", goals:["fat", "muscle"], name:"Lean Gym", tag:"Upper/Lower · 4 days", blurb:"4×8–12, with a 20-minute incline walk after each.", days:[
    ["Upper · 4×8–12", ["Barbell Bench Press", "Barbell Row", "Dumbbell Shoulder Press", "Lat Pulldown", "Incline Treadmill Walk"]],
    ["Lower · 4×8–12", ["Barbell Back Squat", "Romanian Deadlift", "Lying Leg Curl", "Incline Treadmill Walk"]]]},
  {id:"gym-shred", eq:"gym", goals:["fat", "fit"], name:"Gym Circuit Shred", tag:"Circuit · 3 days", blurb:"3 rounds of 15, then a 10-minute row.", days:[
    ["Circuit · 3×15", ["Leg Press", "Chest Press Machine", "Lat Pulldown", "Cable Crunch", "Rowing Machine"]]]},
  {id:"gym-athletic", eq:"gym", goals:["muscle", "fit"], name:"Athletic Gym", tag:"Full Body · 4 days", blurb:"4×8–10, then a 15-minute bike.", days:[
    ["Full body · 4×8–10", ["Barbell Back Squat", "Barbell Bench Press", "Barbell Row", "Romanian Deadlift", "Stationary Bike"]]]},
  {id:"gym-hybrid", eq:"gym", goals:["fat", "muscle", "fit"], name:"Complete Gym Hybrid", tag:"Hybrid · 5 days", blurb:"Push, pull and legs, then two circuit days.", days:[
    ["Push", ["Barbell Bench Press", "Dumbbell Shoulder Press", "Lateral Raises", "Tricep Pushdown"]],
    ["Pull", ["Lat Pulldown", "Seated Cable Row", "Face Pulls", "Dumbbell Bicep Curl"]],
    ["Legs", ["Barbell Back Squat", "Romanian Deadlift", "Lying Leg Curl", "Standing Calf Raise"]],
    ["Circuit 1 · 3×15", ["Leg Press", "Chest Press Machine", "Lat Pulldown", "Cable Crunch", "Rowing Machine"]],
    ["Circuit 2 · 3×15", ["Leg Press", "Chest Press Machine", "Lat Pulldown", "Cable Crunch", "Rowing Machine"]]]}
];
