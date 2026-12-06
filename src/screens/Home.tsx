// Home: a calm evening scene. A small eyebrow and a big serif greeting with a moon (or sun) over hills,
// then a stack of big glass cards, one per thing you can do. Each card has its own colour, a progress
// ring around a glowing icon, this week's days, two stats and a big button. Swipe for the next card.
import { ArrowRight, BarChart3, BookOpen, Briefcase, ChefHat, Dumbbell, Flame, ListTodo, Moon, Sprout, Sun, Sunrise, Sunset, Trophy } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { content } from '../constants/content';
import { RECIPES } from '../constants/recipes';
import { colors } from '../constants/theme';
import { addDays, fmtK, greeting, today, weekKeys, WEEK } from '../helpers/dates';
import { focusedToday } from '../helpers/focus';
import { balance, eatenOn } from '../helpers/food';
import { burnOn, liveNow, weekCount } from '../helpers/gym';
import { countsFor, dayCount, fin, isTask, status, streak } from '../helpers/habits';
import { useStore } from '../store';
import { fmtHM, sleptMin } from './Sleep';

const S = content.start;
export type StartAction = keyof typeof S.options;
type Option = Exclude<StartAction, 'track'>;
type Opt = { id: Option; Ic: typeof Sprout; tint: string; deep: string };

const OPTS: Opt[] = [
  { id: 'habit', Ic: Sprout, tint: '#7CF29A', deep: '#1F9D55' },
  { id: 'todo', Ic: ListTodo, tint: '#FCD34D', deep: '#B7791F' },
  { id: 'study', Ic: BookOpen, tint: '#C4B5FD', deep: '#6D4CE0' },
  { id: 'work', Ic: Briefcase, tint: '#7DD3FC', deep: '#1E7FB8' },
  { id: 'workout', Ic: Dumbbell, tint: '#67E8F9', deep: '#0E8FA6' },
  { id: 'sleep', Ic: Moon, tint: '#A5B4FC', deep: '#4F46E5' },
  { id: 'calories', Ic: Flame, tint: '#FDBA74', deep: '#D9480F' },
  { id: 'cook', Ic: ChefHat, tint: '#F9A8D4', deep: '#C2255C' },
];

