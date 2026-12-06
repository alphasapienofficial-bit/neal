// Home, in the glass-and-mono style: the brand mark and menu on top, a big mono greeting, a frosted
// "Today" card with the day's numbers, then seven choice pills (four, then three). Tapping a pill shows
// a short loading screen with a quick progress bar, then opens that screen.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { BookOpen, Briefcase, ChefHat, Dumbbell, Flame, ListTodo, Sprout, Timer } from 'lucide-react-native';
import { Mark } from '../components/Chrome';
import { Icon } from '../components/Icon';
import { Obsidian } from '../components/Obsidian';
import { Grad, Shine } from '../components/Grad';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { content } from '../constants/content';
import { colors, font } from '../constants/theme';
import { fmtK, greeting, nice, today } from '../helpers/dates';
import { focusedToday } from '../helpers/focus';
import { eatenOn, loggedOn } from '../helpers/food';
import { burnOn, weekCount } from '../helpers/gym';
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
        <Mark />
        <Press onPress={onMenu} to={0.9} style={styles.round} accessibilityLabel={S.menu}>
          <Icon name="menu" size={19} color={colors.fg} />
        </Press>
      </Animated.View>
      <Animated.View style={[styles.head, rise(14)]}>
        <ShimmerTitle text={content.greet[greeting()]} size={30} />
        <Txt size={14} color={colors.muted}>{S.ask}</Txt>
      </Animated.View>
      <Animated.View style={rise(18)}><TodayCard /></Animated.View>
      <Animated.View style={[styles.rows, rise(22)]}>
        {ROWS.map((row, r) => (
          <View key={r} style={styles.row}>
            {row.map((o) => <Pill key={o.id} opt={o} onPress={() => setLoading(idOf(o.id))} />)}
          </View>
        ))}
      </Animated.View>
      </ScrollView>
      {loading ? <Loading key={loading} what={loading} onDone={() => { onGo(loading); setTimeout(() => setLoading(null), 350); }} /> : null}
    </View>
  );
}

// The frosted card of today's numbers, like a stats panel: rows of label and value, then a row of icon counts.
function TodayCard() {
  const { habits, focus, food, gym, pro } = useStore();
  const { d, n } = dayCount(habits);
  const tasksLeft = habits.habits.filter(isTask).map((h) => status(habits, h)).filter((x) => x.due && !x.done).length;
  const best = habits.habits.filter((h) => !isTask(h)).reduce((m, h) => Math.max(m, streak(h)), 0);
  const fo = focusedToday(focus);
  const rows: [string, string][] = [
    [S.card.habits, n ? `${d}/${n}` : '0'],
    [S.card.focus, `${fo.min} min`],
    [S.card.eaten, pro && loggedOn(food, today()) ? `${fmtK(eatenOn(food, today()))} kcal` : '—'],
    [S.card.burnt, `${fmtK(burnOn(gym))} kcal`],
  ];
  const counts: [typeof ListTodo, number, string][] = [
    [ListTodo, tasksLeft, S.card.tasksLeft],
    [Flame, best, S.card.streak],
    [Dumbbell, weekCount(gym), S.card.workouts],
    [Timer, fo.n, S.card.sessions],
  ];
  return (
    <View style={styles.card}>
      <Obsidian />
      <View style={styles.cardHead}>
        <Txt size={15} font="display">{S.card.title}</Txt>
        <Txt size={11} font="mono" color={colors.muted}>{nice(today())}</Txt>
      </View>
      <View style={{ gap: 9 }}>
        {rows.map(([k, v]) => (
          <View key={k} style={styles.stat}>
            <Txt size={13} color={colors.muted}>{k}</Txt>
            <Txt size={14} font="display">{v}</Txt>
          </View>
        ))}
      </View>
      <View style={styles.counts}>
        {counts.map(([Ic, v, label]) => (
          <View key={label} style={styles.count} accessibilityLabel={`${label}: ${v}`}>
            <Ic size={15} color={colors.fg} strokeWidth={1.9} />
            <Txt size={13} font="mono">{String(v)}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

// One choice.
function Pill({ opt, onPress }: { opt: Opt; onPress: () => void }) {
  return (
    <Press onPress={onPress} buzz to={0.94} style={styles.pill} accessibilityLabel={S.options[opt.id]}>
      <opt.Ic size={14} color={opt.tint} strokeWidth={2.4} />
      <Txt size={13} font="semibold" numberOfLines={1}>{S.options[opt.id]}</Txt>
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
  wrap: { flexGrow: 1, gap: 20, paddingHorizontal: 20 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  round: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  head: { gap: 6, marginTop: 6 },
  card: { gap: 16, padding: 18, borderRadius: 26, overflow: 'hidden', backgroundColor: 'rgba(18,16,28,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)', borderTopColor: 'rgba(255,255,255,0.22)' },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stat: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  counts: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 4 },
  count: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rows: { gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 12, borderRadius: 99, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  loading: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: colors.bg, zIndex: 50 },
  track: { height: 6, borderRadius: 99, overflow: 'hidden', backgroundColor: colors.surf2, marginTop: 6 },
  fill: { height: '100%', borderRadius: 99, overflow: 'hidden' },
});
