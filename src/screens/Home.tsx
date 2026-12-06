// Home: a calm evening scene. A small eyebrow and a big serif greeting with a moon (or sun) over hills,
// then a stack of big glass cards, one per thing you can do. Each card has its own colour, a progress
// ring around a glowing icon, this week's days, two stats and a big button. Swipe for the next card.
import { BarChart3, BookOpen, Briefcase, ChefHat, Dumbbell, Flame, ListTodo, Moon, Sprout, Sun, Trophy, ArrowRight } from 'lucide-react-native';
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
import { balance, loggedOn } from '../helpers/food';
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
  const night = g === 'evening' || g === 'night';

  return (
    <View style={{ flex: 1 }}>
      <Scene night={night} top={top} />
      <ScrollView contentContainerStyle={[styles.wrap, { paddingTop: top, paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.head, rise(10)]}>
          <View style={styles.eyebrow}>
            {night ? <Moon size={22} color="#C4B5FD" fill="#C4B5FD" /> : <Sun size={22} color="#FCD34D" />}
            <Txt size={13.5} font="semibold" spacing={0.22} color="rgba(255,255,255,0.72)">{content.greet[g].toUpperCase()}</Txt>
          </View>
          <Txt size={44} font="head" lh={1.2} numberOfLines={1} adjustsFontSizeToFit>{`${content.greet[g]},`}</Txt>
          <Txt size={16} color="rgba(255,255,255,0.62)">{S.ask}</Txt>
        </Animated.View>
        <Animated.View style={rise(20)}>
          <Deck opts={OPTS} onOpen={(o) => onGo(idOf(o.id))} />
        </Animated.View>
      </ScrollView>
    </View>
  );
}

// The picture behind the greeting: a glowing moon (or sun) over layered hills and a few pines.
function Scene({ night, top }: { night: boolean; top: number }) {
  const { width } = useWindowDimensions();
  const w = width, h = top + 230;
  const orb = night ? '#E9E3FF' : '#FFE6A3';
  return (
    <Svg pointerEvents="none" width={w} height={h} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="sky" cx="80%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#7B4DFF" stopOpacity="0.55" />
          <Stop offset="1" stopColor="#7B4DFF" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={orb} stopOpacity="0.55" />
          <Stop offset="1" stopColor={orb} stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="orb" cx="40%" cy="38%" r="65%">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor={night ? '#B9A8F2' : '#F6B73C'} />
        </RadialGradient>
        <LinearGradient id="hill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#3B2386" stopOpacity="0.85" />
          <Stop offset="1" stopColor="#120A2A" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect width={w} height={h} fill="url(#sky)" />
      <Circle cx={w * 0.84} cy={top + 62} r={78} fill="url(#halo)" />
      <Circle cx={w * 0.84} cy={top + 62} r={38} fill="url(#orb)" />
      {night ? <><Circle cx={w * 0.84 - 10} cy={top + 52} r={6} fill="#A898E6" opacity={0.45} /><Circle cx={w * 0.84 + 12} cy={top + 72} r={8} fill="#A898E6" opacity={0.35} /><Circle cx={w * 0.84 + 6} cy={top + 46} r={3.5} fill="#A898E6" opacity={0.4} /></> : null}
      <Path d={`M ${w * 0.45} ${top + 190} L ${w * 0.66} ${top + 120} L ${w * 0.78} ${top + 150} L ${w * 0.92} ${top + 100} L ${w} ${top + 130} L ${w} ${h} L ${w * 0.45} ${h} Z`} fill="url(#hill)" />
      {[0.86, 0.9, 0.95, 0.99].map((x, i) => {
        const bx = w * x, by = top + 150 + i * 6, hh = 46 + (i % 2) * 18;
        return <Path key={x} d={`M ${bx} ${by - hh} L ${bx - 9} ${by} L ${bx + 9} ${by} Z`} fill="#0F0A22" opacity={0.85} />;
      })}
    </Svg>
  );
}

type CardData = { badge: string; pct: number; line: string; week: (boolean | null)[]; stats: [typeof Flame, string, string][]; cta: string };

