// Home: a calm start screen, centred. A greeting, one question, and wrapped pills of choices for today.
// Picking a pill brings in a short hint and a shimmering Next button that takes you to the right screen.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { ArrowRight, BookOpen, Briefcase, ChefHat, Dumbbell, Flame, ListTodo, Sprout } from 'lucide-react-native';
import { Grad, Shine } from '../components/Grad';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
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

export function HomeScreen({ onGo, bottom }: { onGo: (a: StartAction) => void; bottom: number }) {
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
    <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
      <Animated.View style={[styles.head, rise(14)]}>
        <Txt size={11.5} font="bold" spacing={0.28} color={colors.accentSoft} center>{S.eyebrow}</Txt>
        <Txt size={34} lh={1.1} font="display" spacing={-0.035} center>{content.greet[greeting()]}</Txt>
        <Txt size={16} lh={1.4} color={colors.muted} center>{S.ask}</Txt>
      </Animated.View>

      <Animated.View style={[styles.pills, rise(22)]}>
        {OPTIONS.map(({ id: o, Ic, tint }) => {
          const id = idOf(o), on = pick === id;
          return (
            <Press key={o} onPress={() => setPick(on ? null : id)} to={0.95} style={[styles.pill, on && styles.pillOn]} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={S.options[id]}>
              {on ? <><Grad radius={99} /><Shine radius={99} alpha={0.45} /></> : null}
              <View style={[styles.dot, { backgroundColor: on ? 'rgba(11,8,22,0.9)' : `${tint}1F` }]}>
                <Ic size={14} color={tint} strokeWidth={2.4} />
              </View>
              <Txt size={13.5} font="semibold" color={on ? colors.onAccent : colors.fg} numberOfLines={1}>{S.options[id]}</Txt>
            </Press>
          );
        })}
      </Animated.View>

      {pick ? <Next key={pick} hint={S.hint[pick]} onPress={go} /> : null}
    </ScrollView>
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
  pills: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, paddingHorizontal: 18 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 42, paddingLeft: 6, paddingRight: 15, borderRadius: 99, overflow: 'hidden', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  pillOn: { borderColor: 'transparent', boxShadow: '0px 10px 22px -10px rgba(106,76,240,0.95)' },
  dot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  nextWrap: { alignItems: 'center', gap: 12, paddingHorizontal: 32 },
  shimmer: { position: 'absolute', top: -6, bottom: -6, left: 0, width: 54 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 52, paddingHorizontal: 30, borderRadius: 99, overflow: 'hidden', boxShadow: '0px 14px 30px -12px rgba(106,76,240,0.95)' },
});
