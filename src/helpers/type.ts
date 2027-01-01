// The type scale. Headings and numbers are Unbounded SemiBold, button labels Unbounded Medium; everything else is Google Sans 400/500/600.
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

export function typeFor(size: number, font: FontKey, text?: string, inPress = false) {
  let fs: number, lh: number, track: number;
  if (font === 'sansBold') return { family: fonts.sansBold, fs: Math.round(size), lh: 1.2, track: -0.01, serif: false };
  if (font === 'editorial') return { family: fonts.editorial, fs: Math.round(size), lh: 1.12, track: -0.01, serif: true }; // set as written, off the scale
  // big numbers (timers, calorie totals, counts) are set in light Unbounded
  if (size >= 36 && (isNumber(text) || font === 'light')) return { family: fonts.light, fs: Math.round(size * 0.9), lh: 1.05, track: -0.03, serif: true };
  if (font === 'light' || font === 'headReg' || font === 'headMed') { const s0 = STEPS.find(([min]) => size >= min)!; return { family: fonts[font], fs: Math.round(s0[1] * 0.9), lh: s0[2], track: -0.01, serif: true }; }
  if (size >= 36) { fs = Math.round(size * 0.86); lh = 1.1; track = -0.02; }
  else { const s = STEPS.find(([min]) => size >= min)!; [, fs, lh, track] = s; }
  // Unbounded for headings ("head", and bold or display text at section size and up) and for numbers set in
  // a heavy weight; Google Sans for everything else. Unbounded is wide, so it is set a step smaller.
  const heavy = font === 'head' || font === 'serif' || font === 'display' || font === 'bold' || font === 'semibold';
  const num = isNumber(text);
  // headings: any heavy text at card-title size (17) and up; button labels: heavy text inside a button
  const display = font === 'head' || font === 'serif' || (heavy && (num || fs >= 17));
  if (!display && inPress && heavy) return { family: fonts.headMed, fs: Math.round(fs * 0.88), lh, track: -0.005, serif: true };
  if (display) { fs = Math.round(fs * 0.86); track = -0.01; }
  const family = display ? fonts.serif : fonts[font];
  return { family, fs, lh, track, serif: display };
}
