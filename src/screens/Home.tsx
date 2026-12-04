// Home: a calm start screen, centred. A shimmering greeting, one question, and a row of choice pills.
// Picking a pill brings in a short hint and a shimmering Next button that takes you to the right screen.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, FlatList, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { ArrowRight, BookOpen, Briefcase, ChefHat, Dumbbell, Flame, ListTodo, Sprout } from 'lucide-react-native';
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

const OPTIONS: { id: Option; Ic: typeof Sprout; tint: string }[] = [
  { id: 'habit', Ic: Sprout, tint: '#4ADE80' },
  { id: 'workout', Ic: Dumbbell, tint: '#5CC8FF' },
  { id: 'todo', Ic: ListTodo, tint: '#FBBF24' },
  { id: 'calories', Ic: Flame, tint: '#FF8A4C' },
  { id: 'cook', Ic: ChefHat, tint: '#F472B6' },
  { id: 'study', Ic: BookOpen, tint: '#C4A8FF' },
  { id: 'work', Ic: Briefcase, tint: '#7DD3FC' },
];

export function HomeScreen({ onGo, onMenu, top, bottom }: { onGo: (a: StartAction) => void; onMenu: () => void; top: number; bottom: number }) {
  const { habits } = useStore();
  // Once there are habits, the first choice becomes "Track habits".
  const hasHabits = habits.habits.some((h) => !isTask(h));
  const idOf = (o: Option): StartAction => (o === 'habit' && hasHabits ? 'track' : o);
  const [pick, setPick] = useState<StartAction | null>(null);
  const intro = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(intro, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [intro]);

  const go = () => {
    if (!pick) return;
    onGo(pick);
    setTimeout(() => setPick(null), 400);
  };

  const rise = (from: number) => ({ opacity: intro, transform: [{ translateY: intro.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] });

  return (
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

      <Animated.View style={rise(22)}>
        <FlatList
          horizontal
          data={OPTIONS}
          keyExtractor={(o) => o.id}
          showsHorizontalScrollIndicator={false}
          style={styles.row}
          contentContainerStyle={styles.rowIn}
          renderItem={({ item: { id: o, Ic, tint } }) => {
            const id = idOf(o), on = pick === id;
            return (
              <Press onPress={() => setPick(on ? null : id)} to={0.95} style={[styles.pill, on && styles.pillOn]} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={S.options[id]}>
                {on ? <><Grad radius={99} /><Shine radius={99} alpha={0.45} /></> : null}
                <View style={[styles.dot, { backgroundColor: on ? 'rgba(11,8,22,0.9)' : `${tint}1F` }]}>
                  <Ic size={14} color={tint} strokeWidth={2.4} />
                </View>
                <Txt size={13.5} font="semibold" color={on ? colors.onAccent : colors.fg} numberOfLines={1}>{S.options[id]}</Txt>
              </Press>
            );
          }}
        />
      </Animated.View>

      {pick ? <Next key={pick} hint={S.hint[pick]} onPress={go} /> : null}
    </ScrollView>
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

// The hint and Next button. They rise in, then a soft light sweeps across the button every couple of seconds.
function Next({ hint, onPress }: { hint: string; onPress: () => void }) {
  const inT = useRef(new Animated.Value(0)).current;
  const sweep = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(160);
  useEffect(() => {
    Animated.spring(inT, { toValue: 1, useNativeDriver: true, speed: 15, bounciness: 7 }).start();
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(250),
      Animated.timing(sweep, { toValue: 1, duration: 950, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(sweep, { toValue: 0, duration: 0, useNativeDriver: true }),
      Animated.delay(1300),
    ]));
    loop.start();
    return () => loop.stop();
  }, [inT, sweep]);
  return (
    <Animated.View style={[styles.nextWrap, { opacity: inT, transform: [{ translateY: inT.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }, { scale: inT.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }]}>
      <Txt size={13.5} lh={1.45} color={colors.muted} center>{hint}</Txt>
      <Press onPress={onPress} to={0.95} buzz style={styles.next} onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityLabel={S.next}>
        <Grad radius={99} />
        <Shine radius={99} alpha={0.5} />
        <Animated.View pointerEvents="none" style={[styles.shimmer, { transform: [{ translateX: sweep.interpolate({ inputRange: [0, 1], outputRange: [-70, w + 20] }) }, { skewX: '-20deg' }] }]}>
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="sh" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#fff" stopOpacity="0" />
                <Stop offset="0.5" stopColor="#fff" stopOpacity="0.75" />
                <Stop offset="1" stopColor="#fff" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#sh)" />
          </Svg>
        </Animated.View>
        <Txt size={15} font="bold" color={colors.onAccent}>{S.next}</Txt>
        <ArrowRight size={18} color={colors.onAccent} strokeWidth={2.6} />
      </Press>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'center', gap: 24, paddingTop: 8 },
  head: { gap: 8, paddingHorizontal: 24, alignItems: 'center' },
  menu: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 14, backgroundColor: colors.surf, borderWidth: 1, borderColor: 'rgba(165,139,255,0.3)', borderTopColor: 'rgba(165,139,255,0.5)', boxShadow: '0px 12px 28px -14px rgba(106,76,240,0.9)' },
  row: { flexGrow: 0 },
  rowIn: { gap: 8, paddingHorizontal: 20 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 42, paddingLeft: 6, paddingRight: 15, borderRadius: 99, overflow: 'hidden', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  pillOn: { borderColor: 'transparent', boxShadow: '0px 10px 22px -10px rgba(106,76,240,0.95)' },
  dot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  nextWrap: { alignItems: 'center', gap: 12, paddingHorizontal: 32 },
  shimmer: { position: 'absolute', top: -6, bottom: -6, left: 0, width: 54 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 52, paddingHorizontal: 30, borderRadius: 99, overflow: 'hidden', boxShadow: '0px 14px 30px -12px rgba(106,76,240,0.95)' },
});
