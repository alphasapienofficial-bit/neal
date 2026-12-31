// The bodyweight plans, day by day: each day is one round, its moves in order. A round uses the first few moves
// (more as the weeks go on, by level); the rest join in later weeks. Days repeat through the week in order.
/* eslint-disable max-len */
export const BW_DAYS: Record<string, string[][]> = {
  "Beginner Fat Loss": [
    ["Spot Running","High-Knees Running","Standing Cross-Body Boxing Punches","Standing Oblique Crunch"],
    ["Bodyweight Squat","Standing Knee Raise with Under-Knee Clap","Standing Diagonal Arm Swing (Woodchop)","Standing Overhead Side Reach"],
    ["Forward Lunge","Low-Impact Step-Back with Arm Opens","Push Up","Standing Cross Knee Crunch"],
  ],
  "Fat Loss Boost": [
    ["High-Knees Running","Low-Impact Step-Back with Overhead Arm Raises","Push Up","Standing Side Knee Crunch"],
    ["Lateral Step Tap","Prisoner Squat with Alternating Knee Raise","Shadow Boxing","Bicycle Crunches"],
    ["Jumping Jack","Bodyweight Squat","Standing Diagonal Arm Swing (Woodchop)","Flutter Kicks"],
  ],
  "30-Day Fat Burn": [
    ["High-Knees Running","Standing Alternating Knee Raises","Butt Kicks","Front Plank"],
    ["Butt Kicks","Standing Knee Raise with Under-Knee Clap","High-Knees Running","Bodyweight Russian Twist"],
    ["Lateral Step Tap","Forward Lunge","Standing Cross-Body Boxing Punches","Standing Oblique Crunch"],
  ],
  "Cardio Kickstart": [
    ["Standing Alternating Knee Raises","Jumping Jack","Standing Kick (Straight Leg Kicks)","Low-Impact Step-Back with Arm Opens"],
    ["Lateral Step Tap","High-Knees Running","Standing Cross-Body Boxing Punches","Half Burpees"],
    ["Butt Kicks","Alternating Overhead Knee Drive","Shadow Boxing","Mountain Climber"],
  ],
  "Strength Foundations": [
    ["Bodyweight Squat","Push Up","Forward Lunge","Front Plank","Standing Cross Knee Crunch"],
    ["Step-Ups","Standing Overhead Side Reach","Prisoner Squat with Alternating Knee Raise","Crunches","Push Up with Knee Tuck"],
    ["Forward Lunge","Push Up","Bodyweight Squat","Bodyweight Russian Twist","Side Bend"],
  ],
  "Bodyweight Strength": [
    ["Forward Lunge","Push Up","Bodyweight Squat","Flutter Kicks","Standing Forward Bend to Overhead Twist"],
    ["Step-Ups","Crab Toe Touches","Bodyweight Squat","Inner Thigh Heel Tap","Standing Toe Touch"],
    ["Prisoner Squat with Alternating Knee Raise","Push Up with Knee Tuck","Forward Lunge","Front Plank","Floor Touch"],
  ],
  "Full Body Strength": [
    ["Bodyweight Squat","Push Up","Forward Lunge","Front Plank","Prisoner Squat with Alternating Knee Raise","Bodyweight Russian Twist"],
    ["Step-Ups","Explosive Push Ups","Bodyweight Squat","Bicycle Crunches","Standing Diagonal Arm Swing (Woodchop)","Floor Touch"],
    ["Jump Squats","Push Up with Knee Tuck","Forward Lunge","Crab Toe Touches","Side Bend","Flutter Kicks"],
    ["Prisoner Squat with Alternating Knee Raise","Push Up","Step-Ups","Front Plank","Standing Kick (Straight Leg Kicks)","Inner Thigh Heel Tap"],
  ],
  "Lean & Strong": [
    ["Jumping Jack","Bodyweight Squat","Push Up","Standing Alternating Knee Raises","Forward Lunge","Bicycle Crunches"],
    ["Butt Kicks","Step-Ups","Mountain Climber","Standing Cross-Body Boxing Punches","Standing Kick (Straight Leg Kicks)","Standing Oblique Crunch"],
    ["High-Knees Running","Prisoner Squat with Alternating Knee Raise","Push Up with Knee Tuck","Lateral Step Tap","Front Plank","Standing Overhead Side Reach"],
    ["Burpee","Forward Lunge","Shadow Boxing","Bodyweight Squat","Low-Impact Step-Back with Arm Opens","Bodyweight Russian Twist"],
  ],
  "Burn & Build": [
    ["Burpee","Forward Lunge","Shadow Boxing","Butt Kicks","Bodyweight Squat","Inner Thigh Heel Tap"],
    ["Jumping Jack","Step-Ups","Alternating Overhead Knee Drive","Push Up","Low-Impact Step-Back with Overhead Arm Raises","Bodyweight Russian Twist"],
    ["Jump Squats","Standing Knee Raise with Under-Knee Clap","Front Plank","High-Knees Running","Low-Impact Step-Back with Arm Opens","Standing Side Knee Crunch"],
    ["Mountain Climber","Bodyweight Squat","Push Up with Knee Tuck","Lateral Step Tap","Standing Kick (Straight Leg Kicks)","Flutter Kicks"],
  ],
  "Core & Conditioning": [
    ["Mountain Climber","Bicycle Crunches","Jumping Jack","Flutter Kicks","Front Plank"],
    ["High-Knees Running","Bodyweight Russian Twist","Standing Oblique Crunch","Inner Thigh Heel Tap","Standing Diagonal Arm Swing (Woodchop)"],
    ["Standing Kick (Straight Leg Kicks)","Crunches","Standing Cross Knee Crunch","Crab Toe Touches","Side Bend"],
    ["Burpee","Front Plank","Standing Side Knee Crunch","Bicycle Crunches","Standing Toe Touch"],
  ],
  "Lower Body Strength": [
    ["Bodyweight Squat","Forward Lunge","Step-Ups","Butt Kicks","Prisoner Squat with Alternating Knee Raise","Inner Thigh Heel Tap"],
    ["Jump Squats","Lateral Step Tap","Standing Kick (Straight Leg Kicks)","Forward Lunge","Overhead Knee Drive (Left Leg)","Overhead Knee Drive (Right Leg)"],
    ["Step-Ups","Low-Impact Step-Back with Arm Opens","Bodyweight Squat","High-Knees Running","Standing Toe Touch","Flutter Kicks"],
    ["Prisoner Squat with Alternating Knee Raise","Jump Squats","Forward Lunge","Butt Kicks","Standing Knee Raise with Under-Knee Clap","Front Plank"],
  ],
  "HIIT Shred": [
    ["Burpee","High-Knees Running","Jump Squats","Mountain Climber","Standing Cross-Body Boxing Punches","Bicycle Crunches","Butt Kicks"],
    ["Jump Squats","Push Up with Knee Tuck","Jumping Jack","Standing Kick (Straight Leg Kicks)","Lateral Step Tap","Bodyweight Russian Twist","Standing Alternating Knee Raises"],
    ["Burpee","Forward Lunge","Alternating Overhead Knee Drive","Crab Toe Touches","High-Knees Running","Flutter Kicks","Shadow Boxing"],
    ["Explosive Push Ups","Jump Squats","Jumping Jack","Mountain Climber","Prisoner Squat with Alternating Knee Raise","Front Plank","Standing Diagonal Arm Swing (Woodchop)"],
    ["Burpee","Jump Squats","Explosive Push Ups","Butt Kicks","Low-Impact Step-Back with Overhead Arm Raises","Standing Oblique Crunch","Inner Thigh Heel Tap"],
  ],
  "Metabolic Burn": [
    ["Burpee","Bodyweight Squat","Mountain Climber","Standing Knee Raise with Under-Knee Clap","Push Up","Low-Impact Step-Back with Overhead Arm Raises","Standing Oblique Crunch"],
    ["Push Up with Knee Tuck","Jump Squats","Butt Kicks","Step-Ups","Standing Cross-Body Boxing Punches","Jumping Jack","Inner Thigh Heel Tap"],
    ["Burpee","Explosive Push Ups","High-Knees Running","Forward Lunge","Crab Toe Touches","Standing Kick (Straight Leg Kicks)","Standing Side Knee Crunch"],
    ["Jump Squats","Lateral Step Tap","Mountain Climber","Prisoner Squat with Alternating Knee Raise","Crunches","Butt Kicks","Front Plank"],
    ["Burpee","Push Up","Jump Squats","High-Knees Running","Standing Diagonal Arm Swing (Woodchop)","Bodyweight Russian Twist","Floor Touch"],
  ],
  "Advanced Fat Loss": [
    ["Burpee","Explosive Push Ups","Jump Squats","High-Knees Running","Forward Lunge","Mountain Climber","Bodyweight Russian Twist"],
    ["Jump Squats","Push Up with Knee Tuck","Jumping Jack","Low-Impact Step-Back with Arm Opens","Step-Ups","Standing Cross Knee Crunch","Flutter Kicks"],
    ["Burpee","Bodyweight Squat","Crab Toe Touches","Standing Kick (Straight Leg Kicks)","Shadow Boxing","Standing Forward Bend to Overhead Twist","Bicycle Crunches"],
    ["Explosive Push Ups","Burpee","Overhead Knee Drive (Left Leg)","Overhead Knee Drive (Right Leg)","Prisoner Squat with Alternating Knee Raise","Standing Overhead Side Reach","Front Plank"],
    ["Burpee","Push Up","Jump Squats","Butt Kicks","Mountain Climber","Lateral Step Tap","Standing Side Knee Crunch"],
  ],
};
