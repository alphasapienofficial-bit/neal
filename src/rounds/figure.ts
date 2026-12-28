// The moving figure: jointed limbs seen from the side (or front), described per exercise. pose() returns
// simple SVG markup (paths, circles, groups), which Figure.tsx draws with react-native-svg.
/* eslint-disable @typescript-eslint/no-explicit-any, max-len */
type Pt = number[];
const rad = Math.PI / 180, P = (x: number, y: number, a: number, l: number): Pt => [x + Math.sin(a * rad) * l, y + Math.cos(a * rad) * l];
const mix = (a: number, b: number, u: number) => a + (b - a) * u, J = (a: Pt[]) => 'M' + a.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L');
function bend(a: Pt, b: Pt, l1: number, l2: number, dir: number): Pt[] { // a two-bone limb from a towards b
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(Math.abs(l1 - l2) + 1, Math.min(l1 + l2 - 0.2, Math.hypot(dx, dy))), t = Math.atan2(dx, dy) / rad, k = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) / rad;
  return [a, P(a[0], a[1], t + dir * k, l1), P(a[0], a[1], t, d)];
}
const chair = (x: number, front?: number) => (front ? 'M-24 134H24M-22 134V168M22 134V168M-22 134V84H22V134' : `M${x - 15} 84V168M${x - 15} 134H${x + 24}M${x + 22} 134V168`);
const alt = (p: number) => [Math.max(0, Math.sin(p)), Math.max(0, -Math.sin(p))], wave = (p: number) => (1 - Math.cos(p)) / 2;
const key = (a: number[], t: number) => { const i = Math.floor(t) % 4, f = t % 1, u = f * f * (3 - 2 * f); return mix(a[i], a[(i + 1) % 4], u); };
const hopUp = (a: number[], t: number) => (a[Math.floor(t) % 4] === a[(Math.floor(t) + 1) % 4] ? 0 : 6 * Math.sin((t % 1) * Math.PI));
const jab = (s: Pt, u: number): Pt => [mix(s[0] + 17, s[0] + 53, u), mix(s[1] + 12, s[1] + 3, u)];
const stand = { hip: [-4, 83], feet: [[8, 162], [-15, 162]] }, SIT = [-14, 122], FEET = [[26, 162], [26, 162]];
const punch = (beat: number) => ({ beat, f: (p: number) => ({ ...stand, lean: 3, hands: (s: Pt) => alt(p).map((u) => jab(s, u)) }) });
const seatPunch = (beat: number) => ({ beat, f: (p: number) => ({ hip: SIT, feet: FEET, hands: (s: Pt) => alt(p).map((u) => jab(s, u)), prop: chair(-14) }) });
const squat = (x: number, y: number, lean: number) => ({ beat: 2.6, f: (p: number) => { const u = wave(p); return { hip: [mix(-4, x, u), mix(82, y, u)], lean: mix(1, lean, u), feet: [[-2, 162], [-6, 162]], hands: (s: Pt) => [0, 3].map((k) => P(s[0], s[1], mix(8, 88, u), 52 - k)) }; } });
const jack = (w: number, up: number) => ({ beat: 2.6, f: (p: number, t: number) => { const L = [-8, -w, -8, -8], R = [8, 8, 8, w], a = key([12, up, 12, up], t), x = (key(L, t) + key(R, t)) / 2; return { front: 1, hip: [x, 83], feet: [[key(R, t), 162 - hopUp(R, t)], [key(L, t), 162 - hopUp(L, t)]], hands: (s: Pt) => [1, -1].map((k) => P(s[0] + 13 * k, s[1], k * a, 53)) }; } });
const press = (hip: Pt, seat?: number) => ({ beat: 2.4, f: (p: number) => ({ front: 1, hip, ...(seat ? { legs: [1, -1].map((k) => [[7 * k, 122], [12 * k, 130], [12 * k, 162]]), prop: chair(0, 1) } : { feet: [[9, 162], [-9, 162]] }), arms: (s: Pt) => [1, -1].map((k) => { const a = [s[0] + 13 * k, s[1]], e = P(a[0], a[1], k * mix(48, 163, wave(p)), 28); return [a, e, P(e[0], e[1], k * 184, 26)]; }) }) });
const row = (base: any, prop?: string) => ({ beat: 2.2, f: (p: number) => ({ ...base, prop, hands: (s: Pt) => [0, 3].map((k) => [s[0] + mix(52, 12, wave(p)) - k, s[1] + mix(6, 18, wave(p))]) }) });
const bell = ([x, y]: Pt) => `<g class="load"><path stroke-width="4" d="M${x - 6} ${y + 7}C${x - 9} ${y - 5} ${x + 9} ${y - 5} ${x + 6} ${y + 7}"/><circle cx="${x}" cy="${y + 14}" r="10.5" fill="currentColor"/></g>`;
const dumb = ([x, y]: Pt) => `<g class="load"><path stroke-width="4" d="M${x - 9} ${y}H${x + 9}"/><path stroke-width="7" d="M${x - 10} ${y - 5}V${y + 5}M${x + 10} ${y - 5}V${y + 5}"/></g>`;
const mid = (a: Pt[][]): Pt => [(a[0][2][0] + a[1][2][0]) / 2, (a[0][2][1] + a[1][2][1]) / 2], near = (a: Pt[][]) => a[0][2];
const SEAT = { hip: SIT, feet: FEET };
const inKb = (f = mid, dy = 0) => ({ kb: (a: Pt[][]) => { const q = f(a); return [q[0], q[1] + dy]; } }), inDb = { db: 2 }, chest = (s: Pt) => [[s[0] + 17, s[1] + 14], [s[0] + 16, s[1] + 15]], down = (s: Pt) => [[s[0] + 3, s[1] + 52], [s[0] + 1, s[1] + 52]];
const hinge = (carry: any, beat = 3) => ({ beat, f: (p: number) => { const u = wave(p); return { hip: [mix(-4, -22, u), mix(82, 90, u)], lean: mix(1, 62, u), feet: [[0, 162], [-7, 162]], hands: down, ...carry }; } });
const sink = (x: number, y: number, lean: number, hands: any, carry: any) => ({ beat: 3, f: (p: number) => { const u = wave(p); return { hip: [mix(-4, x, u), mix(82, y, u)], lean: mix(1, lean, u), feet: [[-2, 162], [-6, 162]], hands, ...carry }; } });
const rise = (carry: any) => ({ beat: 4.4, f: (p: number) => { const u = wave(p); return { hip: [mix(-24, 10, u), mix(122, 82, u)], lean: 2 + 30 * Math.sin(u * Math.PI), feet: [[12, 162], [9, 162]], hands: chest, prop: chair(-24), ...carry }; } });
const curl = (base: any, prop: string | undefined, carry: any) => ({ beat: 3, f: (p: number) => ({ ...base, prop, arms: (s: Pt) => [0, 3].map((k) => { const e = P(s[0], s[1], 4 - k, 28); return [s, e, P(e[0], e[1], mix(base === SEAT ? 62 : 10, 150, wave(p)), 26)]; }), ...carry }) });
const lift = (base: any, prop: string | undefined, carry: any) => ({ beat: 3, f: (p: number) => ({ ...base, prop, hands: (s: Pt) => [0, 3].map((k) => [mix(s[0] + 17, s[0] + 5, wave(p)) - k, mix(s[1] + 10, s[1] - 51, wave(p))]), ...carry }) });
const lean = (one: number, carry: any) => ({ beat: 2.6, f: (p: number) => ({ hip: [-20, 89], lean: 56, feet: [[0, 162], [-9, 162]], hands: (s: Pt) => { const g = [mix(s[0] + 2, s[0] - 10, wave(p)), mix(s[1] + 52, s[1] + 20, wave(p))]; return [g, one ? [4, 118] : [g[0] - 2, g[1]]]; }, ...carry }) });
const sides = (hip: Pt, seat?: number) => ({ beat: 3, f: (p: number) => ({ front: 1, hip, ...(seat ? { legs: [1, -1].map((k) => [[7 * k, 122], [12 * k, 130], [12 * k, 162]]), prop: chair(0, 1) } : { feet: [[9, 162], [-9, 162]] }), hands: (s: Pt) => [1, -1].map((k) => P(s[0] + 13 * k, s[1], k * mix(10, 88, wave(p)), 52)), ...inDb }) });
const held = (m: any, carry: any) => ({ ...m, f: (p: number, t: number) => ({ ...m.f(p, t), ...carry }) });
const CHAIR_R = 'M36 78V168M36 134H66M64 134V168';

