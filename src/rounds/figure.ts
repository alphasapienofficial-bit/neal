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

// ---------- keyframed moves ----------
// Each move is a loop of poses, eased from one to the next. A pose names the hip, the trunk's lean, where the feet
// and hands go (or whole legs and arms), and optionally the head and toes. Side view unless front is set; the head
// faces +x. Lying on the back: lean -90, head to the left. Face down or on all fours: lean near 90, head right.
type K = { front?: number; kd?: number; ed?: number; hip: Pt; lean?: number; feet?: Pt[]; hands?: Pt[]; legs?: Pt[][]; arms?: Pt[][]; head?: Pt; toes?: Pt[]; rise?: number; dbAt?: Pt };
const lerp = (a: any, b: any, u: number): any => (typeof a === 'number' ? mix(a, b, u) : Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], u)) : a);
function kf(beat: number, frames: K[], extra: any = {}, wide?: number) {
  return { beat, wide, f: (_p: number, t: number) => {
    const n = frames.length, x = ((t / 4) % 1) * n, i = Math.floor(x) % n, f0 = x - Math.floor(x), u = f0 * f0 * (3 - 2 * f0);
    const A: any = frames[i], B: any = frames[(i + 1) % n], q: any = {};
    for (const k of Object.keys(A)) q[k] = k in B ? lerp(A[k], B[k], u) : A[k];
    if (q.hands) { const h = q.hands; q.hands = () => h; }
    if (q.arms) { const a = q.arms; q.arms = () => a; }
    return { ...q, ...(typeof extra === 'function' ? extra(q) : extra) };
  } };
}
const ST: K = { hip: [-4, 82], lean: 1, feet: [[2, 162], [-6, 162]], hands: [[0, 88], [-2, 88]] }; // standing, side
const FR: K = { front: 1, hip: [0, 82], lean: 0, feet: [[9, 162], [-9, 162]], hands: [[16, 134], [-16, 134]] }; // standing, front
const dbH = { db: 2 }, dbMid = { db: (a: Pt[][]) => mid(a) }, dbNear = { db: (a: Pt[][]) => near(a) };
const sh = (k: K): Pt => P(k.hip[0], k.hip[1], 180 - (k.lean || 0), 46); // the shoulder of a pose
// planks and push-ups: the body is a straight line from the feet (or knees) at angle th
const line2 = (fx: number, th: number, fy = 160, len = 80) => { const c = Math.cos(th * rad), sn = Math.sin(th * rad); return { hip: [fx + len * c, fy - len * sn], lean: 90 - th }; };
const plankUp = (dx = 0): K => ({ ...line2(-68 + dx, 23.4), feet: [[-68 + dx, 160], [-68 + dx, 160]], hands: [[50 + dx, 162], [48 + dx, 162]] });
const plankDown = (dx = 0): K => ({ ...line2(-68 + dx, 8), feet: [[-68 + dx, 160], [-68 + dx, 160]], hands: [[50 + dx, 162], [48 + dx, 162]] });
const kneeLeg = (h: Pt): Pt[][] => [[h, [-22, 160], [-54, 140]], [h, [-22, 160], [-54, 140]]];
const kneeUp = (): K => { const b = line2(-22, 35.6, 160, 40); return { ...b, legs: kneeLeg(b.hip), hands: [[50, 162], [48, 162]] }; };
const kneeDown = (): K => { const b = line2(-22, 12, 160, 40); return { ...b, legs: kneeLeg(b.hip), hands: [[50, 162], [48, 162]] }; };
// lying on the back (head left), knees bent
const SUP: K = { ed: 1, hip: [0, 157], lean: -90, feet: [[34, 162], [30, 162]], hands: [[6, 161], [4, 161]] };
const sup = (lean: number, o: Partial<K> = {}): K => ({ ...SUP, lean, ...o });
// face down (head right)
const PRONE: K = { hip: [0, 158], lean: 90, feet: [[-80, 162], [-80, 162]], hands: [[60, 162], [58, 162]] };
// on all fours (head right)
const QH: Pt = [-22, 116];
const QUAD: K = { hip: QH, lean: 84, legs: [[QH, [-22, 157], [-62, 161]], [QH, [-22, 157], [-62, 161]]], hands: [[26, 162], [24, 162]] };
const quad = (o: Partial<K>): K => ({ ...QUAD, ...o });
// squats and lunges
const SQ: K = { hip: [-26, 116], lean: 32, feet: [[-2, 162], [-6, 162]], hands: [[24, 92], [22, 93]] };
const chestH = (k: K): Pt[] => { const s0 = sh(k); return [[s0[0] + 17, s0[1] + 14], [s0[0] + 16, s0[1] + 15]]; };
const downH = (k: K): Pt[] => { const s0 = sh(k); return [[s0[0] + 3, s0[1] + 52], [s0[0] + 1, s0[1] + 52]]; };
const LUNGE_F = (i: number, o: Partial<K> = {}): K => ({ hip: [10, 113], lean: 3, feet: i ? [[-26, 162], [46, 162]] : [[46, 162], [-26, 162]], hands: [[18, 128], [16, 129]], ...o });
const LUNGE_B = (i: number, o: Partial<K> = {}): K => ({ hip: [-6, 113], lean: 4, feet: i ? [[-50, 162], [10, 162]] : [[10, 162], [-50, 162]], hands: [[6, 130], [4, 131]], ...o });
// side lunges: the near leg (index 0) always stays on the right, so the legs never cross
const LAT = (k: number, deep = 0, o: Partial<K> = {}): K => ({ front: 1, hip: [-26 * k - 8 * deep * k, 112 + 18 * deep], lean: 6 * k, feet: k > 0 ? [[52, 162], [-34, 162]] : [[34, 162], [-52, 162]], hands: [[-26 * k + 14, 120], [-26 * k - 14, 120]], ...o });
const hingeK = (u: number, o: Partial<K> = {}): K => ({ hip: [mix(-4, -22, u), mix(82, 90, u)], lean: mix(1, 64, u), feet: [[0, 162], [-7, 162]], ...o });
const withHands = (k: K, f: (k: K) => Pt[]): K => ({ ...k, hands: f(k) });
const sitV: K = { hip: [-12, 150], lean: -22, legs: [[[-12, 150], [18, 122], [44, 146]], [[-12, 150], [16, 123], [42, 147]]], hands: [[22, 118], [20, 118]] };

