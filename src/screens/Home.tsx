// Home: the brand mark and menu on top, a big greeting, then a stack of glass cards, one per thing you can
// do, each with a live summary. Tapping a card shows
// a short loading screen with a quick progress bar, then opens that screen.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { BookOpen, Briefcase, ChefHat, Dumbbell, Flame, ListTodo, Moon, Sprout } from 'lucide-react-native';
import { fmtHM, sleptMin } from './Sleep';
import { addDays } from '../helpers/dates';
import { Icon } from '../components/Icon';
import { Obsidian } from '../components/Obsidian';
import { Grad, Shine } from '../components/Grad';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { content } from '../constants/content';
import { colors, font } from '../constants/theme';
import { fmtK, greeting, today } from '../helpers/dates';
import { focusedToday } from '../helpers/focus';
import { balance } from '../helpers/food';
import { burnOn, liveNow, weekCount } from '../helpers/gym';
import { RECIPES } from '../constants/recipes';
import { dayCount, isTask, status, streak } from '../helpers/habits';
import { useStore } from '../store';

const S = content.start;
export type StartAction = keyof typeof S.options;
type Option = Exclude<StartAction, 'track'>;
type Opt = { id: Option; Ic: typeof Sprout; tint: string };

const ROWS: Opt[][] = [
  [
    { id: 'habit', Ic: Sprout, tint: '#4ADE80' },
    { id: 'todo', Ic: ListTodo, tint: '#FBBF24' },
    { id: 'study', Ic: BookOpen, tint: '#C4A8FF' },
    { id: 'work', Ic: Briefcase, tint: '#7DD3FC' },
  ],
  [
    { id: 'workout', Ic: Dumbbell, tint: '#5CC8FF' },
    { id: 'sleep', Ic: Moon, tint: '#A5B4FC' },
    { id: 'calories', Ic: Flame, tint: '#FF8A4C' },
    { id: 'cook', Ic: ChefHat, tint: '#F472B6' },
  ],
];

