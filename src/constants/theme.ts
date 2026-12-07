// Three looks, picked in Settings and applied at launch (before any screen's styles are built):
// purple (dark purple glass, the default), obsidian (true black, silver light) and midnight (navy, blue light).
export type ThemeId = 'purple' | 'obsidian' | 'midnight';
export const THEME_IDS: ThemeId[] = ['purple', 'obsidian', 'midnight'];
export const THEME_KEY = 'rv-theme';
export let themeId: ThemeId = 'purple';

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
export const GRAD: string[] = ['#E4DCFF', '#A58BFF', '#6A4CF0'];
export const GRAD_BREAK: string[] = ['#C8FFEC', '#3CC79A'];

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

// Surfaces per theme; accents follow from th() below.
const SURF: Record<ThemeId, Partial<typeof colors>> = {
  purple: { bg: '#05030B', surf: '#100B1C', surf2: '#171127', surf3: '#1F1733', sheet: '#0D0918' },
  obsidian: { bg: '#000000', surf: '#000000', surf2: '#000000', surf3: '#000000', sheet: '#000000', line: 'rgba(255,255,255,0.12)', lineHi: 'rgba(255,255,255,0.22)', glass: 'rgba(255,255,255,0.04)', glassLine: 'rgba(255,255,255,0.18)' },
  midnight: { bg: '#020611', surf: '#0A1322', surf2: '#101B2F', surf3: '#17243B', sheet: '#08101D' },
};

// Recolours one colour for the theme: violet hues become blue (midnight) or silver (obsidian), and
// near-black neutrals take a faint tint of the theme. Other colours (greens, oranges, reds) stay as they are.
const hex2 = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0');
function rgb2hsl(r: number, g: number, b: number) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, sat = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, sat, l];
}
function hsl2rgb(h: number, sat: number, l: number) {
  const k = (n: number) => (n + h / 30) % 12, a = sat * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}
function shift(r: number, g: number, b: number): [number, number, number] {
  if (themeId === 'purple') return [r, g, b];
  const [h, sat, l] = rgb2hsl(r, g, b);
  const violet = sat > 0.12 && h >= 232 && h <= 305;
  if (themeId === 'obsidian') {
    // dark greys and charcoals become black
    if (!violet) return sat < 0.15 && l > 0.005 && l < 0.22 ? (hsl2rgb(0, 0, l * 0.12) as [number, number, number]) : [r, g, b];
    // dark violets become black; bright ones become silver and white for the shine
    const nl = l < 0.4 ? l * 0.1 : Math.min(0.99, 0.62 + (l - 0.4) * 0.7);
    return hsl2rgb(h, 0.03, nl) as [number, number, number];
  }
  // midnight
  if (violet) return hsl2rgb(219 + (h - 262) * 0.25, Math.min(1, sat * 0.95), l) as [number, number, number];
  if (sat < 0.12 && l > 0.015 && l < 0.13) return hsl2rgb(218, 0.45, l) as [number, number, number];
  return [r, g, b];
}
const RE = /#([0-9a-fA-F]{6})\b|rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(,\s*[\d.]+\s*)?\)/g;
export function th(s: string): string {
  if (themeId === 'purple' || typeof s !== 'string') return s;
  return s.replace(RE, (m, hx, r, g, b, a) => {
    if (hx) {
      const [x, y, z] = shift(parseInt(hx.slice(0, 2), 16), parseInt(hx.slice(2, 4), 16), parseInt(hx.slice(4, 6), 16));
      const out = '#' + hex2(x) + hex2(y) + hex2(z);
      return hx === hx.toUpperCase() ? out.toUpperCase() : out;
    }
    const [x, y, z] = shift(+r, +g, +b);
    return a ? `rgba(${Math.round(x)},${Math.round(y)},${Math.round(z)}${a.replace(/\s/g, '')})` : `rgb(${Math.round(x)},${Math.round(y)},${Math.round(z)})`;
  });
}

// Called once at launch, before the app's screens load.
export function setTheme(t: string | null) {
  themeId = (THEME_IDS as string[]).includes(t || '') ? (t as ThemeId) : 'purple';
  const base = { ...colors, ...SURF[themeId] };
  (Object.keys(base) as (keyof typeof colors)[]).forEach((k) => { (colors as Record<string, string>)[k] = th(base[k]); });
  GRAD.forEach((c, i) => { GRAD[i] = th(c); });
  shadow.glow = th(shadow.glow);
}