const NEW: Record<string, any> = {
  // chest, shoulders, triceps
  'Push Up': kf(2.4, [plankUp(), plankDown()], {}, 1),
  'Wide Push-Ups': kf(2.4, [plankUp(), plankDown()], {}, 1),
  'Close-Grip Push-Up': kf(2.4, [plankUp(-4), plankDown(-4)], {}, 1),
  'Bodyweight Knee Push Ups': kf(2.4, [kneeUp(), kneeDown()], {}, 1),
  'Pike Push-Up': kf(2.6, [{ hip: [0, 92], lean: 138, feet: [[-40, 160], [-40, 160]], hands: [[40, 162], [38, 162]] }, { hip: [6, 100], lean: 150, feet: [[-40, 160], [-40, 160]], hands: [[40, 162], [38, 162]] }], {}, 1),
  'Hand Plank': kf(3, [plankUp(), { ...plankUp(), hip: [plankUp().hip[0], plankUp().hip[1] + 1.5] }], {}, 1),
  'Prone Y-T Raises': kf(2.6, [{ ...PRONE, hands: [[96, 162], [94, 162]] }, { ...PRONE, lean: 84, hands: [[98, 138], [96, 138]] }], {}, 1),
  'Supermans': kf(2.8, [PRONE, { ...PRONE, lean: 80, feet: [[-78, 146], [-78, 146]], hands: [[100, 140], [98, 140]] }], {}, 1),
  // core
  'Crunches': kf(2.4, [sup(-90, { hands: [[-6, 150], [-8, 150]] }), sup(-62, { hands: [[14, 138], [12, 138]] })], {}, 1),
  'Sit-Up': kf(3.2, [sup(-90, { hands: [[-36, 148], [-38, 148]] }), sup(-14, { hands: [[30, 120], [28, 120]] })], {}, 1),
  'Reverse Crunch': kf(2.6, [sup(-90, { feet: [[40, 130], [38, 130]] }), sup(-96, { hip: [4, 150], feet: [[-8, 106], [-10, 106]] })], {}, 1),
  'Bicycle Crunches': kf(2, [sup(-70, { feet: [[62, 136], [8, 112]], hands: [[-40, 112], [-42, 112]] }), sup(-70, { feet: [[8, 112], [62, 136]], hands: [[-40, 112], [-42, 112]] })], {}, 1),
  'Dead Bug': kf(4, [sup(-90, { feet: [[40, 117], [38, 117]], hands: [[-46, 104], [-48, 104]] }), sup(-90, { feet: [[78, 150], [38, 117]], hands: [[-46, 104], [-98, 152]] }), sup(-90, { feet: [[40, 117], [38, 117]], hands: [[-46, 104], [-48, 104]] }), sup(-90, { feet: [[40, 117], [78, 150]], hands: [[-98, 152], [-48, 104]] })], {}, 1),
  'Lying Leg Raise, straight legs': { beat: 3, wide: 1, f: (p: number) => { const a = mix(91, 178, wave(p)); return { hip: [0, 157], lean: -90, ed: 1, feet: [P(0, 157, a, 80), P(0, 157, a - 2, 80)], hands: () => [[8, 161], [6, 161]] }; } },
  'Hollow Body Hold': kf(3, [sup(-74, { feet: [[76, 138], [74, 138]], hands: [[-98, 128], [-100, 128]] }), sup(-70, { feet: [[76, 134], [74, 134]], hands: [[-96, 124], [-98, 124]] })], {}, 1),
  'V-Up': kf(2.8, [sup(-90, { feet: [[80, 160], [78, 160]], hands: [[-98, 158], [-100, 158]] }), sup(-38, { hip: [0, 160], feet: [[42, 92], [40, 92]], hands: [[34, 92], [32, 92]] })], {}, 1),
  'Bodyweight Russian Twist': kf(2.2, [{ ...sitV, hands: [[34, 128], [30, 128]] }, { ...sitV, hands: [[-2, 112], [-4, 112]] }], {}, 1),
  'Front Plank on Elbows': MOVES['Plank'],
  'Elbow Side Plank': { beat: 3, wide: 1, f: (p: number) => ({ hip: [2, 140 - 6 * wave(p)], lean: 78, feet: [[-76, 160], [-76, 160]], hands: (s: Pt) => [[s[0] + 26, 161], [s[0] - 4, s[1] - 52]] }) },
  'Mountain Climber': kf(1.4, [{ ...plankUp(), feet: [[-14, 148], [-68, 160]] }, { ...plankUp(), feet: [[-68, 160], [-14, 148]] }], {}, 1),
  'Bird Dog': kf(4, [QUAD, quad({ legs: [[QH, [-62, 116], [-102, 114]], QUAD.legs![1]], hands: [[26, 162], [78, 104]] }), QUAD, quad({ legs: [QUAD.legs![0], [QH, [-62, 116], [-102, 114]]], hands: [[78, 104], [24, 162]] })], {}, 1),
  'Bear Crawl': kf(1.6, [quad({ hip: [-22, 110], legs: [[[-22, 110], [-10, 146], [-48, 162]], [[-22, 110], [-30, 146], [-66, 162]]], hands: [[36, 162], [16, 162]] }), quad({ hip: [-22, 110], legs: [[[-22, 110], [-30, 146], [-66, 162]], [[-22, 110], [-10, 146], [-48, 162]]], hands: [[16, 162], [36, 162]] })], {}, 1),
  'Cat-Camel': kf(4, [quad({ hip: [-22, 120], head: [50, 98] }), quad({ hip: [-22, 112], head: [36, 132] })], {}, 1),
  // full body and cardio
  'Burpee': kf(4.4, [ST, withHands({ ...SQ, hip: [-14, 126], lean: 50 }, () => [[34, 162], [32, 162]]), plankUp(), withHands({ ...SQ, hip: [-14, 126], lean: 50 }, () => [[34, 162], [32, 162]]), { hip: [-4, 66], lean: 0, feet: [[2, 148], [-6, 148]], hands: [[8, -12], [6, -12]] }], {}, 1),
  'Squat Thrusts': kf(3.2, [ST, withHands({ ...SQ, hip: [-14, 126], lean: 50 }, () => [[34, 162], [32, 162]]), plankUp(), withHands({ ...SQ, hip: [-14, 126], lean: 50 }, () => [[34, 162], [32, 162]])], {}, 1),
  'Jump Squats': kf(2.2, [SQ, { hip: [-4, 66], lean: 0, feet: [[2, 146], [-6, 146]], hands: [[2, 70], [0, 70]] }, ST]),
  'Jump Rope': kf(0.9, [{ ...FR, hands: [[30, 124], [-30, 124]] }, { ...FR, hip: [0, 74], feet: [[9, 154], [-9, 154]], hands: [[32, 118], [-32, 118]] }]),
  'Pogo Hops': kf(0.8, [{ ...FR, hands: [[24, 128], [-24, 128]] }, { ...FR, hip: [0, 70], feet: [[9, 150], [-9, 150]], hands: [[26, 124], [-26, 124]] }]),
  // glutes and hamstrings
  'Single Leg Glute Bridge': { beat: 2.8, wide: 1, f: (p: number) => { const a = mix(0, 27, wave(p)), h = [-46 + 46 * Math.cos(a * rad), 157 - 46 * Math.sin(a * rad)]; return { hip: h, lean: -90 - a, head: [-70, 153], feet: [P(h[0], h[1], 90 + a - 8, 80), [34, 162]], hands: () => [[7, 162], [7, 162]] }; } },
  'Fire Hydrants': kf(2.4, [QUAD, quad({ legs: [[QH, [-30, 128], [-62, 132]], QUAD.legs![1]] })], {}, 1),
  'Quadruped Bent-Knee Hip Extension': kf(2.6, [QUAD, quad({ legs: [[QH, [-58, 98], [-60, 58]], QUAD.legs![1]] })], {}, 1),
  'Good Mornings': kf(3, [withHands(ST, (k) => { const s0 = sh(k); return [[s0[0] + 6, s0[1] - 18], [s0[0] + 4, s0[1] - 18]]; }), withHands(hingeK(1, { lean: 70 }), (k) => { const s0 = sh(k); return [[s0[0] + 20, s0[1] - 6], [s0[0] + 18, s0[1] - 6]]; })]),
  'Bodyweight Deadlift': kf(3, [withHands(hingeK(0), downH), withHands(hingeK(1), downH)]),
  'Single Legged Romanian Deadlifts': kf(3.2, [ST, { hip: [-8, 86], lean: 80, feet: [[-88, 82], [-6, 162]], hands: [[36, 136], [34, 136]] }]),
  // legs
  'Forward Lunge': kf(4, [ST, LUNGE_F(0), ST, LUNGE_F(1)]),
  'Split Squat Isometric Hold': kf(3, [LUNGE_F(0), LUNGE_F(0, { hip: [10, 109] })]),
  'Bodyweight Alternating Lateral Lunge': kf(4, [FR, { ...LAT(1), front: 1 } as any, FR, { ...LAT(-1), front: 1 } as any], { front: 1 }),
  'Cossack Squat': kf(4, [FR, LAT(1, 1), FR, LAT(-1, 1)], { front: 1 }),
  'Squat to Calf Raise': kf(4, [ST, SQ, ST, { ...ST, hip: [-4, 74], feet: [[2, 154], [-6, 154]], toes: [[16, 165], [8, 165]] }], (q: any) => (q.toes ? {} : { toes: [[16, 165], [8, 165]] })),
  'Heel and Toe Walks': kf(2.4, [{ ...ST, toes: [[16, 165], [8, 165]] }, { ...ST, hip: [-4, 74], feet: [[2, 154], [-6, 154]], toes: [[16, 165], [8, 165]] }]),
};