export function HomeScreen({ onGo, onMenu, top, bottom }: { onGo: (a: StartAction) => void; onMenu: () => void; top: number; bottom: number }) {
  const { habits } = useStore();
  // Once there are habits, Habits opens the list instead of the goal picker.
  const hasHabits = habits.habits.some((h) => !isTask(h));
  const idOf = (o: Option): StartAction => (o === 'habit' && hasHabits ? 'track' : o);
  const intro = useRef(new Animated.Value(0)).current;
  const [loading, setLoading] = useState<StartAction | null>(null);

  useEffect(() => {
    Animated.timing(intro, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [intro]);

  const rise = (from: number) => ({ opacity: intro, transform: [{ translateY: intro.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] });

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingTop: top, paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
      <Animated.View style={[styles.topRow, rise(10)]}>
        <View style={styles.round}><Icon name="spark" size={22} color={colors.white} /></View>
        <Press onPress={onMenu} to={0.9} style={styles.round} accessibilityLabel={S.menu}>
          <Icon name="menu" size={22} color={colors.fg} />
        </Press>
      </Animated.View>
      <Animated.View style={[styles.head, rise(14)]}>
        <ShimmerTitle text={content.greet[greeting()]} size={30} />
        <Txt size={14} color={colors.muted}>{S.ask}</Txt>
      </Animated.View>
      <Animated.View style={rise(20)}>
        <Deck opts={ROWS.flat()} onOpen={(o) => setLoading(idOf(o.id))} />
      </Animated.View>
      </ScrollView>
      {loading ? <Loading key={loading} what={loading} onDone={() => { onGo(loading); setTimeout(() => setLoading(null), 350); }} /> : null}
    </View>
  );
}

// One card per choice, stacked down the page, each with a live summary of that part of your day.
// They rise in one after another.
function useSummary(opt: Opt) {
  const { habits, focus, food, gym, profile, recipes, desk, sleep } = useStore();
  const C = S.cards;
  const k = today();
  const sum = ((): { stat: string; unit: string; line: string } => {
    switch (opt.id) {
      case 'habit': {
        const { d, n } = dayCount(habits);
        const best = habits.habits.filter((h) => !isTask(h)).reduce((m, h) => Math.max(m, streak(h)), 0);
        if (!habits.habits.some((h) => !isTask(h))) return { stat: '0', unit: C.habitsUnit, line: C.habitsNone };
        return { stat: `${d}/${n}`, unit: C.doneUnit, line: best > 1 ? C.streak(best) : C.habitsLine };
      }
      case 'todo': {
        const all = habits.habits.filter(isTask).map((h) => status(habits, h)).filter((x) => x.due || x.done);
        const left = all.filter((x) => !x.done).length;
        return { stat: String(left), unit: C.leftUnit, line: all.length ? C.todoLine(all.length - left, all.length) : C.todoNone };
      }
      case 'study':
      case 'work': {
        const fo = focusedToday(focus);
        const why = ((opt.id === 'study' ? desk.studyFor : desk.workFor) || '').trim();
        return { stat: String(fo.min), unit: C.minUnit, line: why ? (opt.id === 'study' ? C.studyFor(why) : C.workOn(why)) : C.focusLine(fo.n) };
      }
      case 'workout': {
        const live = liveNow(gym);
        return { stat: String(weekCount(gym)), unit: C.weekUnit, line: live ? C.resume : burnOn(gym) ? C.burnt(fmtK(burnOn(gym))) : C.workoutLine };
      }
      case 'sleep': {
        const l = sleep[k] || sleep[addDays(k, -1)];
        return { stat: l ? fmtHM(sleptMin(l.bed, l.wake)).replace(/ \d+m$/, '') : '—', unit: C.sleepUnit, line: l ? C.sleepLine(fmtHM(sleptMin(l.bed, l.wake))) : C.sleepNone };
      }
      case 'calories': {
        const b = balance(food, gym, profile, k), left = b.out - b.eaten;
        return { stat: fmtK(b.eaten), unit: 'kcal', line: left >= 0 ? C.kcalLeft(fmtK(left)) : C.kcalOver(fmtK(-left)) };
      }
      default: {
        const n = RECIPES.filter((r) => !recipes.del.includes(r.id)).length + recipes.add.length;
        return { stat: String(n), unit: C.recipesUnit, line: C.cookLine };
      }
    }
  })();
  return sum;
}

// A deck of big cards, one per choice, the next ones peeking out on the right. Swipe left for the next,
// right for the one before; tap Open (or the card) to go there.
function Deck({ opts, onOpen }: { opts: Opt[]; onOpen: (o: Opt) => void }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width, 520) - 40 - 34;
  const H = Math.round(Math.min(440, W * 1.18));
  const n = opts.length;
  const [idx, setIdx] = useState(0);
  const pan = useRef(new Animated.Value(0)).current;
  const busy = useRef(false);
  const p = pan.interpolate({ inputRange: [-W, 0], outputRange: [1, 0], extrapolate: 'clamp' });
  const go = (dir: 1 | -1) => {
    if (busy.current) return;
    busy.current = true;
    if (dir === 1) {
      Animated.timing(pan, { toValue: -W * 1.15, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => {
        setIdx((i) => (i + 1) % n); pan.setValue(0); busy.current = false;
      });
    } else {
      setIdx((i) => (i - 1 + n) % n); pan.setValue(-W * 1.15);
      Animated.timing(pan, { toValue: 0, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => { busy.current = false; });
    }
  };
  const responder = useRef(PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => { if (!busy.current) pan.setValue(g.dx); },
    onPanResponderRelease: (_, g) => {
      if (g.dx < -W * 0.25 || g.vx < -0.6) goRef.current(1);
      else if (g.dx > W * 0.25 || g.vx > 0.6) { pan.setValue(0); goRef.current(-1); }
      else Animated.spring(pan, { toValue: 0, useNativeDriver: true, speed: 18, bounciness: 6 }).start();
    },
    onPanResponderTerminate: () => Animated.spring(pan, { toValue: 0, useNativeDriver: true }).start(),
  })).current;
  const goRef = useRef(go);
  goRef.current = go;

  // Where a card sits at depth d: smaller, and pushed right so its edge peeks out.
  const at = (d: number) => { const sc = 1 - 0.07 * d; return { sc, tx: d * 17 + ((1 - sc) * W) / 2 }; };
  const shown = [2, 1, 0].map((d) => ({ d, o: opts[(idx + d) % n] }));
  return (
    <View style={{ gap: 14 }}>
      <View style={{ height: H, width: W + 34 }} {...responder.panHandlers}>
        {shown.map(({ d, o }) => {
          const from = at(d), to = at(Math.max(0, d - 1));
          const style = d === 0
            ? { transform: [{ translateX: pan.interpolate({ inputRange: [-W * 1.15, 0, W], outputRange: [-W * 1.15, 0, W * 0.2] }) }, { rotate: pan.interpolate({ inputRange: [-W, 0, W], outputRange: ['-6deg', '0deg', '2deg'] }) }] }
            : { transform: [{ translateX: p.interpolate({ inputRange: [0, 1], outputRange: [from.tx, to.tx] }) }, { scale: p.interpolate({ inputRange: [0, 1], outputRange: [from.sc, to.sc] }) }], opacity: d === 2 ? p.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0.85] }) : p.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) };
          return (
            <Animated.View key={o.id} style={[styles.slot, { width: W, height: H, zIndex: 3 - d }, style]}>
              <BigCard opt={o} front={d === 0} onOpen={() => onOpen(o)} />
            </Animated.View>
          );
        })}
      </View>
      <View style={styles.dots}>
        {opts.map((o, i) => <View key={o.id} style={[styles.dot, i === idx && styles.dotOn]} />)}
      </View>
    </View>
  );
}

