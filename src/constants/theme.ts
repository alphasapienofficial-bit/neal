// Obsidian black and graphite, silver for structure, white for primary actions with black text.
// Every colour in the app comes from here.
export const colors = {
  bg: '#000000',
  surf: '#0B0B0C',
  surf2: '#121214',
  surf3: '#1A1A1D',
  line: 'rgba(255,255,255,0.08)',
  lineHi: 'rgba(255,255,255,0.14)',
  fg: '#F5F5F7',
  white: '#FFFFFF',
  muted: '#8E8E93',
  faint: '#5C5C61',
  accent: '#F5F5F5',
  accentSoft: '#FFFFFF',
  accentDeep: '#BDBDBD',
  onAccent: '#0A0A0A',
  veil: 'rgba(0,0,0,0.72)',
  sheet: '#0A0A0A',
  glass: 'rgba(255,255,255,0.06)',
  glassHi: 'rgba(255,255,255,0.12)',
  glassLine: 'rgba(255,255,255,0.16)',
  good: '#3DD68C',
  warn: '#FFB454',
  danger: '#FF6B6B',
  mint: '#3CC79A',
  mintSoft: '#8FE6C8',
  veg: '#3DD68C',
  nonveg: '#FF6B6B',
};

// The violet gradient on buttons, the timer ring and the selected tabs.
export const GRAD: readonly string[] = ['#FFFFFF', '#F2F2F3', '#D9D9DC'];
// Dark electric violet: the accent for add buttons and numbers.
export const VIOLET: readonly string[] = ['#A855F7', '#7C3AED', '#5B21B6'];
export const VIOLET_SOLID = '#7C3AED';
export const GRAD_BREAK: readonly string[] = ['#C8FFEC', '#3CC79A'];

// Each section's accent on black: ember for Workout, soft indigo for Meditate, sky for Breathe, fresh green for Calories.
export const ACCENT = { workout: '#FF5B2E', meditate: '#8B8FFF', breathe: '#5AC8FA', food: '#34D399', recipes: '#34D399', settings: '#F5F5F7' } as const;

// Font files in android/app/src/main/assets/fonts, named by weight. Space Mono is fetched at build time.
export const font = {
  regular: 'GoogleSans400',
  medium: 'GoogleSans500',
  semibold: 'GoogleSans600',
  bold: 'GoogleSans600', // the type system tops out at SemiBold
  display: 'GoogleSans600', // numbers and titles; headings and numbers switch to Unbounded (see helpers/type)
  mono: 'GoogleSans500', // small technical labels
  head: 'Unbounded600', // headings and numbers: Unbounded SemiBold
  serif: 'Unbounded600',
  sansBold: 'GoogleSans700', // bold Google Sans, set as written: the app name and card titles on home
  editorial: 'SerifHead', // the bold serif for the plan title and section heads on home (fetched at build time)
  light: 'Unbounded300', // big numbers: timers, calories, counts
  headReg: 'Unbounded400', // segmented buttons and small headings
  headMed: 'Unbounded500', // labels and button text in Unbounded
} as const;

export const shadow = {
  glow: '0px 8px 22px -10px rgba(255,255,255,0.22)',
  card: '0px 12px 32px -12px rgba(0,0,0,0.8)',
};