export const MOVES: Record<string, any> = {
  'Kettlebell deadlifts': hinge(inKb()), 'Dumbbell deadlifts': hinge(inDb),
  'Goblet half squats': sink(-12, 92, 16, chest, inKb(mid, -6)), 'Goblet squats': sink(-26, 116, 28, chest, inKb(mid, -6)),
  'Dumbbell half squats': sink(-12, 92, 18, down, inDb), 'Dumbbell squats': sink(-28, 116, 34, down, inDb),
  'Kettlebell swings': { beat: 1.7, f: (p: number) => { const u = wave(p); return { hip: [mix(-22, -2, u), mix(90, 82, u)], lean: mix(56, 0, u), feet: [[2, 162], [-7, 162]], hands: (s: Pt) => [0, 2].map((k) => P(s[0], s[1], mix(-34, 86, u) - k, 53)), kb: (a: Pt[][]) => { const q = mid(a), d = mix(-34, 86, u) * rad; return [q[0] + Math.sin(d) * 8, q[1] + Math.cos(d) * 8 - 8]; } }; } },
  'Kettlebell rows': lean(1, inKb(near)), 'Dumbbell rows': lean(0, inDb),
  'Kettlebell presses': { beat: 3, f: (p: number) => ({ front: 1, hip: [0, 82], feet: [[9, 162], [-9, 162]], arms: (s: Pt) => { const a = [s[0] + 13, s[1]], e = P(a[0], a[1], mix(38, 166, wave(p)), 28), b = [s[0] - 13, s[1]], g = P(b[0], b[1], -14, 28); return [[a, e, P(e[0], e[1], 184, 26)], [b, g, P(g[0], g[1], -6, 26)]]; }, kb: (a: Pt[][]) => [a[0][2][0] + 9, a[0][2][1] - 2] }) },
  'Kettlebell halos': { beat: 4, f: (p: number) => ({ front: 1, hip: [0, 82], feet: [[9, 162], [-9, 162]], hands: (s: Pt) => [1, -1].map((k) => [s[0] + 22 * Math.sin(p) + 4 * k, s[1] - 30 - 14 * Math.cos(p)]), ...inKb(mid, -16) }) },
  'Seated kettlebell curls': curl(SEAT, chair(-14), inKb()), 'Seated kettlebell presses': lift(SEAT, chair(-14), inKb(mid, -14)),
  'Goblet sit to stand': rise(inKb(mid, -6)), 'Dumbbell sit to stand': rise(inDb),
  'Dumbbell curls': curl(stand, undefined, inDb), 'Seated dumbbell curls': curl(SEAT, chair(-14), inDb),
  'Dumbbell presses': held(press([0, 82]), inDb), 'Seated dumbbell presses': held(press([0, 122], 1), inDb),
  'Dumbbell side raises': sides([0, 82]), 'Seated dumbbell side raises': sides([0, 122], 1),
  'Dumbbell squat presses': { beat: 4, f: (p: number) => { const u = wave(p), d = Math.max(0, 1 - u * 2), v = Math.max(0, u * 2 - 1); return { hip: [mix(-4, -26, d), mix(82, 114, d)], lean: mix(0, 24, d), feet: [[-2, 162], [-6, 162]], hands: (s: Pt) => [0, 4].map((k) => [mix(s[0] + 16, s[0] + 5, v) - k, mix(s[1] + 4, s[1] - 51, v)]), ...inDb }; } },
  'Overhead presses': press([0, 82]), 'Seated overhead presses': press([0, 122], 1),
  'Standing rows': row({ ...stand, lean: 3 }), 'Seated rows': row({ hip: SIT, feet: FEET }, chair(-14)),
  'Arm raises': { beat: 3.4, f: (p: number) => ({ ...stand, hands: (s: Pt) => [0, 4].map((k) => P(s[0], s[1], mix(10, 172, wave(p)) - k, 53)) }) },
  'Back kicks': { beat: 2.8, f: (p: number) => ({ hip: [-10, 82], lean: 6 * wave(p) + 2, feet: [P(-10, 82, -mix(2, 34, wave(p)), 80), [-10, 162]], hands: () => [[30, 80], [30, 80]], prop: CHAIR_R }) },
  'March in place': { beat: 1.05, lift: 62, bend: 66, hop: 0, lean: 1, arm: 34, elbow: 28 },
  'Fast march': { beat: 0.74, lift: 66, bend: 70, hop: 0, lean: 2, arm: 38, elbow: 60 },
  'Low march': { beat: 1.4, lift: 36, bend: 40, hop: 0, lean: 1, arm: 22, elbow: 24 },
  'Spot run': { beat: 0.62, lift: 34, bend: 92, hop: 7, lean: 7, arm: 42, elbow: 88 },
  'High knees': { beat: 0.66, lift: 98, bend: 104, hop: 8, lean: 3, arm: 46, elbow: 92 },
  'High knee claps': { beat: 0.86, lift: 100, bend: 98, hop: 5, lean: 10, clap: 1 },
  'Hamstring curls': { beat: 1.5, lift: 3, bend: 108, hop: 0, lean: 4, arm: 20, elbow: 75 },
  'Standing punches': punch(1), 'Fast punches': punch(0.62), 'Slow punches': punch(2),
  'Seated punches': seatPunch(1.1), 'Slow seated punches': seatPunch(2.2),
  'Squats': squat(-28, 116, 36), 'Half squats': squat(-12, 92, 18),
  'Step jacks': jack(32, 166), 'Small step jacks': jack(21, 88),
  'Step touch': { beat: 2.8, f: (p: number, t: number) => { const L = [-22, -22, 8, -22], R = [-8, 22, 22, 22], a = key([15, 62, 15, 62], t), x = (key(L, t) + key(R, t)) / 2; return { front: 1, hip: [x, 83], feet: [[key(R, t), 162 - hopUp(R, t)], [key(L, t), 162 - hopUp(L, t)]], hands: (s: Pt) => [1, -1].map((k) => P(s[0] + 13 * k, s[1], k * a, 52)) }; } },
  'Arm circles': { beat: 1.6, f: (p: number) => ({ front: 1, hip: [0, 82], feet: [[9, 162], [-9, 162]], hands: (s: Pt) => [1, -1].map((k) => [s[0] + k * (61 + 3 * Math.cos(p)), s[1] + 11 * Math.sin(p)]) }) },
  'Shoulder rolls': { beat: 2.4, f: (p: number) => ({ front: 1, hip: [0, 82], feet: [[9, 162], [-9, 162]], rise: 9 * wave(p), hands: (s: Pt) => [1, -1].map((k) => [s[0] + k * (20 - 4 * Math.sin(p)), s[1] + 52]) }) },
  'Knee to elbow': { beat: 1.9, f: (p: number) => { const u = alt(p), m = Math.max(...u); return { hip: [-6, 82], lean: mix(0, 24, m), feet: u.map((v) => { const k = P(-6, 82, 108 * v, 40); return P(k[0], k[1], 6 * v, 40); }), arms: (s: Pt) => [u[1], u[0]].map((v) => { const e = P(s[0], s[1], mix(118, 38, v), 28); return [s, e, P(e[0], e[1], mix(222, 184, v), 26)]; }) }; } },
  'Wall push-ups': { beat: 2.6, f: (p: number) => { const a = mix(12, 24, wave(p)), h = P(-28, 162, 180 - a, 80); return { hip: h, lean: a, feet: [[-28, 162], [-28, 162]], hands: () => [[50, 48], [50, 48]], prop: 'M58 4V168' }; } },
  'Glute bridges': { beat: 2.8, wide: 1, f: (p: number) => { const a = mix(0, 27, wave(p)); return { hip: [-46 + 46 * Math.cos(a * rad), 157 - 46 * Math.sin(a * rad)], lean: -90 - a, head: [-70, 153], feet: [[38, 162], [34, 162]], hands: () => [[7, 162], [7, 162]] }; } },
  'Reverse lunges': { beat: 4, f: (p: number) => { const u = alt(p), m = Math.max(...u); return { hip: [mix(2, -10, m), mix(83, 113, m)], lean: 4, feet: u.map((v) => [mix(8, -46, v), 162 - 5 * Math.sin(v * Math.PI)]), hands: (s: Pt) => [[s[0] + 18, s[1] + 18], [s[0] + 20, s[1] + 19]] }; } },
  'Plank': { beat: 3, wide: 1, f: (p: number) => ({ hip: [2, 143.5 + 1.2 * Math.sin(p)], lean: 78, feet: [[-76, 160], [-76, 160]], hands: (s: Pt) => [[s[0] + 26, 161], [s[0] + 26, 161]] }) },
  'Seated march': { beat: 1.6, f: (p: number) => ({ hip: SIT, feet: alt(p).map((u) => [26 - 4 * u, 162 - 26 * u]), hands: () => [[8, 116], [6, 116]], prop: chair(-14) }) },
  'Seated leg extensions': { beat: 4, f: (p: number) => ({ hip: SIT, feet: alt(p).map((u) => P(26, 122, 82 * u, 40)), hands: () => [[-2, 120], [-4, 120]], prop: chair(-14) }) },
  'Seated arm raises': { beat: 3.6, f: (p: number) => ({ hip: SIT, feet: FEET, hands: (s: Pt) => [0, 4].map((k) => P(s[0], s[1], mix(24, 172, wave(p)) - k, 53)), prop: chair(-14) }) },
  'Seated heel raises': { beat: 2, f: (p: number) => { const y = 162 - 11 * wave(p); return { hip: SIT, feet: [[26, y], [26, y]], toes: [[40, 165], [40, 165]], hands: () => [[6, 114], [4, 114]], prop: chair(-14) }; } },
  'Deep breathing': { beat: 6, f: (p: number) => { const u = wave(p); return { hip: SIT, lean: -5 * u, feet: FEET, hands: () => [[2 + 5 * u, 104], [1 + 5 * u, 98]], prop: chair(-14), spark: Math.sin(p) < -0.15 ? 'M8 50H20M8 56L18 61' : '' }; } },
  'Seated jacks': { beat: 2.2, f: (p: number) => { const u = wave(p); return { front: 1, hip: [0, 122], legs: [1, -1].map((k) => [[7 * k, 122], [mix(12, 19, u) * k, 130], [mix(11, 31, u) * k, 162]]), hands: (s: Pt) => [1, -1].map((k) => P(s[0] + 13 * k, s[1], k * mix(14, 166, u), 53)), prop: chair(0, 1) }; } },
  'Thigh squeezes': { beat: 4, wide: 1, f: (p: number) => { const u = wave(p); return { hip: [-30, 157], lean: -14, feet: [[mix(46, 49.8, u), 158], [49.8, 158]], toes: [[mix(54, 49, u), 144], [52, 144]], hands: () => [[-64, 160], [-62, 160]], spark: u > 0.6 ? 'M-8 138V130M4 137V128M16 138V130' : '' }; } },
  'Ankle pumps': { beat: 1.8, wide: 1, f: (p: number) => { const t = P(49.8, 158, mix(112, 196, wave(p)), 15); return { hip: [-30, 157], lean: -14, feet: [[49.8, 158], [49.8, 158]], toes: [t, t], hands: () => [[-64, 160], [-62, 160]] }; } },
  'Straight leg raises': { beat: 3.4, wide: 1, f: (p: number) => ({ hip: [-2, 157], lean: -90, feet: [P(-2, 157, mix(91, 132, wave(p)), 80), [40, 162]], hands: () => [[6, 161], [6, 161]] }) },
  'Side-lying leg raises': { beat: 3, wide: 1, f: (p: number) => ({ hip: [-2, 155], lean: -87, feet: [P(-2, 153, mix(93, 124, wave(p)), 80), [78, 160]], arms: (s: Pt) => [[s, [-34, 140], [-26, 161]], [s, [-62, 160], [-76, 160]]] }) },
  'Standing side leg raises': { beat: 2.8, f: (p: number) => ({ front: 1, hip: [0, 82], feet: [P(7, 82, mix(4, 40, wave(p)), 80), [-7, 162]], hands: (s: Pt) => [[s[0] + 20, s[1] + 46], [-52, 52]], prop: 'M-60 4V168' }) },
  'Sit to stand': { beat: 4.4, f: (p: number) => { const u = wave(p); return { hip: [mix(-24, 10, u), mix(122, 82, u)], lean: 2 + 30 * Math.sin(u * Math.PI), feet: [[12, 162], [9, 162]], hands: (s: Pt) => [[s[0] + 34, s[1] + 22], [s[0] + 32, s[1] + 23]], prop: chair(-24) }; } },
  'Slow march with chair': { beat: 2.2, f: (p: number) => ({ hip: [-14, 82], feet: alt(p).map((u) => { const k = P(-14, 82, 48 * u, 40); return P(k[0], k[1], -4 * u, 40); }), hands: () => [[30, 80], [30, 80]], prop: CHAIR_R }) },
  'Standing heel raises': { beat: 2.6, f: (p: number) => { const y = 11 * wave(p); return { hip: [-14, 82 - y], feet: [[-14, 162 - y], [-14, 162 - y]], toes: [[0, 165], [0, 165]], hands: () => [[30, 80], [30, 80]], prop: CHAIR_R }; } },
};
MOVES['Kettlebell bridges'] = held(MOVES['Glute bridges'], { hands: (s: Pt) => [[s[0] + 40, s[1] - 14], [s[0] + 38, s[1] - 14]], kb: (a: Pt[][], h: Pt) => [h[0] + 2, h[1] - 34] });
MOVES['Dumbbell bridges'] = held(MOVES['Glute bridges'], { hands: (s: Pt) => [[s[0] + 40, s[1] - 14], [s[0] + 38, s[1] - 14]], db: (a: Pt[][], h: Pt) => [h[0] + 2, h[1] - 15] });
MOVES['Dumbbell reverse lunges'] = held(MOVES['Reverse lunges'], { hands: down, ...inDb });