// dumbbells
const curlArm = (s: Pt, k: number, u: number): Pt[] => { const e = P(s[0], s[1], 4 - k, 28); return [s, e, P(e[0], e[1], mix(10, 150, u), 26)]; };
const altCurl = (one = 0) => ({ beat: 3, f: (p: number) => { const u = alt(p); return { ...stand, arms: (s: Pt) => [curlArm(s, 0, one ? wave(p) : u[0]), curlArm(s, 3, one ? 0 : u[1])], ...dbH }; } });
const frontRaise = { beat: 3, f: (p: number) => ({ ...stand, hands: (s: Pt) => [0, 3].map((k) => P(s[0], s[1], mix(8, 92, wave(p)) - k, 53)), ...dbH }) };
const kickback = { beat: 2.6, f: (p: number) => ({ hip: [-20, 89], lean: 58, feet: [[0, 162], [-9, 162]], arms: (s: Pt) => [0, 3].map((k) => { const e = P(s[0], s[1], -64 - k, 28); return [s, e, P(e[0], e[1], mix(10, -78, wave(p)), 26)]; }), ...dbH }) };
const shrug = { beat: 2.2, f: (p: number) => ({ ...stand, rise: 9 * wave(p), hands: (s: Pt) => [[s[0] + 3, s[1] + 52], [s[0] + 1, s[1] + 52]], ...dbH }) };
const upright = { beat: 2.6, f: (p: number) => ({ front: 1, hip: [0, 82], feet: [[9, 162], [-9, 162]], hands: (s: Pt) => [1, -1].map((k) => [s[0] + k * mix(8, 6, wave(p)), s[1] + mix(52, 4, wave(p))]), ...dbH }) };
const march = (load: any) => ({ beat: 1.6, f: (p: number) => ({ hip: [-4, 82], lean: 1, feet: alt(p).map((u) => { const k = P(-4, 82, 34 * u, 40); return P(k[0], k[1], -8 * u, 40); }), hands: (s: Pt) => [[s[0] + 3, s[1] + 52], [s[0] + 1, s[1] + 52]], ...load }) });
const pressAlt = (one = 0) => ({ beat: 3, f: (p: number) => { const u = alt(p); return { front: 1, hip: [0, 82], feet: [[9, 162], [-9, 162]], arms: (s: Pt) => [1, -1].map((k, i) => { const v = one ? (i ? 0 : wave(p)) : u[i], a = [s[0] + 13 * k, s[1]], e = P(a[0], a[1], k * mix(48, 163, v), 28); return [a, e, P(e[0], e[1], k * 184, 26)]; }), ...(one ? dbNear : dbH) }; } });
const sideBend = kf(3, [{ ...FR, hands: [[16, 134], [-14, 110]] }, { ...FR, lean: 16, hands: [[34, 140], [-4, 104]] }, { ...FR, hands: [[16, 134], [-14, 110]] }, { ...FR, lean: -8, hands: [[6, 130], [-18, 108]] }], { ...dbNear, front: 1 });
const PR = (lean: number, hands: Pt[]): K => ({ ...SUP, lean, hands });

