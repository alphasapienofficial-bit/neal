import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../constants/theme';

export const FLAME = 'M12 3c.6 3.3 5.7 5.8 5.7 11.1A5.7 5.7 0 0 1 6.3 14c0-2.4 1.2-3.9 2.4-5.1.2 1.8 1 3 2.2 3.4C10.5 9 11 5.4 12 3z';

// Stroke icons on a 24 grid. Filled ones are marked with `fill`.
const ICONS: Record<string, { d?: string[]; fill?: boolean; draw?: (c: string, w: number) => React.ReactNode }> = {
  plus: { d: ['M12 5v14', 'M5 12h14'] },
  minus: { d: ['M5 12h14'] },
  check: { d: ['m5 12.5 4.5 4.5L19 7.5'] },
  close: { d: ['M6 6l12 12', 'M18 6 6 18'] },
  chev: { d: ['m9 5 7 7-7 7'] },
  chevDown: { d: ['m6 9 6 6 6-6'] },
  chevUp: { d: ['m6 15 6-6 6 6'] },
  repeat: { d: ['m17 2 3 3-3 3', 'M3 11V9a4 4 0 0 1 4-4h13', 'm7 22-3-3 3-3', 'M21 13v2a4 4 0 0 1-4 4H4'] },
  menu2: { d: ['M4 8h16', 'M9 16h11'] },
  back: { d: ['m15 5-7 7 7 7'] },
  up: { d: ['m6 14 6-6 6 6'] },
  down: { d: ['m6 10 6 6 6-6'] },
  menu: { d: ['M4 7h16', 'M7 12h13', 'M10 17h10'] },
  search: { draw: (c, w) => <><Circle cx="11" cy="11" r="6.5" stroke={c} strokeWidth={w} fill="none" /><Path d="m20 20-4.2-4.2" stroke={c} strokeWidth={w} strokeLinecap="round" /></> },
  play: { fill: true, d: ['M8.5 5.8v12.4a1 1 0 0 0 1.5.86l10-6.2a1 1 0 0 0 0-1.72l-10-6.2a1 1 0 0 0-1.5.86Z'] },
  pause: { fill: true, draw: (c) => <><Rect x="7" y="5" width="3.6" height="14" rx="1.2" fill={c} /><Rect x="13.4" y="5" width="3.6" height="14" rx="1.2" fill={c} /></> },
  skip: { fill: true, d: ['M6 5.5v13l9-6.5Z', 'M16.5 5h2v14h-2z'] },
  reset: { d: ['M4 12a8 8 0 1 0 2.5-5.8', 'M4 4v4h4'] },
  flame: { fill: true, d: [FLAME] },
  lock: { draw: (c, w) => <><Rect x="5" y="10.5" width="14" height="10" rx="3" stroke={c} strokeWidth={w} fill="none" /><Path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" stroke={c} strokeWidth={w} fill="none" strokeLinecap="round" /></> },
  home: { d: ['M4 11 12 4l8 7', 'M6 9.5V20h12V9.5'] },
  timer: { draw: (c, w) => <><Circle cx="12" cy="13" r="7.5" stroke={c} strokeWidth={w} fill="none" /><Path d="M12 9v4l2.5 2M9.5 3h5" stroke={c} strokeWidth={w} strokeLinecap="round" fill="none" /></> },
  dumbbell: { d: ['M7 7v10', 'M4 9.5v5', 'M17 7v10', 'M20 9.5v5', 'M7 12h10'] },
  bowl: { d: ['M3.5 11h17a8.5 8.5 0 0 1-17 0Z', 'M9 7c0-1.4 1-1.9 1-3.2', 'M13.5 7c0-1.4 1-1.9 1-3.2'] },
  bolt: { d: ['M13 2 5 13h6l-1 9 8-11h-6z'] },
  plans: { draw: (c, w) => <><Rect x="4" y="4" width="16" height="16" rx="4" stroke={c} strokeWidth={w} fill="none" /><Path d="M8 9.5h8M8 14h5" stroke={c} strokeWidth={w} strokeLinecap="round" /></> },
  trash: { d: ['M5 7h14', 'M9 7V5h6v2', 'M7 7l1 12h8l1-12'] },
  edit: { d: ['M4 20h4L19 9l-4-4L4 16z'] },
  star: { fill: true, d: ['m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z'] },
  arrow: { d: ['M5 12h14', 'm13 6 6 6-6 6'] },
  spark: { fill: true, d: ['M12 2.5c.5 4.6 2.9 7 7.5 7.5-4.6.5-7 2.9-7.5 7.5-.5-4.6-2.9-7-7.5-7.5 4.6-.5 7-2.9 7.5-7.5Z', 'M19 15.5c.2 1.8 1.2 2.8 3 3-1.8.2-2.8 1.2-3 3-.2-1.8-1.2-2.8-3-3 1.8-.2 2.8-1.2 3-3Z'] },
  arrowUp: { d: ['M12 19V5', 'm6 11 6-6 6 6'] },
  cal: { draw: (c, w) => <><Rect x="4" y="5.5" width="16" height="14.5" rx="3" stroke={c} strokeWidth={w} fill="none" /><Path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" stroke={c} strokeWidth={w} strokeLinecap="round" /></> },
  stop: { fill: true, draw: (c) => <Rect x="6" y="6" width="12" height="12" rx="2.5" fill={c} /> },
  plus1: { d: ['M12 5v14', 'M5 12h14'] },
  sun: { draw: (c, w) => <><Circle cx="12" cy="12" r="4" fill={c} /><Path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke={c} strokeWidth={w} strokeLinecap="round" /></> },
  sunrise: { d: ['M3 17h18', 'M6 17a6 6 0 0 1 12 0', 'M12 5v2', 'M5.6 8.6 7 10', 'M18.4 8.6 17 10'] },
  moon: { fill: true, d: ['M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z'] },
  heart: { fill: true, d: ['M12 21s-7-4.4-9.3-9A5 5 0 0 1 12 6.6 5 5 0 0 1 21.3 12C19 16.6 12 21 12 21z'] },
  walk: { d: ['M9.5 21l2-6.5 2.5 2.5V21', 'M8 12.5l1.5-5 3 .5 2 3 2.5 1', 'M12.5 8 11 14.5'], draw: undefined },
  bell: { d: ['M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z', 'M10 20.5a2 2 0 0 0 4 0'] },
  download: { d: ['M12 4v11', 'm7 10 5 5 5-5', 'M5 20h14'] },
  doc: { d: ['M7 3h7l4 4v14H7z', 'M14 3v4h4', 'M10 12h5M10 16h5'] },
  mail: { draw: (c, w) => <><Rect x="3.5" y="6" width="17" height="12" rx="2.5" stroke={c} strokeWidth={w} fill="none" /><Path d="m4.5 7.5 7.5 6 7.5-6" stroke={c} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" /></> },
  grip: { fill: true, draw: (c) => <>{[5, 10, 15].map((y) => [8, 14].map((x) => <Circle key={`${x}${y}`} cx={x} cy={y + 2} r={1.6} fill={c} />))}</> },
};

type Props = { name: keyof typeof ICONS | string; size?: number; color?: string; width?: number };
export function Icon({ name, size = 22, color = colors.fg, width = 2 }: Props) {
  const ic = ICONS[name] || ICONS.plus;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {ic.draw
        ? ic.draw(color, width)
        : (ic.d || []).map((d, i) => ic.fill
          ? <Path key={i} d={d} fill={color} />
          : <Path key={i} d={d} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
    </Svg>
  );
}
