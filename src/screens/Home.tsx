// Home: a calm start screen, centred. A shimmering greeting, one question, and seven choice pills
// (four on top, three below) with a light sweeping across them one after another. Tapping a pill shows
// a short loading screen with a quick progress bar, then opens that screen.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { BookOpen, Briefcase, ChefHat, Dumbbell, Flame, ListTodo, Sprout } from 'lucide-react-native';
import { Grad, Shine } from '../components/Grad';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { content } from '../constants/content';
import { colors, font } from '../constants/theme';
import { greeting } from '../helpers/dates';
import { isTask } from '../helpers/habits';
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
const COUNT = 7, STEP = 520, REST = 900; // the sweep spends STEP ms on each pill, then rests

export function HomeScreen({ onGo, onMenu, top, bottom }: { onGo: (a: StartAction) => void; onMenu: () => void; top: number; bottom: number }) {
  const { habits } = useStore();
  // Once there are habits, Habits opens the list instead of the goal picker.
  const hasHabits = habits.habits.some((h) => !isTask(h));
  const idOf = (o: Option): StartAction => (o === 'habit' && hasHabits ? 'track' : o);
  const intro = useRef(new Animated.Value(0)).current;
  const sweep = useRef(new Animated.Value(-1)).current;
  const [loading, setLoading] = useState<StartAction | null>(null);

  useEffect(() => {
    Animated.timing(intro, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(sweep, { toValue: -1, duration: 0, useNativeDriver: true }),
      Animated.delay(REST),
      Animated.timing(sweep, { toValue: COUNT, duration: (COUNT + 1) * STEP, easing: Easing.linear, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [intro, sweep]);

  const rise = (from: number) => ({ opacity: intro, transform: [{ translateY: intro.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] });
  let n = 0;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingTop: top, paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
      <Animated.View style={[styles.head, rise(14)]}>
        <Press onPress={onMenu} to={0.9} style={styles.menu} accessibilityLabel={S.menu}>
          <Svg width={22} height={22} viewBox="0 0 24 24">
            <Defs>
              <LinearGradient id="dots" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#E4DCFF" />
                <Stop offset="1" stopColor="#8E72FF" />
              </LinearGradient>
            </Defs>
            <Circle cx={12} cy={5.5} r={3} fill="url(#dots)" />
            <Circle cx={5.5} cy={17} r={3} fill="url(#dots)" />
            <Circle cx={18.5} cy={17} r={3} fill="url(#dots)" />
          </Svg>
        </Press>
        <Txt size={11.5} font="bold" spacing={0.28} color={colors.accentSoft} center>{S.eyebrow}</Txt>
        <ShimmerTitle text={content.greet[greeting()]} size={34} />
        <Txt size={16} lh={1.4} color={colors.muted} center>{S.ask}</Txt>
      </Animated.View>

      <Animated.View style={[styles.rows, rise(22)]}>
        {ROWS.map((row, r) => (
          <View key={r} style={styles.row}>
            {row.map((o) => {
              const k = n++;
              return <Pill key={o.id} opt={o} k={k} sweep={sweep} onPress={() => setLoading(idOf(o.id))} />;
            })}
          </View>
        ))}
      </Animated.View>
      </ScrollView>
      {loading ? <Loading key={loading} what={loading} onDone={() => { onGo(loading); setTimeout(() => setLoading(null), 350); }} /> : null}
    </View>
  );
}

// One choice. The shared sweep value passes over pill k while it runs from k to k + 1.
function Pill({ opt, k, sweep, onPress }: { opt: Opt; k: number; sweep: Animated.Value; onPress: () => void }) {
  const [w, setW] = useState(90);
  const tx = sweep.interpolate({ inputRange: [k - 0.01, k, k + 1, k + 1.01], outputRange: [-60, -60, w + 10, w + 10], extrapolate: 'clamp' });
  const op = sweep.interpolate({ inputRange: [k - 0.01, k, k + 1, k + 1.01], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' });
  return (
    <Press onPress={onPress} buzz to={0.94} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={styles.pill} accessibilityLabel={S.options[opt.id]}>
      <Animated.View pointerEvents="none" style={[styles.sheen, { opacity: op, transform: [{ translateX: tx }, { skewX: '-18deg' }] }]}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={`pill${k}`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#C9B8FF" stopOpacity="0" />
              <Stop offset="0.5" stopColor="#C9B8FF" stopOpacity="0.45" />
              <Stop offset="1" stopColor="#C9B8FF" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#pill${k})`} />
        </Svg>
      </Animated.View>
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
  // Unbounded is wide; shrink long greetings so they stay on one line.
  const size = Math.min(max, Math.floor((width - 48) / (text.length * 0.74)));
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
      <Txt size={size} lh={1.1} font="display" spacing={-0.035} center numberOfLines={1} style={{ opacity: 0 }} onLayout={(e: any) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>{text}</Txt>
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
          <SvgText x={box.w / 2} y={box.h * 0.79} textAnchor="middle" fontFamily={font.display} fontSize={size} letterSpacing={-0.035 * size} fill="url(#greet)">{text}</SvgText>
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'center', gap: 24, paddingTop: 8 },
  head: { gap: 8, paddingHorizontal: 24, alignItems: 'center' },
  menu: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 14, backgroundColor: colors.surf, borderWidth: 1, borderColor: 'rgba(165,139,255,0.3)', borderTopColor: 'rgba(165,139,255,0.5)', boxShadow: '0px 12px 28px -14px rgba(106,76,240,0.9)' },
  rows: { gap: 8, alignItems: 'center', paddingHorizontal: 12 },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 7 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 12, borderRadius: 99, overflow: 'hidden', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  sheen: { position: 'absolute', top: -4, bottom: -4, left: 0, width: 44 },
  loading: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: colors.bg, zIndex: 50 },
  track: { height: 6, borderRadius: 99, overflow: 'hidden', backgroundColor: colors.surf2, marginTop: 6 },
  fill: { height: '100%', borderRadius: 99, overflow: 'hidden' },
});
