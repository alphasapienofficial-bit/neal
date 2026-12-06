// Obsidian: true black with a violet light. Every colour in the app comes from here.
export const colors = {
  bg: '#000000',
  surf: '#0E0E11',
  surf2: '#15151A',
  surf3: '#1C1C23',
  line: 'rgba(255,255,255,0.08)',
  lineHi: 'rgba(255,255,255,0.15)',
  fg: '#ECECF1',
  white: '#FFFFFF',
  muted: '#8B8B98',
  faint: '#5E5E6B',
  accent: '#A58BFF',
  accentSoft: '#CDBFFF',
  accentDeep: '#6A4CF0',
  onAccent: '#0B0816',
  veil: 'rgba(0,0,0,0.72)',
  sheet: '#0B0B0E',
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
export const GRAD = ['#E4DCFF', '#A58BFF', '#6A4CF0'] as const;
export const GRAD_BREAK = ['#C8FFEC', '#3CC79A'] as const;

// Font files in android/app/src/main/assets/fonts, named by weight. Space Mono is fetched at build time.
export const font = {
  regular: 'GoogleSans400',
  medium: 'GoogleSans500',
  semibold: 'GoogleSans600',
  bold: 'GoogleSans700',
  display: 'GoogleSans700', // titles and numbers
  mono: 'SpaceMono400', // small technical labels
  head: 'GoogleSans700', // headers: Google Sans bold // big page and card headers (fetched at build time)
} as const;

export const shadow = {
  glow: '0px 10px 26px -10px rgba(106,76,240,0.85)',
  card: '0px 12px 32px -12px rgba(0,0,0,0.8)',
};