const NEW_DB: Record<string, any> = {
  'Dumbbell Hammer Curl': MOVES['Dumbbell curls'], 'Zottman Curl': MOVES['Dumbbell curls'],
  'Alternate Hammer Curl': altCurl(), 'Cross-Body Hammer Curl': altCurl(), 'Dumbbell Standing Single Arm Curl': altCurl(1),
  'Controlled Forearm Pronation and Supination': { beat: 2, f: (p: number) => ({ ...stand, arms: (s: Pt) => [0, 3].map((k) => curlArm(s, k, 0.55 + 0.04 * Math.sin(p))), spark: '', ...dbH }) },
  'Dumbbell Farmer Carry': march(dbH), 'Dumbbell Suitcase Carry': march(dbNear),
  'Dumbbell Tricep Kickback': kickback,
  'Close-Grip Push-Up off a Dumbbell': kf(2.4, [plankUp(-4), plankDown(-4)], { dbAt: [47, 158] }, 1),
  'Floor Press': kf(2.4, [PR(-90, [[-40, 134], [-42, 134]]), PR(-90, [[-46, 104], [-48, 104]])], dbH, 1),
  'Front Raise And Pullover': kf(3.2, [PR(-90, [[-46, 104], [-48, 104]]), PR(-90, [[-98, 148], [-100, 148]])], dbMid, 1),
  'Dumbbell Shrug': shrug, 'Dumbbell Upright Row': upright,
  'Dumbbell High Pull': kf(2.4, [withHands(hingeK(0.6), downH), { ...ST, hip: [-4, 78], feet: [[2, 158], [-6, 158]], hands: [[14, 40], [12, 40]] }], dbH),
  'Standing Alternating Dumbbell Press': pressAlt(), 'Single-Arm Dumbbell Overhead Press': pressAlt(1),
  'Dumbbell Push Press': { beat: 2.4, f: (p: number) => { const u = wave(p), d = Math.max(0, 1 - u * 3); return { front: 1, hip: [0, 82 + 10 * d], feet: [[9, 162], [-9, 162]], arms: (s: Pt) => [1, -1].map((k) => { const a = [s[0] + 13 * k, s[1]], e = P(a[0], a[1], k * mix(48, 163, Math.max(0, u * 1.3 - 0.3)), 28); return [a, e, P(e[0], e[1], k * 184, 26)]; }), ...dbH }; } },
  'Dumbbell Front Raise': frontRaise,
  'Dumbbell Rear Delt Fly': { beat: 2.6, f: (p: number) => ({ hip: [-20, 89], lean: 64, feet: [[0, 162], [-9, 162]], hands: (s: Pt) => [0, 3].map((k) => P(s[0], s[1], mix(4, 70, wave(p)) - k, 53)), ...dbH }) },
  'Cuban Press': kf(3.6, [{ ...FR, hands: [[20, 70], [-20, 70]] }, { ...FR, hands: [[34, 40], [-34, 40]] }, { ...FR, hands: [[30, 10], [-30, 10]] }, { ...FR, hands: [[12, -18], [-12, -18]] }], { front: 1, ...dbH }),
  'Z Press': kf(2.6, [{ hip: [-24, 152], lean: 0, feet: [[56, 162], [54, 162]], hands: [[-12, 110], [-14, 110]] }, { hip: [-24, 152], lean: 0, feet: [[56, 162], [54, 162]], hands: [[-22, 54], [-24, 54]] }], dbH, 1),
  'Overhead Hold with Load': { beat: 3, f: (p: number) => ({ front: 1, hip: [0, 82], feet: [[9, 162], [-9, 162]], hands: (s: Pt) => [1, -1].map((k) => [s[0] + 12 * k + 1.5 * Math.sin(p), s[1] - 52]), ...dbH }) },
  'Dumbbell Halo': { beat: 4, f: (p: number) => ({ front: 1, hip: [0, 82], feet: [[9, 162], [-9, 162]], hands: (s: Pt) => [1, -1].map((k) => [s[0] + 22 * Math.sin(p) + 4 * k, s[1] - 30 - 14 * Math.cos(p)]), db: (a: Pt[][]) => { const q = mid(a); return [q[0], q[1] - 8]; } }) },
  'Dumbbell Russian Twist': kf(2.2, [{ ...sitV, hands: [[34, 128], [30, 128]] }, { ...sitV, hands: [[-2, 112], [-4, 112]] }], dbMid, 1),
  'Dumbbell Side Bend': sideBend,
  'Dumbbell Situp': kf(3.2, [sup(-90, { hands: [[-36, 146], [-38, 146]] }), sup(-14, { hands: [[-2, 118], [-4, 118]] })], dbMid, 1),
  'Dead Bug (Weighted)': kf(4, [sup(-90, { feet: [[40, 117], [38, 117]], hands: [[-46, 104], [-48, 104]] }), sup(-90, { feet: [[78, 150], [38, 117]], hands: [[-46, 104], [-48, 104]] }), sup(-90, { feet: [[40, 117], [38, 117]], hands: [[-46, 104], [-48, 104]] }), sup(-90, { feet: [[40, 117], [78, 150]], hands: [[-46, 104], [-48, 104]] })], dbMid, 1),
  'Dumbbell Windmill': kf(3.6, [{ ...FR, hands: [[13, -18], [-16, 120]] }, { ...FR, hip: [-8, 86], lean: -48, hands: [[22, -4], [-40, 150]] }], { front: 1, ...dbNear }),
  'Dumbbell Side Plank': { beat: 3, wide: 1, f: (p: number) => ({ hip: [2, 140 - 6 * wave(p)], lean: 78, feet: [[-76, 160], [-76, 160]], hands: (s: Pt) => [[s[0] + 26, 161], [s[0] - 4, s[1] - 52]], db: (a: Pt[][]) => a[1][2] }) },
  'Stiff-Legged Dumbbell Deadlift': kf(3, [withHands(hingeK(0), downH), withHands({ ...hingeK(1), hip: [-14, 84], lean: 70, feet: [[0, 162], [-7, 162]] }, downH)], dbH),
  'Dumbbell Good Morning': kf(3, [withHands(ST, chestH), withHands(hingeK(1, { lean: 70 }), chestH)], dbMid),
  'Kickstand Dumbbell Romanian Deadlift': kf(3, [withHands({ ...hingeK(0), feet: [[0, 162], [-24, 160]] }, downH), withHands({ ...hingeK(1), feet: [[0, 162], [-24, 160]] }, downH)], dbH),
  'Dumbbell Swing': { beat: 1.7, f: (p: number) => { const u = wave(p); return { hip: [mix(-22, -2, u), mix(90, 82, u)], lean: mix(56, 0, u), feet: [[2, 162], [-7, 162]], hands: (s: Pt) => [0, 2].map((k) => P(s[0], s[1], mix(-34, 86, u) - k, 53)), db: (a: Pt[][]) => mid(a) }; } },
  'Hamstring Curl': kf(2.4, [{ ...PRONE, hands: [[62, 162], [60, 162]] }, { ...PRONE, feet: [[-36, 110], [-36, 110]], hands: [[62, 162], [60, 162]] }], (q: any) => ({ dbAt: [q.feet[0][0] - 2, q.feet[0][1] - 4] }), 1),
  'Dumbbell Goblet Squat': kf(2.8, [withHands(ST, chestH), withHands(SQ, chestH)], dbMid),
  'Dumbbell Front Squat': kf(2.8, [withHands(ST, (k) => { const s0 = sh(k); return [[s0[0] + 12, s0[1] + 4], [s0[0] + 10, s0[1] + 4]]; }), withHands(SQ, (k) => { const s0 = sh(k); return [[s0[0] + 12, s0[1] + 4], [s0[0] + 10, s0[1] + 4]]; })], dbH),
  'Dumbbell Sumo Squat': kf(2.8, [{ ...FR, feet: [[30, 162], [-30, 162]], hands: [[5, 132], [-5, 132]] }, { ...FR, hip: [0, 118], feet: [[30, 162], [-30, 162]], hands: [[5, 162], [-5, 162]] }], { front: 1, ...dbMid }),
  'Dumbbell Goblet Split Squat': kf(3, [withHands(LUNGE_F(0, { hip: [10, 100] }), chestH), withHands(LUNGE_F(0), chestH)], dbMid),
  'Dumbbell Goblet Reverse Lunge': kf(4, [withHands(ST, chestH), withHands(LUNGE_B(0), chestH), withHands(ST, chestH), withHands(LUNGE_B(1), chestH)], dbMid),
  'Dumbbell Goblet Forward Lunge': kf(4, [withHands(ST, chestH), withHands(LUNGE_F(0), chestH), withHands(ST, chestH), withHands(LUNGE_F(1), chestH)], dbMid),
  'Dumbbell Alternating Forward Lunge': kf(4, [withHands(ST, downH), withHands(LUNGE_F(0), downH), withHands(ST, downH), withHands(LUNGE_F(1), downH)], dbH),
  'Dumbbell Lateral Lunge': kf(4, [{ ...FR, hands: [[6, 70], [-6, 70]] }, LAT(1, 0, { hands: [[-20, 104], [-32, 104]] }), { ...FR, hands: [[6, 70], [-6, 70]] }, LAT(-1, 0, { hands: [[32, 104], [20, 104]] })], { front: 1, ...dbMid }),
  'Dumbbell Cossack Squat': kf(4, [{ ...FR, hands: [[6, 70], [-6, 70]] }, LAT(1, 1, { hands: [[-28, 118], [-40, 118]] }), { ...FR, hands: [[6, 70], [-6, 70]] }, LAT(-1, 1, { hands: [[40, 118], [28, 118]] })], { front: 1, ...dbMid }),
  'Dumbbell Goblet Alternating Curtsy Lunge': kf(4, [{ ...FR, hands: [[6, 70], [-6, 70]] }, { ...FR, hip: [-4, 108], feet: [[10, 162], [30, 160]], hands: [[4, 96], [-8, 96]] }, { ...FR, hands: [[6, 70], [-6, 70]] }, { ...FR, hip: [4, 108], feet: [[-30, 160], [-10, 162]], hands: [[8, 96], [-4, 96]] }], { front: 1, ...dbMid }),
  'Single-Leg Standing Calf Raise': kf(2.4, [{ ...ST, feet: [[2, 162], [-26, 140]], toes: [[16, 165], [-14, 142]], hands: [[0, 88], [-2, 88]] }, { ...ST, hip: [-4, 72], feet: [[2, 152], [-26, 130]], toes: [[16, 165], [-14, 132]], hands: [[0, 78], [-2, 78]] }], dbNear),
  'Single-Arm DB Snatch': kf(2.8, [withHands(hingeK(0.8), (k) => { const s0 = sh(k); return [[s0[0] + 3, s0[1] + 52], [s0[0] + 20, s0[1] + 30]]; }), { ...ST, hands: [[2, -18], [10, 70]] }], dbNear),
  'Alternating Dumbbell Clean': kf(2.8, [withHands(hingeK(0.7), downH), withHands(ST, (k) => { const s0 = sh(k); return [[s0[0] + 14, s0[1] + 2], [s0[0] + 2, s0[1] + 52]]; })], dbNear),
};
// the bodyweight plan moves
const FRW: K = { ...FR, feet: [[16, 162], [-16, 162]] };
const UPH: Pt[] = [[4, -16], [2, -16]]; // both hands overhead (side view)
const drive = (i: number): K => ({ ...ST, lean: 4, feet: i ? [[-6, 162], [32, 122]] : [[32, 122], [-6, 162]], hands: [[24, 92], [22, 92]] });
const behind = (k: K): Pt[] => { const s0 = sh(k); return [[s0[0] - 6, s0[1] - 16], [s0[0] - 8, s0[1] - 16]]; };
const PSQ = (o: Partial<K>): K => withHands({ ...ST, ...o } as K, behind);
const kick = (i: number): K => ({ ...ST, lean: -2, feet: i ? [[-6, 162], [68, 112]] : [[68, 112], [-6, 162]], hands: i ? [[-26, 96], [40, 74]] : [[40, 74], [-26, 96]] });
const toe = (i: number): K => ({ hip: [-8, 84], lean: 50, feet: i ? [[-6, 162], [60, 122]] : [[60, 122], [-6, 162]], hands: i ? [[56, 110], [10, 100]] : [[10, 100], [56, 110]] });
const stepB = (i: number, hands: Pt[]): K => ({ hip: [-6, 94], lean: 4, feet: i ? [[-44, 160], [10, 162]] : [[10, 162], [-44, 160]], hands });
const CRAB: K = { ed: 1, hip: [0, 122], lean: -73, feet: [[40, 162], [36, 162]], hands: [[-46, 162], [-48, 162]] };
const crab = (i: number): K => ({ ...CRAB, hip: [0, 118], feet: i ? [[40, 162], [56, 78]] : [[56, 78], [36, 162]], hands: i ? [[-2, 74], [-48, 162]] : [[-46, 162], [-4, 74]] });
const NEW_BW: Record<string, any> = {
  'Standing Overhead Side Reach': kf(4, [FRW, { ...FRW, lean: 22, hands: [[42, 136], [34, -2]] }, FRW, { ...FRW, lean: -22, hands: [[-34, -2], [-42, 136]] }], { front: 1 }),
  'Side Bend': kf(3.6, [FRW, { ...FRW, lean: 24, hands: [[48, 156], [8, 116]] }, FRW, { ...FRW, lean: -24, hands: [[-8, 116], [-48, 156]] }], { front: 1 }),
  'Alternating Overhead Knee Drive': kf(2.8, [{ ...ST, hands: UPH }, drive(0), { ...ST, hands: UPH }, drive(1)]),
  'Overhead Knee Drive (Left Leg)': kf(1.5, [{ ...ST, hands: UPH }, drive(0)]),
  'Overhead Knee Drive (Right Leg)': kf(1.5, [{ ...ST, hands: UPH }, drive(1)]),
  'Standing Diagonal Arm Swing (Woodchop)': kf(6.4, [
    { ...FRW, lean: 6, hands: [[40, 6], [34, 10]] }, { ...FRW, hip: [0, 96], lean: -10, hands: [[-30, 140], [-36, 138]] },
    { ...FRW, lean: 6, hands: [[40, 6], [34, 10]] }, { ...FRW, hip: [0, 96], lean: -10, hands: [[-30, 140], [-36, 138]] },
    { ...FRW, lean: -6, hands: [[-34, 10], [-40, 6]] }, { ...FRW, hip: [0, 96], lean: 10, hands: [[36, 138], [30, 140]] },
    { ...FRW, lean: -6, hands: [[-34, 10], [-40, 6]] }, { ...FRW, hip: [0, 96], lean: 10, hands: [[36, 138], [30, 140]] }], { front: 1 }),
  'Inner Thigh Heel Tap': kf(2.4, [FR, { ...FR, feet: [[9, 162], [6, 124]], hands: [[8, 122], [-34, 112]] }, FR, { ...FR, feet: [[-6, 124], [-9, 162]], hands: [[34, 112], [-8, 122]] }], { front: 1 }),
  'Flutter Kicks': kf(0.9, [sup(-82, { feet: [[76, 136], [78, 150]] }), sup(-82, { feet: [[78, 150], [76, 136]] })], {}, 1),
  'Standing Oblique Crunch': kf(1.8, [{ ...FR, hands: [[14, 18], [-14, 18]] }, { ...FR, lean: 14, feet: [[40, 132], [-9, 162]], hands: [[26, 32], [-10, 16]] }], { front: 1 }),
  'Standing Side Knee Crunch': kf(1.8, [{ ...FR, hands: [[16, -14], [-16, -14]] }, { ...FR, lean: 14, feet: [[42, 128], [-9, 162]], hands: [[34, 94], [-4, 66]] }], { front: 1 }),
  'Standing Toe Touch': kf(2.8, [ST, toe(0), ST, toe(1)]),
  'Floor Touch': kf(2.8, [{ ...ST, hands: [[2, 120], [0, 120]] }, { hip: [-26, 118], lean: 78, feet: [[0, 162], [-7, 162]], hands: [[32, 160], [30, 160]] }]),
  'Step-Ups': kf(3.4, [{ ...ST, hip: [-10, 82], feet: [[-6, 162], [-14, 162]] }, { ...ST, hip: [-2, 84], feet: [[30, 140], [-12, 162]] }, { ...ST, hip: [18, 62], lean: 3, feet: [[30, 140], [24, 140]] }, { ...ST, hip: [-2, 84], feet: [[30, 140], [-12, 162]] }], { prop: 'M6 140H64V168M6 140V168M64 140V168' }),
  'Low-Impact Step-Back with Arm Opens': kf(3.2, [{ ...ST, hands: [[34, 50], [32, 50]] }, stepB(0, [[-26, 56], [-28, 56]]), { ...ST, hands: [[34, 50], [32, 50]] }, stepB(1, [[-26, 56], [-28, 56]])]),
  'Low-Impact Step-Back with Overhead Arm Raises': kf(3.2, [ST, stepB(0, [[2, -4], [0, -4]]), ST, stepB(1, [[2, -4], [0, -4]])]),
  'Standing Forward Bend to Overhead Twist': kf(5, [withHands(hingeK(1, { lean: 82 }), downH), { ...ST, hands: [[18, -4], [-10, -2]] }, withHands(hingeK(1, { lean: 82 }), downH), { ...ST, hands: [[-10, -2], [18, -4]] }]),
  'Standing Kick (Straight Leg Kicks)': kf(2.6, [ST, kick(0), ST, kick(1)]),
  'Butt Kicks': { beat: 0.66, lift: -12, bend: 128, hop: 6, lean: 6, arm: 40, elbow: 88 },
  'Prisoner Squat with Alternating Knee Raise': kf(6, [PSQ({}), PSQ({ hip: [-26, 116], lean: 32 }), PSQ({}), PSQ({ feet: [[32, 122], [-6, 162]] }), PSQ({}), PSQ({ hip: [-26, 116], lean: 32 }), PSQ({}), PSQ({ feet: [[-6, 162], [32, 122]] })]),
  'Push Up with Knee Tuck': kf(4.4, [plankUp(), plankDown(), plankUp(), { ...plankUp(), feet: [[-12, 148], [-68, 160]] }, plankUp(), plankDown(), plankUp(), { ...plankUp(), feet: [[-68, 160], [-12, 148]] }], {}, 1),
  'Crab Toe Touches': kf(2.8, [CRAB, crab(0), CRAB, crab(1)], {}, 1),
  'Explosive Push Ups': kf(1.8, [plankDown(), { ...line2(-68, 30), feet: [[-68, 160], [-68, 160]], hands: [[50, 146], [48, 146]] }], {}, 1),
};
Object.assign(MOVES, NEW_BW);
// warm-up: hands on hips, the hips circle slowly (front view)
MOVES['Hip Circles'] = { beat: 2.4, f: (p: number) => {
  const hx = 7 * Math.cos(p), hy = 82 + 2.5 * Math.sin(p);
  return { front: 1, hip: [hx, hy], lean: -5 * Math.cos(p), feet: [[11, 162], [-11, 162]], hands: () => [[hx + 20, hy + 2], [hx - 20, hy + 2]] };
} };
Object.assign(MOVES, NEW, NEW_DB);

