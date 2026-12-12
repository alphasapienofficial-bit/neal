// The type scale. Headings are Playfair Display SemiBold; everything else is Google Sans 400/500/600.
// Sizes written in the code snap to the nearest step: 32 hero, 28 screen title, 22 section heading,
// 17 card title, 14 body, 13 secondary, 12 caption. Big timer numbers (36 and up) keep their own size.
import { font as fonts } from '../constants/theme';

export type FontKey = keyof typeof fonts;

const STEPS: [min: number, size: number, lh: number, track: number][] = [
  [30, 32, 1.15, -0.01],
  [25, 28, 1.2, -0.01],
  [19.5, 22, 1.25, -0.005],
  [16.5, 17, 1.3, 0],
  [14, 14, 1.45, 0.005],
  [13, 13, 1.4, 0.008],
  [0, 12, 1.35, 0.015],
];

// Text that is mostly digits (times, counts, weights) stays in Google Sans even when it is big.
const isNumber = (t?: string) => {
  if (!t) return false;
  const d = (t.match(/\d/g) || []).length, l = (t.match(/[A-Za-zÀ-ɏ]/g) || []).length;
  return d > 0 && d >= l;
};

export function typeFor(size: number, font: FontKey, text?: string) {
  let fs: number, lh: number, track: number;
  if (size >= 36) { fs = Math.round(size * 0.86); lh = 1.1; track = -0.02; }
  else { const s = STEPS.find(([min]) => size >= min)!; [, fs, lh, track] = s; }
  // Headings: the serif for "head", and for bold or display text at section size and up that isn't a number.
  const heavy = font === 'head' || font === 'serif' || font === 'display' || font === 'bold' || font === 'semibold';
  const serif = font === 'head' || font === 'serif' || (heavy && fs >= 22 && size < 36 && !isNumber(text));
  const family = serif ? fonts.serif : font === 'head' || font === 'serif' ? fonts.semibold : fonts[font];
  return { family, fs, lh, track: serif ? -0.005 : track, serif };
}