const line = (w?: number) => `<path stroke-width="3" opacity=".35" d="M${w ? '-88 169H88' : '-44 169H44'}"/>`;
function body(m: any, sec: number) { // draws one described pose; index 0 is the near limb
  const t = (sec / m.beat) * 4, q = m.f((t * Math.PI) / 2, t), F = q.front, h = q.hip, up = 180 - (q.lean || 0), n = P(h[0], h[1], up, 46), s = [n[0], n[1] - (q.rise || 0)], hd = q.head || P(n[0], n[1], up, 23), k = [1, -1];
  const legs: Pt[][] = q.legs || q.feet.map((f: Pt, i: number) => bend([h[0] + (F ? 7 * k[i] : 0), h[1]], f, 40, 40, F ? k[i] : 1));
  const arms: Pt[][] = q.arms ? q.arms(s) : q.hands(s).map((g: Pt, i: number) => bend([s[0] + (F ? 13 * k[i] : 0), s[1]], g, 28, 26, F ? k[i] : -1));
  const limb = (i: number) => `<path d="${J(legs[i])}"/>` + (q.toes ? `<path stroke-width="8" d="${J([legs[i][2], q.toes[i]])}"/>` : ''), arm = (i: number) => `<path d="${J(arms[i])}"/>`;
  const trunk = F ? `<path fill="currentColor" d="${J([[s[0] - 11, s[1] + 2], [s[0] + 11, s[1] + 2], [h[0] + 6, h[1]], [h[0] - 6, h[1]]])}Z"/>` : `<path stroke-width="15" d="${J([h, s])}"/>`;
  return (q.prop ? `<path stroke-width="4" opacity=".4" d="${q.prop}"/>` : '') + (F ? limb(1) + arm(1) : `<g opacity=".45">${limb(1)}${arm(1)}</g>`) + limb(0) + trunk + arm(0) + `<circle cx="${hd[0]}" cy="${hd[1]}" r="12" fill="currentColor"/>` + (q.kb ? bell(q.kb(arms, h)) : '') + (q.db ? arms.map((a) => dumb(q.db === 2 ? [a[2][0], a[2][1]] : q.db(arms, h))).slice(0, q.db === 2 ? 2 : 1).join('') : '') + (q.spark ? `<path stroke-width="4" d="${q.spark}"/>` : '') + line(m.wide);
}
export function pose(m: any, sec: number) {
  if (!m) return '';
  if (m.f) return body(m, sec);
  const p = (sec / m.beat) * Math.PI * 2, up = [Math.max(0, Math.sin(p)), Math.max(0, -Math.sin(p))];
  const hx = -4, hy = 82 - m.hop * Math.max(...up), s = P(hx, hy, 180 - m.lean, 46), h = P(s[0], s[1], 180 - m.lean, 23);
  const leg = (u: number) => { const k = P(hx, hy, m.lift * u, 40); return J([[hx, hy], k, P(k[0], k[1], m.lift * u - m.bend * u, 40)]); };
  let arms: string[], spark = '';
  if (m.clap) {
    const u = Math.max(...up) ** 1.5, x = hx + 16 + 12 * u, y = (hy - 44) * (1 - u) + (hy + 13) * u;
    arms = [0, 1].map((i) => { // two-bone reach towards the hands' target
      const gap = (1 - u) * (i ? 16 : -10), tx = x + gap + 4, ty = y + gap * 0.4, dx = tx - s[0], dy = ty - s[1], d = Math.min(59.5, Math.hypot(dx, dy)), a = Math.atan2(dx, dy) / rad, b = Math.acos(d / 60) / rad, e = P(s[0], s[1], a - b, 30);
      return J([s, e, P(e[0], e[1], a + b, 30)]);
    });
    if (u > 0.86) spark = '<path stroke-width="4" d="M' + [[16, 8, 22, 14], [8, 14, 10, 22], [20, -1, 28, 0]].map((q) => `${x + q[0]} ${y + q[1]}L${x + q[2]} ${y + q[3]}`).join('M') + '"/>';
  } else arms = [1, -1].map((k) => { const a = -k * Math.sin(p) * m.arm, e = P(s[0], s[1], a, 28); return J([s, e, P(e[0], e[1], a + m.elbow, 26)]); });
  return `<g opacity=".45"><path d="${leg(up[1])}"/><path d="${arms[1]}"/></g><path d="${leg(up[0])}"/><path stroke-width="15" d="${J([[hx, hy], s])}"/><path d="${arms[0]}"/><circle cx="${h[0]}" cy="${h[1]}" r="12" fill="currentColor"/>${spark}<path stroke-width="3" opacity=".35" d="M-44 169H44"/>`;
}