const line = (w?: number) => `<path stroke-width="3" opacity=".35" d="M${w ? '-88 169H88' : '-44 169H44'}"/>`;
function body(m: any, sec: number) { // draws one described pose; index 0 is the near limb
  const t = (sec / m.beat) * 4, q = m.f((t * Math.PI) / 2, t), F = q.front, h = q.hip, up = 180 - (q.lean || 0), n = P(h[0], h[1], up, 46), s = [n[0], n[1] - (q.rise || 0)], hd = q.head || P(n[0], n[1], up, 23), k = [1, -1];
  const legs: Pt[][] = q.legs || q.feet.map((f: Pt, i: number) => bend([h[0] + (F ? 7 * k[i] : 0), h[1]], f, 40, 40, F ? k[i] : (q.kd || 1))); // kd -1: knees bend the other way (lying on the back)
  const arms: Pt[][] = q.arms ? q.arms(s) : q.hands(s).map((g: Pt, i: number) => bend([s[0] + (F ? 13 * k[i] : 0), s[1]], g, 28, 26, F ? k[i] : (q.ed || -1))); // ed 1: elbows the other way (lying on the back)
  const limb = (i: number) => `<path d="${J(legs[i])}"/>` + (q.toes ? `<path stroke-width="8" d="${J([legs[i][2], q.toes[i]])}"/>` : ''), arm = (i: number) => `<path d="${J(arms[i])}"/>`;
  const trunk = F ? `<path fill="currentColor" d="${J([[s[0] - 11, s[1] + 2], [s[0] + 11, s[1] + 2], [h[0] + 6, h[1]], [h[0] - 6, h[1]]])}Z"/>` : `<path stroke-width="15" d="${J([h, s])}"/>`;
  return (q.prop ? `<path stroke-width="4" opacity=".4" d="${q.prop}"/>` : '') + (F ? limb(1) + arm(1) : `<g opacity=".45">${limb(1)}${arm(1)}</g>`) + limb(0) + trunk + arm(0) + `<circle cx="${hd[0]}" cy="${hd[1]}" r="12" fill="currentColor"/>` + (q.kb ? bell(q.kb(arms, h)) : '') + (q.db ? arms.map((a) => dumb(q.db === 2 ? [a[2][0], a[2][1]] : q.db(arms, h))).slice(0, q.db === 2 ? 2 : 1).join('') : '') + (q.dbAt ? dumb(q.dbAt) : '') + (q.spark ? `<path stroke-width="4" d="${q.spark}"/>` : '') + line(m.wide);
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