function useCard(opt: Opt): CardData {
  const { habits, focus, food, gym, profile, recipes, desk, sleep } = useStore();
  const C = S.cards, k = today(), wk = weekKeys();
  const future = (d: string) => d > k;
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
      const did = (day: string) => habits.habits.some((h) => isTask(h) && fin(h, day));
      const up = habits.habits.filter((h) => isTask(h) && h.next > k).length;
      return { badge: C.leftBadge(left), pct: all.length ? done / all.length : 0, line: C.todoTag, week: wk.map((x) => (future(x) ? null : did(x))), stats: [[ListTodo, String(done), C.doneToday], [BarChart3, String(up), C.upcoming]], cta: C.cta.todo };
    }
    case 'study':
    case 'work': {
      const fo = focusedToday(focus);
      const why = ((opt.id === 'study' ? desk.studyFor : desk.workFor) || '').trim();
      return { badge: `${fo.min} min today`, pct: Math.min(1, fo.min / 120), line: why ? (opt.id === 'study' ? C.studyFor(why) : C.workOn(why)) : opt.id === 'study' ? C.studyTag : C.workTag, week: wk.map((x) => (future(x) ? null : x === k ? fo.min > 0 : null)), stats: [[Flame, String(fo.n), C.sessions], [BarChart3, `${fo.min}m`, C.focused]], cta: C.cta[opt.id] };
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
      return { badge: l ? fmtHM(lm) : C.noSleep, pct: Math.min(1, lm / 480), line: C.sleepTag, week: wk.map((x) => (future(x) ? null : sleep[x] ? sleptMin(sleep[x].bed, sleep[x].wake) >= 420 : false)), stats: [[Moon, avg ? fmtHM(avg) : '—', C.avg], [Trophy, mins.length ? fmtHM(Math.max(...mins)) : '—', C.bestNight]], cta: C.cta.sleep };
    }
    case 'calories': {
      const b = balance(food, gym, profile, k), left = b.out - b.eaten;
      return { badge: `${fmtK(b.eaten)} kcal`, pct: b.out ? Math.min(1, b.eaten / b.out) : 0, line: C.caloriesTag, week: wk.map((x) => (future(x) ? null : loggedOn(food, x))), stats: [[Flame, fmtK(b.out), C.target], [BarChart3, fmtK(Math.abs(left)), left >= 0 ? C.left : C.over]], cta: C.cta.calories };
    }
    default: {
      const all = [...recipes.add, ...RECIPES.filter((r) => !recipes.del.includes(r.id))];
      return { badge: `${all.length} recipes`, pct: 1, line: C.cookLine, week: wk.map(() => null), stats: [[Sprout, String(all.filter((r) => r.type === 'veg').length), C.veg], [Flame, String(all.filter((r) => r.type !== 'veg').length), C.nonveg]], cta: C.cta.cook };
    }
  }
}

// Stacked cards on a native horizontal scroll: the front card fills the width and the next ones sit
// behind it, edges peeking out on the right; each card's place follows the scroll on the UI thread.
function Deck({ opts, onOpen }: { opts: Opt[]; onOpen: (o: Opt) => void }) {
  const { width } = useWindowDimensions();
  const PEEK = 12, DEPTH = 2;
  const W = Math.min(width, 560) - 40 - PEEK * DEPTH;
  const H = Math.round(Math.min(640, Math.max(560, W * 1.62)));
  const GAP = 14, I = W + GAP;
  const x = useRef(new Animated.Value(0)).current;
  const [idx, setIdx] = useState(0);
  const n = opts.length;
  return (
    <View style={{ gap: 18 }}>
      <Animated.ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={I}
        decelerationRate="fast"
        disableIntervalMomentum
        style={styles.deck}
        contentContainerStyle={{ paddingLeft: 20, paddingRight: width - 20 - W, gap: GAP, paddingVertical: 6 }}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: true })}
        onMomentumScrollEnd={(e) => setIdx(Math.min(n - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.x / I))))}
      >
        {opts.map((o, i) => {
          const tx = x.interpolate({ inputRange: [(i - 1) * I, i * I], outputRange: [-(I - PEEK), 0], extrapolateLeft: 'extend', extrapolateRight: 'clamp' });
          const op = x.interpolate({ inputRange: [(i - DEPTH - 1) * I, (i - DEPTH) * I], outputRange: [0, 1], extrapolate: 'clamp' });
          return (
            <Animated.View key={o.id} renderToHardwareTextureAndroid style={{ width: W, height: H, zIndex: n - i, elevation: n - i, opacity: op, transform: [{ translateX: tx }] }}>
              <BigCard opt={o} w={W} onOpen={() => onOpen(o)} />
            </Animated.View>
          );
        })}
      </Animated.ScrollView>
      <View style={styles.dots}>
        {opts.map((o, i) => <View key={o.id} style={[styles.dot, i === idx && { width: 44, backgroundColor: opts[idx].tint }]} />)}
      </View>
    </View>
  );
}