export function HomeScreen({ onGo, top, bottom }: { onGo: (a: StartAction) => void; top: number; bottom: number }) {
  const { habits } = useStore();
  const hasHabits = habits.habits.some((h) => !isTask(h));
  const idOf = (o: Option): StartAction => (o === 'habit' && hasHabits ? 'track' : o);
  const intro = useRef(new Animated.Value(0)).current;
  const g = greeting();
  useEffect(() => {
    Animated.timing(intro, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [intro]);
  const rise = (from: number) => ({ opacity: intro, transform: [{ translateY: intro.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] });

  return (
    <View style={{ flex: 1 }}>
      <Scene time={g} top={top} />
      <ScrollView contentContainerStyle={[styles.wrap, { paddingTop: top, paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.head, rise(10)]}>
          <View style={styles.eyebrow}>
            {g === 'morning' ? <Sunrise size={22} color="#FDBA74" /> : g === 'afternoon' ? <Sun size={22} color="#FCD34D" /> : g === 'evening' ? <Sunset size={22} color="#F9A8D4" /> : <Moon size={22} color="#C4B5FD" fill="#C4B5FD" />}
            <Txt size={13.5} font="semibold" spacing={0.22} color="rgba(255,255,255,0.72)">{content.greet[g].toUpperCase()}</Txt>
          </View>
          <Txt size={40} font="head" spacing={-0.02} lh={1.2} numberOfLines={1} adjustsFontSizeToFit>{S.hey}</Txt>
          <Txt size={16} color="rgba(255,255,255,0.62)">{S.ask}</Txt>
        </Animated.View>
        <Animated.View style={rise(20)}>
          <Deck opts={OPTS} onOpen={(o) => onGo(idOf(o.id))} />
        </Animated.View>
      </ScrollView>
    </View>
  );
}

// The picture behind the greeting, by time of day: a rising sun in the morning, a high sun with clouds in
// the afternoon, a low moon in a dusky sky in the evening, and a moon with stars at night, over hills.
type Time = 'morning' | 'afternoon' | 'evening' | 'night';
const SKY: Record<Time, { sky: string; orbA: string; orbB: string; halo: string; hill: string; front: string; cy: number }> = {
  morning: { sky: '#F59E0B', orbA: '#FFF7E0', orbB: '#FDBA74', halo: '#FFD9A0', hill: '#6B3FA0', front: '#2A1648', cy: 92 },
  afternoon: { sky: '#60A5FA', orbA: '#FFFDF2', orbB: '#FCD34D', halo: '#FFF1B8', hill: '#4C3A9E', front: '#1E1745', cy: 48 },
  evening: { sky: '#DB2777', orbA: '#FFF1F5', orbB: '#E9D5FF', halo: '#F9A8D4', hill: '#4A2386', front: '#170B30', cy: 80 },
  night: { sky: '#7B4DFF', orbA: '#FFFFFF', orbB: '#B9A8F2', halo: '#E9E3FF', hill: '#3B2386', front: '#0F0A22', cy: 58 },
};
function Scene({ time, top }: { time: Time; top: number }) {
  const { width } = useWindowDimensions();
  const w = width, h = top + 230, c = SKY[time], ox = w * 0.84, oy = top + c.cy;
  const day = time === 'morning' || time === 'afternoon';
  const stars = [[0.55, 18], [0.62, 70], [0.7, 30], [0.76, 110], [0.93, 20], [0.97, 84], [0.6, 128]];
  return (
    <Svg pointerEvents="none" width={w} height={h} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="sky" cx="82%" cy="30%" r="70%">
          <Stop offset="0" stopColor={c.sky} stopOpacity={day ? 0.4 : 0.5} />
          <Stop offset="1" stopColor={c.sky} stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={c.halo} stopOpacity="0.6" />
          <Stop offset="1" stopColor={c.halo} stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="orb" cx="40%" cy="38%" r="65%">
          <Stop offset="0" stopColor={c.orbA} />
          <Stop offset="1" stopColor={c.orbB} />
        </RadialGradient>
        <LinearGradient id="hill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c.hill} stopOpacity="0.9" />
          <Stop offset="1" stopColor={c.front} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect width={w} height={h} fill="url(#sky)" />
      {!day ? stars.map(([x, y], i) => <Circle key={i} cx={w * x} cy={top + y} r={i % 3 ? 1.2 : 1.8} fill="#FFFFFF" opacity={time === 'night' ? 0.8 : 0.45} />) : null}
      <Circle cx={ox} cy={oy} r={day ? 90 : 78} fill="url(#halo)" />
      {day ? Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <Path key={i} d={`M ${ox + Math.cos(a) * 46} ${oy + Math.sin(a) * 46} L ${ox + Math.cos(a) * 58} ${oy + Math.sin(a) * 58}`} stroke={c.orbB} strokeWidth={3} strokeLinecap="round" opacity={0.7} />;
      }) : null}
      <Circle cx={ox} cy={oy} r={36} fill="url(#orb)" />
      {!day ? <><Circle cx={ox - 10} cy={oy - 10} r={6} fill={c.orbB} opacity={0.5} /><Circle cx={ox + 12} cy={oy + 10} r={8} fill={c.orbB} opacity={0.4} /><Circle cx={ox + 6} cy={oy - 16} r={3.5} fill={c.orbB} opacity={0.45} /></> : null}
      {time === 'afternoon' ? <Path d={`M ${w * 0.6} ${top + 96} q 10 -18 28 -10 q 10 -16 28 -4 q 18 -2 18 14 z`} fill="#FFFFFF" opacity={0.75} /> : null}
      {time === 'morning' ? <Path d={`M ${w * 0.56} ${top + 60} q 8 -14 22 -8 q 8 -12 22 -3 q 14 -1 14 11 z`} fill="#FFF3E0" opacity={0.6} /> : null}
      <Path d={`M ${w * 0.45} ${top + 190} L ${w * 0.66} ${top + 122} L ${w * 0.78} ${top + 150} L ${w * 0.92} ${top + 104} L ${w} ${top + 130} L ${w} ${h} L ${w * 0.45} ${h} Z`} fill="url(#hill)" />
      {[0.86, 0.9, 0.95, 0.99].map((x, i) => {
        const bx = w * x, by = top + 152 + i * 6, hh = 46 + (i % 2) * 18;
        return <Path key={x} d={`M ${bx} ${by - hh} L ${bx - 9} ${by} L ${bx + 9} ${by} Z`} fill={c.front} opacity={0.9} />;
      })}
    </Svg>
  );
}

// week: Mon–Sun ticks (habits, workout). bars: a small weekly chart with a caption (to-dos, calories, sleep, focus).
type CardData = { badge: string; pct: number; line: string; week: (boolean | null)[]; bars?: { vals: number[]; caption: string }; stats: [typeof Flame, string, string][]; cta: string };

function useCard(opt: Opt): CardData {
  const { habits, focus, food, gym, profile, recipes, desk, sleep } = useStore();
  const C = S.cards, k = today(), wk = weekKeys();
  const future = (d: string) => d > k;
  const none = wk.map(() => null);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  switch (opt.id) {
    case 'habit': {
      const { d, n } = dayCount(habits);
      const full = (day: string) => { const c = countsFor(habits, day); return c.n > 0 && c.d >= c.n; };
      let cur = 0; let day = full(k) ? k : addDays(k, -1);
      while (cur < 365 && full(day)) { cur++; day = addDays(day, -1); }
      const best = Math.max(cur, ...habits.habits.filter((h) => !isTask(h)).map((h) => streak(h)), 0);
      return { badge: n ? `${d}/${n} done` : C.noHabits, pct: n ? d / n : 0, line: C.habitsTag, week: wk.map((x) => (future(x) ? null : full(x))), stats: [[Flame, C.days(cur), C.curStreak], [Trophy, C.days(best), C.bestStreak]], cta: C.cta.habit };
    }
    case 'todo': {
      const all = habits.habits.filter(isTask).map((h) => status(habits, h)).filter((x) => x.due || x.done);
      const left = all.filter((x) => !x.done).length, done = all.length - left;
      const up = habits.habits.filter((h) => isTask(h) && h.next > k).length;
      return { badge: C.leftBadge(left), pct: all.length ? done / all.length : 0, line: C.todoTag, week: none, bars: (() => { const v = wk.map((x) => habits.habits.filter((h) => isTask(h) && fin(h, x)).length); return { vals: v, caption: C.tasksWeek(sum(v)) }; })(), stats: [[ListTodo, String(done), C.doneToday], [BarChart3, String(up), C.upcoming]], cta: C.cta.todo };
    }
    case 'study':
    case 'work': {
      const fo = focusedToday(focus);
      const why = ((opt.id === 'study' ? desk.studyFor : desk.workFor) || '').trim();
      return { badge: `${fo.min} min today`, pct: Math.min(1, fo.min / 120), line: why ? (opt.id === 'study' ? C.studyFor(why) : C.workOn(why)) : opt.id === 'study' ? C.studyTag : C.workTag, week: none, bars: (() => { const v = wk.map((x) => (x === k ? fo.n : focus.hist?.[x]?.n || 0)); return { vals: v, caption: C.sessionsWeek(sum(v)) }; })(), stats: [[Flame, String(fo.n), C.sessions], [BarChart3, `${fo.min}m`, C.focused]], cta: C.cta[opt.id] };
    }
    case 'workout': {
      const wc = weekCount(gym);
      return { badge: liveNow(gym) ? C.inProgress : `${wc} this week`, pct: Math.min(1, wc / 5), line: C.workoutTag, week: wk.map((x) => (future(x) ? null : gym.hist.some((h) => h.d === x))), stats: [[Flame, `${fmtK(burnOn(gym))}`, C.kcalToday], [Trophy, String(gym.hist.length), C.total]], cta: liveNow(gym) ? C.cta.resume : C.cta.workout };
    }
    case 'sleep': {
      const l = sleep[k] || sleep[addDays(k, -1)];
      const lm = l ? sleptMin(l.bed, l.wake) : 0;
      const mins = wk.map((x) => (sleep[x] ? sleptMin(sleep[x].bed, sleep[x].wake) : 0)).filter(Boolean);
      const avg = mins.length ? Math.round(mins.reduce((a, b) => a + b, 0) / mins.length) : 0;
      return { badge: l ? fmtHM(lm) : C.noSleep, pct: Math.min(1, lm / 480), line: C.sleepTag, week: none, bars: { vals: wk.map((x) => (sleep[x] ? sleptMin(sleep[x].bed, sleep[x].wake) : 0)), caption: avg ? C.sleepAvg(fmtHM(avg)) : C.sleepNoWeek }, stats: [[Moon, avg ? fmtHM(avg) : '—', C.avg], [Trophy, mins.length ? fmtHM(Math.max(...mins)) : '—', C.bestNight]], cta: C.cta.sleep };
    }
    case 'calories': {
      const b = balance(food, gym, profile, k), left = b.out - b.eaten;
      return { badge: `${fmtK(b.eaten)} kcal`, pct: b.out ? Math.min(1, b.eaten / b.out) : 0, line: C.caloriesTag, week: none, bars: (() => { const v = wk.map((x) => (x > k ? 0 : eatenOn(food, x))); const days = v.filter(Boolean); return { vals: v, caption: days.length ? C.kcalWeek(fmtK(Math.round(sum(days) / days.length))) : C.kcalNoWeek }; })(), stats: [[Flame, fmtK(b.out), C.target], [BarChart3, fmtK(Math.abs(left)), left >= 0 ? C.left : C.over]], cta: C.cta.calories };
    }
    default: {
      const all = [...recipes.add, ...RECIPES.filter((r) => !recipes.del.includes(r.id))];
      return { badge: `${all.length} recipes`, pct: 1, line: C.cookLine, week: wk.map(() => null), stats: [[Sprout, String(all.filter((r) => r.type === 'veg').length), C.veg], [Flame, String(all.filter((r) => r.type !== 'veg').length), C.nonveg]], cta: C.cta.cook };
    }
  }
}

// Edge colours by position in the stack, front to back.
const EDGES = ['rgba(52,211,153,0.85)', 'rgba(217,170,90,0.6)', 'rgba(167,139,250,0.55)', 'rgba(126,58,242,0.5)', 'rgba(110,110,255,0.45)', 'rgba(192,82,220,0.4)', 'rgba(91,33,182,0.4)'];
const TILT = [0, 0.35, 0.7, 1.05, 1.4, 1.75, 2.1]; // degrees, front to back

// Stacked cards on a native horizontal scroll: the front card fills the width and the next ones sit
// behind it, edges peeking out on the right; each card's place follows the scroll on the UI thread.
function Deck({ opts, onOpen }: { opts: Opt[]; onOpen: (o: Opt) => void }) {
  const { width } = useWindowDimensions();
  // Seven layers: the front card and six behind it, each 6px right, 4.5px down and a little more tilted.
  const PEEK = 6, DEPTH = 6, DROP = 4.5;
  const W = Math.min(width, 560) - 40 - PEEK * DEPTH;
  const H = Math.round(Math.min(500, W * 1.38));
  const GAP = 14, I = W + GAP;
  const x = useRef(new Animated.Value(0)).current;
  const n = opts.length;
  return (
    <View style={{ gap: 18 }}>
      <Animated.ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={I}
        decelerationRate="fast"
        disableIntervalMomentum
        style={[styles.deck, { marginVertical: -18 }]}
        contentContainerStyle={{ paddingLeft: 20, paddingRight: width - 20 - W, gap: GAP, paddingTop: 24, paddingBottom: 34 + DROP * DEPTH }}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: true })}
      >
        {opts.map((o, i) => {
          const tx = x.interpolate({ inputRange: [(i - 1) * I, i * I], outputRange: [-(I - PEEK), 0], extrapolateLeft: 'extend', extrapolateRight: 'clamp' });
          // Depth behind the front card: 0 in front, up to DEPTH behind.
          // Depth behind the front card: 0 in front, up to DEPTH behind. dIn maps depth 6..0 to the scroll.
          const dIn = Array.from({ length: DEPTH + 1 }, (_, k) => (i - DEPTH + k) * I);
          const byDepth = (vals: number[]) => x.interpolate({ inputRange: dIn, outputRange: [...vals].reverse(), extrapolate: 'clamp' });
          const lvl = (out: [number, number]) => x.interpolate({ inputRange: [(i - DEPTH) * I, i * I], outputRange: out, extrapolate: 'clamp' });
          const shown = x.interpolate({ inputRange: [(i - DEPTH - 1) * I, (i - DEPTH) * I], outputRange: [0, 1], extrapolate: 'clamp' });
          const fade = byDepth([1, 0.97, 0.93, 0.89, 0.85, 0.8, 0.75]);
          return (
            <Animated.View key={o.id} style={[styles.slot, { width: W, height: H, zIndex: n - i, elevation: n - i, opacity: Animated.multiply(shown, fade), transform: [{ translateX: tx }, { translateY: lvl([DROP * DEPTH, 0]) }, { rotate: x.interpolate({ inputRange: dIn, outputRange: TILT.map((t) => `${t}deg`).reverse(), extrapolate: 'clamp' }) }] }]}>
              <BigCard opt={o} w={W} onOpen={() => onOpen(o)} />
              {/* rear cards get darker the further back they sit */}
              <Animated.View pointerEvents="none" style={[styles.shade, { opacity: byDepth([0, 0.28, 0.36, 0.44, 0.5, 0.56, 0.62]) }]} />
              {/* the edge colour belongs to the position in the stack: one ring per depth, shown at that depth */}
              {EDGES.map((c, dd) => (
                <Animated.View key={dd} pointerEvents="none" style={[styles.edge, { borderColor: c, opacity: x.interpolate({ inputRange: [(i - dd - 1) * I, (i - dd) * I, (i - dd + 1) * I], outputRange: [0, 1, 0], extrapolate: 'clamp' }) }, dd === 0 && styles.edgeFront]} />
              ))}
            </Animated.View>
          );
        })}
      </Animated.ScrollView>
    </View>
  );
}


