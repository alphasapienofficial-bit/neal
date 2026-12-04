// Home: a calm start screen. A greeting, one question, and a 3-3-1 grid of choices for today.
// Picking a tile shows a short hint and a Next button that takes you to the right screen.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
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
  const { width } = useWindowDimensions();
  const tileW = Math.floor((Math.min(width, 480) - 40 - 20) / 3);
  // Once there are habits, the first choice becomes "Track habits".
  const hasHabits = habits.habits.some((h) => !isTask(h));
  const idOf = (o: Option): StartAction => (o === 'habit' && hasHabits ? 'track' : o);
  const [pick, setPick] = useState<StartAction | null>(null);
  const intro = useRef(new Animated.Value(0)).current;
  const next = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(intro, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [intro]);
  useEffect(() => {
    next.setValue(0);
    if (pick) Animated.spring(next, { toValue: 1, useNativeDriver: true, speed: 16, bounciness: 6 }).start();
  }, [pick, next]);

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

      <Animated.View style={[styles.grid, rise(22)]}>
        {OPTIONS.map(({ id: o, Ic, tint }) => {
          const id = idOf(o), on = pick === id;
          return (
            <Press key={o} onPress={() => setPick(on ? null : id)} to={0.95} style={[styles.tile, { width: tileW }, on && styles.tileOn]} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={S.options[id]}>
              {on ? <><Grad radius={22} /><Shine radius={22} alpha={0.45} /></> : null}
              <View style={[styles.dot, { backgroundColor: on ? 'rgba(11,8,22,0.9)' : `${tint}1F` }]}>
                <Ic size={19} color={tint} strokeWidth={2.3} />
              </View>
              <Txt size={13} lh={1.25} font="semibold" center color={on ? colors.onAccent : colors.fg} numberOfLines={2}>{S.options[id]}</Txt>
            </Press>
          );
        })}
      </Animated.View>

      <Animated.View pointerEvents={pick ? 'auto' : 'none'} style={[styles.nextWrap, { opacity: next, transform: [{ translateY: next.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }, { scale: next.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] }]}>
        <Txt size={13.5} lh={1.45} color={colors.muted} center>{pick ? S.hint[pick] : ' '}</Txt>
        <Press onPress={go} to={0.95} buzz style={styles.next} accessibilityLabel={S.next}>
          <Grad radius={99} />
          <Shine radius={99} alpha={0.5} />
          <Txt size={15} font="bold" color={colors.onAccent}>{S.next}</Txt>
          <ArrowRight size={18} color={colors.onAccent} strokeWidth={2.6} />
        </Press>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'center', gap: 24, paddingTop: 8 },
  head: { gap: 8, paddingHorizontal: 24, alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, paddingHorizontal: 20 },
  tile: { height: 108, alignItems: 'center', justifyContent: 'center', gap: 9, paddingHorizontal: 8, borderRadius: 22, overflow: 'hidden', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  tileOn: { borderColor: 'transparent', boxShadow: '0px 12px 26px -10px rgba(106,76,240,0.95)' },
  dot: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  nextWrap: { alignItems: 'center', gap: 12, paddingHorizontal: 32, minHeight: 100 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 52, paddingHorizontal: 30, borderRadius: 99, overflow: 'hidden', boxShadow: '0px 14px 30px -12px rgba(106,76,240,0.95)' },
});
