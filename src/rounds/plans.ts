// Curated plans shown on the home screen. Each is for fat loss, strength, or both, and the card's colour
// and icon follow that focus. Their workouts aren't attached yet.

export type Focus = 'fat' | 'strength' | 'both';
export type CuratedPlan = { name: string; weeks: number; level: string; focus: Focus };

export const CURATED: CuratedPlan[] = [
  { name: 'Beginner Fat Loss', weeks: 4, level: 'Beginner', focus: 'fat' },
  { name: 'Full Body Strength', weeks: 6, level: 'Intermediate', focus: 'strength' },
  { name: 'Lean & Strong', weeks: 8, level: 'Intermediate', focus: 'both' },
  { name: 'Fat Loss Boost', weeks: 4, level: 'All levels', focus: 'fat' },
  { name: 'Strength Foundations', weeks: 6, level: 'Beginner', focus: 'strength' },
  { name: 'Burn & Build', weeks: 8, level: 'Intermediate', focus: 'both' },
  { name: '30-Day Fat Burn', weeks: 4, level: 'All levels', focus: 'fat' },
  { name: 'Bodyweight Strength', weeks: 6, level: 'Beginner', focus: 'strength' },
  { name: 'Core & Conditioning', weeks: 4, level: 'Intermediate', focus: 'both' },
  { name: 'HIIT Shred', weeks: 4, level: 'Advanced', focus: 'fat' },
  { name: 'Upper Body Power', weeks: 6, level: 'Intermediate', focus: 'strength' },
  { name: 'Dumbbell Sculpt', weeks: 6, level: 'All levels', focus: 'both' },
  { name: 'Cardio Kickstart', weeks: 3, level: 'Beginner', focus: 'fat' },
  { name: 'Lower Body Strength', weeks: 6, level: 'Intermediate', focus: 'strength' },
  { name: 'Total Body Recomp', weeks: 12, level: 'Intermediate', focus: 'both' },
  { name: 'Metabolic Burn', weeks: 6, level: 'Advanced', focus: 'fat' },
  { name: 'Glutes & Legs Builder', weeks: 8, level: 'Intermediate', focus: 'strength' },
  { name: 'Strength Endurance', weeks: 8, level: 'Advanced', focus: 'both' },
  { name: 'Advanced Fat Loss', weeks: 6, level: 'Advanced', focus: 'fat' },
  { name: 'Push-Pull Strength', weeks: 10, level: 'Advanced', focus: 'strength' },
];

// card colours by focus: top-left tint, bottom-right shade, outline
export const FOCUS_TINT: Record<Focus, [string, string, string, string]> = {
  strength: ['#7A3414', '#1A0E09', 'rgba(255,140,90,0.32)', '#FF8A5C'],
  fat: ['#3E2275', '#120C22', 'rgba(170,130,255,0.32)', '#B08CFF'],
  both: ['#1A5A34', '#0A1A10', 'rgba(110,230,150,0.32)', '#6EE69A'],
};