// The markup as a flat list of shapes, each with the opacity and colour of the groups it sits in.
export type Shape = { t: 'path'; d: string; sw: number; op: number; fill: boolean; load: boolean } | { t: 'circle'; cx: number; cy: number; r: number; op: number; load: boolean };
export function shapes(markup: string): Shape[] {
  const out: Shape[] = [], stack: { op: number; load: boolean }[] = [{ op: 1, load: false }];
  const re = /<(\/?)(\w+)([^>]*?)(\/?)>/g;
  let m: RegExpExecArray | null;
  const attr = (s: string, n: string) => { const r = new RegExp(`${n}="([^"]*)"`).exec(s); return r ? r[1] : undefined; };
  while ((m = re.exec(markup))) {
    const [, close, tag, a] = m, top = stack[stack.length - 1];
    if (tag === 'g') {
      if (close) stack.pop();
      else stack.push({ op: top.op * (Number(attr(a, 'opacity') ?? 1)), load: top.load || attr(a, 'class') === 'load' });
      continue;
    }
    const op = top.op * Number(attr(a, 'opacity') ?? 1);
    if (tag === 'path') out.push({ t: 'path', d: attr(a, 'd') || '', sw: Number(attr(a, 'stroke-width') ?? 11), op, fill: attr(a, 'fill') === 'currentColor', load: top.load });
    else if (tag === 'circle') out.push({ t: 'circle', cx: Number(attr(a, 'cx')), cy: Number(attr(a, 'cy')), r: Number(attr(a, 'r')), op, load: top.load });
  }
  return out;
}