// A small Mon–Sun bar chart with a caption above it; today's bar is brightest.
function Bars({ vals, caption, tint, deep }: { vals: number[]; caption: string; tint: string; deep: string }) {
  const max = Math.max(1, ...vals), wk = weekKeys(), k = today();
  return (
    <View style={{ gap: 8 }}>
      <Txt size={13} font="semibold" color="rgba(255,255,255,0.78)">{caption}</Txt>
      <View style={styles.bars}>
        {vals.map((v, i) => (
          <View key={i} style={styles.barCol}>
            <View style={styles.barTrack}>
              <View style={[styles.bar, { height: `${Math.max(v ? 8 : 0, Math.round((v / max) * 100))}%`, backgroundColor: wk[i] === k ? tint : `${deep}`, opacity: wk[i] === k ? 1 : 0.85 }]} />
            </View>
            <Txt size={11} font={wk[i] === k ? 'bold' : 'medium'} color={wk[i] === k ? colors.fg : colors.muted}>{WEEK[(i + 1) % 7].slice(0, 1)}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

const BigCard = React.memo(function BigCard({ opt, w, onOpen }: { opt: Opt; w: number; onOpen: () => void }) {
  const d = useCard(opt);
  const ring = Math.round(Math.min(170, w * 0.48)), tile = Math.round(ring * 0.66);
  // The icon floats gently up and down.
  const float = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(float, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(float, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [float]);
  const showWeek = d.week.some((x) => x !== null);
  return (
    <View style={styles.big}>
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          {/* dark glass: the card's colour fading into deep navy */}
          <LinearGradient id={`base${opt.id}`} x1="0.1" y1="0" x2="0.6" y2="1">
            <Stop offset="0" stopColor={opt.deep} stopOpacity="0.62" />
            <Stop offset="0.5" stopColor="#0F1626" stopOpacity="0.96" />
            <Stop offset="1" stopColor="#0A0F1C" stopOpacity="0.98" />
          </LinearGradient>
          <RadialGradient id={`tl${opt.id}`} cx="8%" cy="4%" r="55%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.14" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id={`bot${opt.id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.82" stopColor={opt.tint} stopOpacity="0" />
            <Stop offset="1" stopColor={opt.tint} stopOpacity="0.12" />
          </LinearGradient>
          <LinearGradient id={`sheen${opt.id}`} x1="0" y1="0" x2="0.8" y2="0.7">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.09" />
            <Stop offset="0.3" stopColor="#FFFFFF" stopOpacity="0.025" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </LinearGradient>
          <RadialGradient id={`glow${opt.id}`} cx="50%" cy="30%" r="55%">
            <Stop offset="0" stopColor={opt.tint} stopOpacity="0.14" />
            <Stop offset="1" stopColor={opt.tint} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100" height="100" fill={`url(#base${opt.id})`} />
        <Rect width="100" height="100" fill={`url(#glow${opt.id})`} />
        <Rect width="100" height="100" fill={`url(#sheen${opt.id})`} />
        <Rect width="100" height="100" fill={`url(#tl${opt.id})`} />
        <Rect width="100" height="100" fill={`url(#bot${opt.id})`} />
        <Path d="M0 88 C 20 80, 38 84, 55 88 S 85 94, 100 84 L 100 100 L 0 100 Z" fill={opt.tint} opacity={0.08} />
        <Path d="M0 93 C 25 86, 50 96, 72 91 S 92 88, 100 92 L 100 100 L 0 100 Z" fill={opt.deep} opacity={0.22} />
      </Svg>
      <View style={styles.cardTop}>
        <View style={styles.badge}>
          <opt.Ic size={17} color={opt.tint} strokeWidth={2.4} />
          <Txt size={15} font="bold">{d.badge}</Txt>
        </View>
      </View>
      <Press onPress={onOpen} to={0.97} style={[styles.ringWrap, { width: ring, height: ring * 0.86 }]} accessibilityLabel={S.options[opt.id]}>
        <Animated.View style={[styles.tile, { transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [5, -7] }) }, { rotate: float.interpolate({ inputRange: [0, 1], outputRange: ['-2deg', '2deg'] }) }] }, { width: tile, height: tile, borderRadius: tile * 0.3, backgroundColor: `${opt.deep}CC`, borderColor: `${opt.tint}AA`, boxShadow: `0px 0px 24px 0px ${opt.tint}44` }]}>
          <opt.Ic size={tile * 0.48} color={opt.tint} strokeWidth={2} />
        </Animated.View>
      </Press>
      <View style={{ gap: 4 }}>
        <Txt size={34} font="head" lh={1.2} numberOfLines={1} adjustsFontSizeToFit>{S.options[opt.id]}</Txt>
        <Txt size={15} color="rgba(255,255,255,0.72)" numberOfLines={1}>{d.line}</Txt>
      </View>
      {showWeek ? (
        <View style={styles.week}>
          {d.week.map((v, i) => {
            const isToday = weekKeys()[i] === today();
            return (
              <View key={i} style={styles.day}>
                <View style={[styles.dayDot, v && { backgroundColor: opt.deep, borderColor: opt.tint }, isToday && !v && { borderColor: opt.tint, borderWidth: 2.5 }]}>
                  {v ? <Icon name="check" size={14} color="#FFFFFF" width={3} /> : null}
                </View>
                <Txt size={12.5} font={isToday ? 'bold' : 'medium'} color={isToday ? colors.fg : colors.muted}>{WEEK[(i + 1) % 7]}</Txt>
              </View>
            );
          })}
        </View>
      ) : d.bars ? <Bars vals={d.bars.vals} caption={d.bars.caption} tint={opt.tint} deep={opt.deep} /> : null}
      <Press onPress={onOpen} to={0.96} style={styles.cta} accessibilityLabel={d.cta}>
        <Svg pointerEvents="none" style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id={`cta${opt.id}`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={opt.tint} />
              <Stop offset="1" stopColor={opt.deep} />
            </LinearGradient>
          </Defs>
          <Rect width="100" height="100" fill={`url(#cta${opt.id})`} />
        </Svg>
        <opt.Ic size={19} color="#FFFFFF" strokeWidth={2.4} />
        <Txt size={16.5} font="bold" color="#FFFFFF">{d.cta}</Txt>
        <ArrowRight size={20} color="#FFFFFF" strokeWidth={2.4} />
      </Press>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, gap: 20, paddingHorizontal: 20 },
  head: { gap: 6 },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  deck: { marginHorizontal: -20 },
  slot: { borderRadius: 38, boxShadow: '0px 12px 24px -12px rgba(0,0,0,0.8)' },
  shade: { ...StyleSheet.absoluteFillObject, borderRadius: 38, backgroundColor: '#05060C' },
  edge: { ...StyleSheet.absoluteFillObject, borderRadius: 38, borderWidth: 1.5 },
  edgeFront: { boxShadow: 'inset 0px 0px 16px 0px rgba(52,211,153,0.14)' },
  big: { flex: 1, padding: 18, gap: 10, borderRadius: 38, overflow: 'hidden', borderWidth: 0, backgroundColor: 'rgba(14,12,23,0.96)', justifyContent: 'space-between' },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 42, paddingHorizontal: 16, borderRadius: 99, backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  square: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  ringWrap: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  tile: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  bars: { flexDirection: 'row', gap: 8, height: 64 },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barTrack: { flex: 1, width: '100%', justifyContent: 'flex-end', borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.05)', overflow: 'hidden' },
  bar: { width: '100%', borderRadius: 6 },
  day: { alignItems: 'center', gap: 6 },
  dayDot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)', backgroundColor: 'rgba(255,255,255,0.03)' },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  statIc: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cta: { height: 54, borderRadius: 99, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginHorizontal: 10 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 34, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.18)' },
});
