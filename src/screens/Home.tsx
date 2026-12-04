// Home: a calm start screen, centred. A shimmering greeting, one question, and a dropdown of choices.
// Picking one brings in a short hint and a shimmering Next button that takes you to the right screen.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { ArrowRight, BookOpen, Briefcase, Check, ChefHat, ChevronDown, Dumbbell, Flame, ListTodo, Sprout } from 'lucide-react-native';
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

      <Animated.View style={[styles.ddWrap, rise(22)]}>
        <Dropdown options={OPTIONS.map((o) => ({ ...o, id: idOf(o.id) }))} pick={pick} onPick={setPick} />
      </Animated.View>

      {pick ? <Next key={pick} hint={S.hint[pick]} onPress={go} /> : null}
    </ScrollView>
  );
}

// A dropdown whose closed field slowly cycles through the choices (fade in, hold a second, fade out),
// so you see what's possible. Tapping opens the full list; picking one fills the field.
type Opt = { id: StartAction; Ic: typeof Sprout; tint: string };
function Dropdown({ options, pick, onPick }: { options: Opt[]; pick: StartAction | null; onPick: (a: StartAction | null) => void }) {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const fade = useRef(new Animated.Value(0)).current;
  const menu = useRef(new Animated.Value(0)).current;
  const cycling = !pick && !open;

  useEffect(() => {
    if (!cycling) { fade.stopAnimation(); fade.setValue(1); return; }
    let alive = true;
    const step = () => {
      fade.setValue(0);
      Animated.sequence([
        Animated.timing(fade, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.delay(1000),
        Animated.timing(fade, { toValue: 0, duration: 420, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
      ]).start(({ finished }) => {
        if (!alive || !finished) return;
        setI((n) => (n + 1) % options.length);
        step();
      });
    };
    step();
    return () => { alive = false; fade.stopAnimation(); };
  }, [cycling, fade, options.length]);

  useEffect(() => {
    Animated.spring(menu, { toValue: open ? 1 : 0, useNativeDriver: true, speed: 18, bounciness: open ? 5 : 0 }).start();
  }, [open, menu]);

  const shown = (pick && options.find((o) => o.id === pick)) || options[i % options.length];
  const S2 = content.start;
  return (
    <View style={{ gap: 8 }}>
      <Press onPress={() => setOpen((o) => !o)} to={0.97} style={[styles.dd, (open || pick) && styles.ddOn]} accessibilityRole="combobox" accessibilityState={{ expanded: open }} accessibilityLabel={pick ? S2.options[pick] : S2.choose}>
        <Animated.View style={[styles.ddVal, { opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [cycling ? 8 : 0, 0] }) }] }]}>
          <View style={[styles.dot, { backgroundColor: `${shown.tint}1F` }]}><shown.Ic size={15} color={shown.tint} strokeWidth={2.4} /></View>
          <Txt size={15} font="semibold" numberOfLines={1} color={pick ? colors.fg : colors.muted} style={{ flexShrink: 1 }}>{S2.options[shown.id]}</Txt>
        </Animated.View>
        <Animated.View style={{ transform: [{ rotate: menu.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>
          <ChevronDown size={18} color={colors.accentSoft} strokeWidth={2.4} />
        </Animated.View>
      </Press>
      {open ? (
        <Animated.View style={[styles.menuBox, { opacity: menu, transform: [{ translateY: menu.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }, { scale: menu.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) }] }]}>
          {options.map((o) => {
            const on = pick === o.id;
            return (
              <Press key={o.id} onPress={() => { onPick(o.id); setOpen(false); }} to={0.98} style={[styles.opt, on && styles.optOn]} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={S2.options[o.id]}>
                <View style={[styles.dot, { backgroundColor: `${o.tint}1F` }]}><o.Ic size={15} color={o.tint} strokeWidth={2.4} /></View>
                <Txt size={14.5} font="semibold" style={{ flex: 1 }}>{S2.options[o.id]}</Txt>
                {on ? <Check size={16} color={colors.accentSoft} strokeWidth={2.8} /> : null}
              </Press>
            );
          })}
        </Animated.View>
      ) : null}
    </View>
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
  ddWrap: { alignSelf: 'center', width: '100%', maxWidth: 380, paddingHorizontal: 24 },
  dd: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 58, paddingLeft: 10, paddingRight: 16, borderRadius: 99, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi, boxShadow: '0px 14px 30px -18px rgba(0,0,0,0.9)' },
  ddOn: { borderColor: 'rgba(165,139,255,0.55)', borderTopColor: 'rgba(165,139,255,0.7)' },
  ddVal: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  menuBox: { padding: 6, gap: 2, borderRadius: 24, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.lineHi, boxShadow: '0px 24px 50px -20px rgba(0,0,0,0.95)' },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 11, height: 50, paddingHorizontal: 8, borderRadius: 18 },
  optOn: { backgroundColor: 'rgba(165,139,255,0.12)' },
  dot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  nextWrap: { alignItems: 'center', gap: 12, paddingHorizontal: 32 },
  shimmer: { position: 'absolute', top: -6, bottom: -6, left: 0, width: 54 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 52, paddingHorizontal: 30, borderRadius: 99, overflow: 'hidden', boxShadow: '0px 14px 30px -12px rgba(106,76,240,0.95)' },
});
