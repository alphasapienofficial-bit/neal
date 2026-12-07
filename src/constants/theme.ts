// Black with a violet night: dark glass surfaces, violet for primary actions with white text.
// Every colour in the app comes from here (or goes through th() below).
export const colors = {
  bg: '#000000',
  surf: '#0D0A15',
  surf2: '#14101F',
  surf3: '#1B1629',
  line: 'rgba(196,181,253,0.12)',
  lineHi: 'rgba(196,181,253,0.22)',
  fg: '#F5F5F5',
  white: '#FFFFFF',
  muted: '#9E96B5',
  faint: '#6A6380',
  accent: '#A78BFA',
  accentSoft: '#C4B5FD',
  accentDeep: '#6D3BF0',
  onAccent: '#FFFFFF',
  veil: 'rgba(0,0,0,0.72)',
  sheet: '#0B0812',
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
export const GRAD: readonly string[] = ['#A57BFF', '#8B5CF6', '#6D3BF0'];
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
  glow: '0px 10px 26px -10px rgba(139,92,246,0.75)',
  card: '0px 12px 32px -12px rgba(0,0,0,0.8)',
};

// Hook for recolouring literal colours used around the app. Greys stay neutral graphite for now.
const hex2 = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0');
const KEEP_VIOLET = true; // violet accents are the theme again
function tint(r: number, g: number, b: number): [number, number, number] {
  // Old violet accents become the white/black scheme: light violets turn white, dark ones turn black.
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510, d = mx - mn;
  if (d / 255 < 0.12 || l <= 0 || l >= 1) return [r, g, b];
  const sat = l > 0.5 ? d / (510 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  if (sat < 0.12 || h < 232 || h > 305 || KEEP_VIOLET) return [r, g, b];
  const v = (l < 0.4 ? l * 0.12 : Math.min(1, 0.8 + (l - 0.4) * 0.45)) * 255;
  return [v, v, v];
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
    // glows that were violet become a softer white
    const al = a && (x !== +r || y !== +g || z !== +b) ? ',' + Math.round(parseFloat(a.replace(/[,\s]/g, '')) * 0.45 * 100) / 100 : a;
    return al ? `rgba(${Math.round(x)},${Math.round(y)},${Math.round(z)}${al.replace(/\s/g, '')})` : `rgb(${Math.round(x)},${Math.round(y)},${Math.round(z)})`;
  });
}
