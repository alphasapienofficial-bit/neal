// Light mode for the whole app, without touching every screen: in light mode, neutral colours (black, white and
// the greys between) are mirrored as they reach the screen, and colours with a hue (ember, green, indigo, sky)
// stay as they are. Black backgrounds become off-white, white text near-black, a white button with black text a
// dark button with light text, so every pairing keeps its contrast. Shadows are left alone.
//
// It works by wrapping React's element creation once at start-up: native views (View, Text, TextInput…) get their
// style colours mirrored, and SVG shapes their fill, stroke and stop colours. Dark mode passes straight through.
import React from 'react';
import * as Svg from 'react-native-svg';

let light = false;
export const isLight = () => light;
export const setLight = (v: boolean) => { light = v; };

const memo = new Map<string, string>();
const hex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');

// one colour: neutral greys are mirrored (opaque ones onto a soft off-white scale), anything with a hue is kept
export function mirror(c: string): string {
  const hit = memo.get(c);
  if (hit !== undefined) return hit;
  let out = c;
  let r = -1, g = 0, b = 0, a = 1;
  const s = c.trim().toLowerCase();
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^#([0-9a-f]{3})$/))) { r = parseInt(m[1][0] + m[1][0], 16); g = parseInt(m[1][1] + m[1][1], 16); b = parseInt(m[1][2] + m[1][2], 16); }
  else if ((m = s.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/))) { r = parseInt(m[1].slice(0, 2), 16); g = parseInt(m[1].slice(2, 4), 16); b = parseInt(m[1].slice(4, 6), 16); if (m[2]) a = parseInt(m[2], 16) / 255; }
  else if ((m = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/))) { r = +m[1]; g = +m[2]; b = +m[3]; a = m[4] !== undefined ? +m[4] : 1; }
  else if (s === 'white') { r = g = b = 255; } else if (s === 'black') { r = g = b = 0; }
  if (r >= 0 && Math.max(r, g, b) - Math.min(r, g, b) <= 16) {
    if (a >= 0.999) { // opaque grey: black > #F5F5F7 … white > #0A0A0A
      const f = (v: number) => 245 - v * 0.96;
      out = `#${hex(f(r))}${hex(f(g))}${hex(f(b) + 2)}`;
    } else out = `rgba(${255 - r},${255 - g},${255 - b},${a})`; // a see-through tint flips between white and black
  }
  memo.set(c, out);
  return out;
}

const STYLE_KEYS = ['color', 'backgroundColor', 'borderColor', 'borderTopColor', 'borderBottomColor', 'borderLeftColor', 'borderRightColor', 'borderStartColor', 'borderEndColor', 'tintColor', 'textDecorationColor', 'overlayColor'];
const PROP_KEYS = ['color', 'placeholderTextColor', 'selectionColor', 'cursorColor', 'underlineColorAndroid', 'tintColor', 'backgroundColor'];
const SVG_KEYS = ['fill', 'stroke', 'stopColor', 'color'];

const done = new WeakMap<object, unknown>();
function style(st: unknown): unknown {
  if (!st || typeof st !== 'object') return st;
  if (Array.isArray(st)) return st.map(style);
  const cached = done.get(st as object);
  if (cached) return cached;
  let out: Record<string, unknown> | null = null;
  for (const k of STYLE_KEYS) {
    const v = (st as Record<string, unknown>)[k];
    if (typeof v === 'string') { const n = mirror(v); if (n !== v) { out = out || { ...(st as object) }; out[k] = n; } }
  }
  const res = out || st;
  done.set(st as object, res);
  return res;
}
function props(p: Record<string, unknown> | null, keys: string[], withStyle: boolean) {
  if (!p) return p;
  let out: Record<string, unknown> | null = null;
  for (const k of keys) {
    const v = p[k];
    if (typeof v === 'string' && v[0] !== 'u') { const n = mirror(v); if (n !== v) { out = out || { ...p }; out[k] = n; } } // url(#…) gradients are left as they are
  }
  if (withStyle && p.style) { const s = style(p.style); if (s !== p.style) { out = out || { ...p }; out.style = s; } }
  return out || p;
}

const SVG_TYPES = new Set<unknown>(['Svg', 'Path', 'Circle', 'Rect', 'Ellipse', 'Line', 'Polygon', 'Polyline', 'G', 'Stop', 'Text', 'TSpan'].map((n) => (Svg as Record<string, unknown>)[n]).filter(Boolean));
function adapt(type: unknown, p: Record<string, unknown> | null) {
  if (!light || !p) return p;
  if (typeof type === 'string') return props(p, PROP_KEYS, true); // a native view
  if (SVG_TYPES.has(type)) return props(p, SVG_KEYS, false);
  return p;
}

// wrap element creation once
type Fn = (...a: unknown[]) => unknown;
function wrap(mod: Record<string, unknown> | undefined, name: string) {
  const orig = mod?.[name] as Fn | undefined;
  if (!orig || (orig as { __mirror?: boolean }).__mirror) return;
  const f = ((type: unknown, p: Record<string, unknown> | null, ...rest: unknown[]) => orig(type, adapt(type, p), ...rest)) as Fn & { __mirror?: boolean };
  f.__mirror = true;
  try { mod![name] = f; } catch { /* read-only: light mode then only reaches what can be wrapped */ }
}
/* eslint-disable @typescript-eslint/no-require-imports */
declare const require: (m: string) => Record<string, unknown>; // Metro's require, so the shared module itself is wrapped
try { const rt = require('react/jsx-runtime'); wrap(rt, 'jsx'); wrap(rt, 'jsxs'); } catch { /* not used */ }
try { const rt = require('react/jsx-dev-runtime'); wrap(rt, 'jsxDEV'); } catch { /* not used */ }
wrap(React as unknown as Record<string, unknown>, 'createElement');