// One big card: a coloured glow over glass, a badge with today's number, a large icon, the title,
// a line about today, and an Open button.
function BigCard({ opt, front, onOpen }: { opt: Opt; front: boolean; onOpen: () => void }) {
  const sum = useSummary(opt);
  return (
    <Press onPress={onOpen} disabled={!front} to={0.98} style={styles.big} accessibilityLabel={`${S.options[opt.id]}. ${sum.line}`}>
      <Obsidian />
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={`bg${opt.id}`} cx="50%" cy="32%" r="65%">
            <Stop offset="0" stopColor={opt.tint} stopOpacity="0.45" />
            <Stop offset="0.6" stopColor={opt.tint} stopOpacity="0.08" />
            <Stop offset="1" stopColor={opt.tint} stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id={`fade${opt.id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.45" stopColor="#000" stopOpacity="0" />
            <Stop offset="1" stopColor="#000" stopOpacity="0.75" />
          </LinearGradient>
        </Defs>
        <Rect width="100" height="100" fill={`url(#bg${opt.id})`} />
        <Rect width="100" height="100" fill={`url(#fade${opt.id})`} />
      </Svg>
      <View style={styles.badge}>
        <opt.Ic size={14} color={opt.tint} strokeWidth={2.4} />
        <Txt size={13} font="bold">{`${sum.stat} ${sum.unit}`}</Txt>
      </View>
      <View style={styles.bigIcon}>
        <View style={[styles.bigIconBg, { backgroundColor: `${opt.tint}24`, borderColor: `${opt.tint}55` }]}>
          <opt.Ic size={64} color={opt.tint} strokeWidth={1.6} />
        </View>
      </View>
      <View style={{ gap: 6 }}>
        <Txt size={34} font="display" spacing={-0.02} lh={1.1} numberOfLines={1}>{S.options[opt.id]}</Txt>
        <Txt size={14} color={colors.muted} numberOfLines={2}>{sum.line}</Txt>
      </View>
      <View style={styles.openRow}>
        <Press onPress={onOpen} disabled={!front} to={0.96} style={styles.open} accessibilityLabel={`${S.open} ${S.options[opt.id]}`}>
          <Icon name="play" size={15} color={colors.fg} />
          <Txt size={16} font="bold">{S.open}</Txt>
        </Press>
      </View>
    </Press>
  );
}

// A short in-between screen: "Loading your habits" with a quick, smooth progress bar.
function Loading({ what, onDone }: { what: StartAction; onDone: () => void }) {
  const fade = useRef(new Animated.Value(0)).current;
  const bar = useRef(new Animated.Value(0)).current;
  const { width } = useWindowDimensions();
  const barW = Math.min(240, width - 96);
  useEffect(() => {
    Animated.sequence([
      Animated.timing(fade, { toValue: 1, duration: 160, useNativeDriver: true }),
      Animated.timing(bar, { toValue: 1, duration: 750, easing: Easing.bezier(0.25, 0.8, 0.3, 1), useNativeDriver: true }),
      Animated.delay(80),
    ]).start(({ finished }) => { if (finished) onDone(); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Animated.View style={[styles.loading, { opacity: fade }]}>
      <Txt size={11.5} font="bold" spacing={0.28} color={colors.accentSoft} center>{S.eyebrow}</Txt>
      <Txt size={20} font="display" spacing={-0.02} center>{S.loading[what]}</Txt>
      <View style={[styles.track, { width: barW }]}>
        <Animated.View style={[styles.fill, { width: barW, transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [-barW, 0] }) }] }]}>
          <Grad radius={99} />
          <Shine radius={99} alpha={0.5} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

// The greeting, drawn as SVG text so a violet sheen can sweep across the letters every few seconds.
function ShimmerTitle({ text, size: max }: { text: string; size: number }) {
  const { width } = useWindowDimensions();
  // Space Mono is about 0.62em a letter; shrink long greetings so they stay on one line.
  const size = Math.min(max, Math.floor((width - 40) / (text.length * 0.64)));
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [p, setP] = useState(-0.3);
  useEffect(() => {
    let raf = 0, start = 0, alive = true;
    const SWEEP = 1400, GAP = 2200;
    const frame = (ts: number) => {
      if (!alive) return;
      if (!start) start = ts;
      const t = (ts - start) % (SWEEP + GAP);
      const next = t < SWEEP ? -0.3 + (t / SWEEP) * 1.6 : -0.3;
      setP((old) => (old === next ? old : next));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, []);
  const c = (x: number) => Math.min(1, Math.max(0, x));
  return (
    <View>
      {/* invisible copy sets the size; the SVG draws on top of it */}
      <Txt size={size} lh={1.15} font="display" spacing={-0.03} numberOfLines={1} style={{ opacity: 0 }} onLayout={(e: any) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>{text}</Txt>
      {box.w ? (
        <Svg width={box.w} height={box.h} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <LinearGradient id="greet" x1="0" y1="0" x2="1" y2="0.25">
              <Stop offset="0" stopColor={colors.fg} />
              <Stop offset={c(p - 0.18)} stopColor={colors.fg} />
              <Stop offset={c(p - 0.06)} stopColor="#E4DCFF" />
              <Stop offset={c(p)} stopColor="#A58BFF" />
              <Stop offset={c(p + 0.06)} stopColor="#E4DCFF" />
              <Stop offset={c(p + 0.18)} stopColor={colors.fg} />
              <Stop offset="1" stopColor={colors.fg} />
            </LinearGradient>
          </Defs>
          <SvgText x={0} y={box.h * 0.78} textAnchor="start" fontFamily={font.display} fontSize={size} letterSpacing={-0.03 * size} fill="url(#greet)">{text}</SvgText>
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { position: 'absolute', left: 0, top: 0 },
  big: { flex: 1, justifyContent: 'space-between', padding: 18, borderRadius: 30, overflow: 'hidden', backgroundColor: '#0E0C16', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderTopColor: 'rgba(255,255,255,0.24)', boxShadow: '0px 24px 50px -20px rgba(0,0,0,0.95)' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', height: 34, paddingHorizontal: 13, borderRadius: 99, backgroundColor: 'rgba(0,0,0,0.45)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  bigIcon: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bigIconBg: { width: 130, height: 130, borderRadius: 40, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  openRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  open: { flex: 1, height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)' },
  dotOn: { width: 18, backgroundColor: colors.white },
  stack: { gap: 10 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 15, paddingHorizontal: 15, borderRadius: 24, overflow: 'hidden', backgroundColor: 'rgba(18,16,28,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)', borderTopColor: 'rgba(255,255,255,0.22)' },
  cardGlow: { position: 'absolute', width: 120, height: 120, borderRadius: 60, left: -50, top: -50, opacity: 0.12 },
  cardIc: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  cardStat: { alignItems: 'flex-end', minWidth: 54 },
  wrap: { flexGrow: 1, gap: 20, paddingHorizontal: 20 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  round: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  head: { gap: 6, marginTop: 6 },
  loading: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: colors.bg, zIndex: 50 },
  track: { height: 6, borderRadius: 99, overflow: 'hidden', backgroundColor: colors.surf2, marginTop: 6 },
  fill: { height: '100%', borderRadius: 99, overflow: 'hidden' },
});