// The progress ring around the icon, with a bright dot where it ends.
function Ring({ size, pct, tint }: { size: number; pct: number; tint: string }) {
  const r = size / 2 - 6, c = size / 2, len = 2 * Math.PI * r, p = Math.max(0.001, Math.min(1, pct));
  const a = -Math.PI / 2 + p * 2 * Math.PI;
  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      <Circle cx={c} cy={c} r={r} stroke="rgba(255,255,255,0.07)" strokeWidth={6} fill="none" />
      <Circle cx={c} cy={c} r={r} stroke={tint} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={`${len * p} ${len}`} transform={`rotate(-90 ${c} ${c})`} />
      {pct > 0.02 && pct < 1 ? <Circle cx={c + r * Math.cos(a)} cy={c + r * Math.sin(a)} r={7} fill="#FFFFFF" /> : null}
    </Svg>
  );
}

const BigCard = React.memo(function BigCard({ opt, w, onOpen }: { opt: Opt; w: number; onOpen: () => void }) {
  const d = useCard(opt);
  const ring = Math.round(Math.min(220, w * 0.62)), tile = Math.round(ring * 0.58);
  const showWeek = d.week.some((x) => x !== null);
  return (
    <View style={[styles.big, { borderColor: 'rgba(170,130,255,0.55)', boxShadow: `0px 0px 28px -6px rgba(140,90,255,0.55)` }]}>
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id={`base${opt.id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#2A1F48" />
            <Stop offset="0.55" stopColor="#151124" />
            <Stop offset="1" stopColor="#0F0C1A" />
          </LinearGradient>
          <RadialGradient id={`glow${opt.id}`} cx="50%" cy="30%" r="55%">
            <Stop offset="0" stopColor={opt.tint} stopOpacity="0.22" />
            <Stop offset="1" stopColor={opt.tint} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100" height="100" fill={`url(#base${opt.id})`} />
        <Rect width="100" height="100" fill={`url(#glow${opt.id})`} />
      </Svg>
      <View style={styles.cardTop}>
        <View style={styles.badge}>
          <opt.Ic size={17} color={opt.tint} strokeWidth={2.4} />
          <Txt size={15} font="bold">{d.badge}</Txt>
        </View>
        <Press onPress={onOpen} to={0.92} style={styles.square} accessibilityLabel={S.options[opt.id]}>
          <BarChart3 size={20} color={colors.fg} strokeWidth={2.4} />
        </Press>
      </View>
      <Press onPress={onOpen} to={0.97} style={[styles.ringWrap, { width: ring, height: ring }]} accessibilityLabel={S.options[opt.id]}>
        <Ring size={ring} pct={d.pct} tint={opt.tint} />
        <View style={[styles.tile, { width: tile, height: tile, borderRadius: tile * 0.3, backgroundColor: `${opt.deep}CC`, borderColor: `${opt.tint}AA`, boxShadow: `0px 0px 34px 4px ${opt.tint}55` }]}>
          <opt.Ic size={tile * 0.48} color={opt.tint} strokeWidth={2} />
        </View>
      </Press>
      <View style={{ gap: 4 }}>
        <Txt size={38} font="head" lh={1.2} numberOfLines={1} adjustsFontSizeToFit>{S.options[opt.id]}</Txt>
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
      ) : null}
      <View style={styles.stats}>
        {d.stats.map(([Ic, v, label]) => (
          <View key={label} style={styles.stat}>
            <View style={[styles.statIc, { backgroundColor: `${opt.tint}1F` }]}><Ic size={18} color={opt.tint} strokeWidth={2.2} /></View>
            <View style={{ flexShrink: 1 }}>
              <Txt size={15.5} font="bold" numberOfLines={1}>{v}</Txt>
              <Txt size={12} color={colors.muted} numberOfLines={1}>{label}</Txt>
            </View>
          </View>
        ))}
      </View>
      <Press onPress={onOpen} to={0.96} style={[styles.cta, { boxShadow: `0px 10px 26px -10px ${opt.tint}` }]} accessibilityLabel={d.cta}>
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
  wrap: { flexGrow: 1, gap: 22, paddingHorizontal: 20 },
  head: { gap: 6 },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  deck: { marginHorizontal: -20 },
  big: { flex: 1, padding: 18, gap: 14, borderRadius: 34, overflow: 'hidden', borderWidth: 1.5, backgroundColor: '#151124', justifyContent: 'space-between' },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 42, paddingHorizontal: 16, borderRadius: 99, backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  square: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  ringWrap: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  tile: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: 6 },
  dayDot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)', backgroundColor: 'rgba(255,255,255,0.03)' },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  statIc: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cta: { height: 58, borderRadius: 99, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginHorizontal: 10 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 34, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.18)' },
});
