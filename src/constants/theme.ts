// Dark purple and black. Every colour in the app comes from here (or goes through th() below).
export const colors = {
  bg: '#000000',
  surf: '#0F0A1C',
  surf2: '#161029',
  surf3: '#1E1636',
  line: 'rgba(190,170,255,0.10)',
  lineHi: 'rgba(190,170,255,0.18)',
  fg: '#ECECF1',
  white: '#FFFFFF',
  muted: '#8B8B98',
  faint: '#5E5E6B',
  accent: '#A58BFF',
  accentSoft: '#CDBFFF',
  accentDeep: '#6A4CF0',
  onAccent: '#0B0816',
  veil: 'rgba(0,0,0,0.72)',
  sheet: '#0C0816',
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
export const GRAD: readonly string[] = ['#E4DCFF', '#A58BFF', '#6A4CF0'];
export const GRAD_BREAK: readonly string[] = ['#C8FFEC', '#3CC79A'];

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

// Polishes literal colours used around the app: flat near-black greys (card and sheet fills) take a
// deep purple tint, so every surface reads as dark purple glass on black. Everything else is unchanged.
const hex2 = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0');
function tint(r: number, g: number, b: number): [number, number, number] {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510;
  if (mx - mn > 14 || l < 0.015 || l > 0.14) return [r, g, b];
  // hue 266, saturation 0.42, same lightness
  const a = 0.42 * Math.min(l, 1 - l);
  const f = (n: number) => { const k = (n + 266 / 30) % 12; return (l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)))) * 255; };
  return [f(0), f(8), f(4)];
}
const RE = /#([0-9a-fA-F]{6})\b|rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(,\s*[\d.]+\s*)?\)/g;
export function th(s: string): string {
  if (typeof s !== 'string') return s;
  return s.replace(RE, (m, hx, r, g, b, a) => {
    if (hx) {
      const [x, y, z] = tint(parseInt(hx.slice(0, 2), 16), parseInt(hx.slice(2, 4), 16), parseInt(hx.slice(4, 6), 16));
      const out = '#' + hex2(x) + hex2(y) + hex2(z);
      return hx === hx.toUpperCase() ? out.toUpperCase() : out;
    }
    const [x, y, z] = tint(+r, +g, +b);
    return a ? `rgba(${Math.round(x)},${Math.round(y)},${Math.round(z)}${a.replace(/\s/g, '')})` : `rgb(${Math.round(x)},${Math.round(y)},${Math.round(z)})`;
  });
}
