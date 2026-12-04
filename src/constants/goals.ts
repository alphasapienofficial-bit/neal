// Goal starter packs: picking one shows these habits, and you confirm which to add.
// time is 'HH:MM' for a reminder, rep is the repeat, goal is ticks a day.
export type GoalHabit = { name: string; time: string; rep: string; goal?: number; why: string };
export type Goal = { id: string; icon: string; short: string; title: string; sub: string; habits: GoalHabit[] };

export const GOALS: Goal[] = [
  {
    id: 'exam', short: 'Ace exams', icon: 'doc', title: 'Score better in exams', sub: 'Study rhythm, revision and sleep',
    habits: [
      { name: 'Study session, 90 min', time: '18:00', rep: '1d', why: 'Focused time every day beats cramming.' },
      { name: "Revise yesterday's notes", time: '07:30', rep: '1d', why: 'A quick recall locks it in.' },
      { name: 'Solve practice questions', time: '20:30', rep: '1d', why: 'Practice is how marks are earned.' },
      { name: 'Phone away while studying', time: '17:55', rep: '1d', why: 'Fewer distractions, deeper focus.' },
      { name: 'Sleep by 11 pm', time: '22:30', rep: '1d', why: 'Memory builds while you sleep.' },
    ],
  },
  {
    id: 'fit', short: 'Get fit', icon: 'dumbbell', title: 'Be fitter and healthier', sub: 'Move, hydrate, eat well, sleep',
    habits: [
      { name: 'Drink a glass of water', time: '10:00', rep: '1d', goal: 8, why: 'Tick it 8 times a day.' },
      { name: 'Workout, 30 min', time: '07:00', rep: '1d', why: 'Strength and cardio, any kind counts.' },
      { name: 'Walk 8,000 steps', time: '18:30', rep: '1d', why: 'The easiest daily win for your heart.' },
      { name: 'Eat fruit or vegetables', time: '13:00', rep: '1d', why: 'At least one colourful plate a day.' },
      { name: 'Sleep 7 to 8 hours', time: '22:30', rep: '1d', why: 'Recovery is part of fitness.' },
    ],
  },
  {
    id: 'job', short: 'Better job', icon: 'arrow', title: 'Switch to a better job', sub: 'Skills, applications, people',
    habits: [
      { name: 'Apply to 2 jobs', time: '11:00', rep: '1d', why: 'Steady applications build momentum.' },
      { name: 'Learn a skill, 45 min', time: '20:00', rep: '1d', why: 'Grow what the next role needs.' },
      { name: 'Practise interview questions', time: '19:00', rep: '2d', why: 'Confidence comes from reps.' },
      { name: 'Message one person in your field', time: '16:00', rep: '2d', why: 'Most jobs come through people.' },
      { name: 'Update resume and LinkedIn', time: '10:00', rep: '7d', why: 'Keep your best work visible.' },
    ],
  },
  {
    id: 'calm', short: 'Find calm', icon: 'moon', title: 'Be more peaceful', sub: 'Calm mornings, quiet evenings',
    habits: [
      { name: 'Meditate, 10 min', time: '07:00', rep: '1d', why: 'A calm start to the day.' },
      { name: 'Write 3 things you are grateful for', time: '22:00', rep: '1d', why: 'Notice what is going right.' },
      { name: 'Walk outside without your phone', time: '18:00', rep: '1d', why: 'Fresh air and a quiet mind.' },
      { name: 'Read 20 pages', time: '21:30', rep: '1d', why: 'Slow down before bed.' },
      { name: 'Screens off an hour before bed', time: '22:30', rep: '1d', why: 'Better sleep, calmer mornings.' },
    ],
  },
];
