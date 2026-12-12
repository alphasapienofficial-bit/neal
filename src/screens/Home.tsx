// Home: a greeting over a small sky picture, then this week's habit rings, the three essential habits
// (workout, meditate, breathe) and your own habits as slim cards: a checkbox first, a link to the page last.
import { ArrowUpRight, Moon, Sun, Sunrise, Sunset } from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { GradText } from '../components/GradText';
import { Grad, Shine } from '../components/Grad';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Label, Txt } from '../components/Txt';
import { content } from '../constants/content';
import { colors, VIOLET } from '../constants/theme';
import { Habit, Tab } from '../constants/types';
import { calmToday } from '../helpers/calm';
import { greeting, today } from '../helpers/dates';
import { isTask, repText, status, toggle } from '../helpers/habits';
import { useStore } from '../store';
import { Week } from './Habits';

const S = content.start;
const E = content.essentials;
const GREEN = '#22C55E';
// The greeting's colours: golden by day, amber at sunset, silver at night.
const GREET: Record<Time, { ic: string; stops: string[] }> = {
  morning: { ic: '#F5C04A', stops: ['#FDE68A', '#F5C04A', '#C98A1E'] },
  afternoon: { ic: '#F5C04A', stops: ['#FDE68A', '#F5C04A', '#C98A1E'] },
  evening: { ic: '#F59E0B', stops: ['#FDE68A', '#F59E0B', '#E06A2C'] },
  night: { ic: '#C9CDD6', stops: ['#F1F2F5', '#A3A8B4', '#5B606B'] },
};
const ESSENTIALS: { id: 'workout' | 'meditate' | 'breathe'; tab: Tab }[] = [
  { id: 'workout', tab: 'workout' },
  { id: 'meditate', tab: 'meditate' },
  { id: 'breathe', tab: 'breathe' },
];

export function HomeScreen({ onOpen, onAddHabit, top, bottom }: { onOpen: (t: Tab) => void; onAddHabit: () => void; top: number; bottom: number }) {
  const { habits, setHabits, gym, calm, prefs, setPrefs, toast, celebrate } = useStore();
  const g = greeting();
  const k = today();

  // Essentials tick themselves from a session today; otherwise they can be ticked by hand.
  const c = calmToday(calm);
  const auto = { workout: gym.hist.some((h) => h.d === k), meditate: c.meditated > 0, breathe: c.breathed > 0 };
  const byHand = prefs.ess?.[k] || [];
  const tickEssential = (id: 'workout' | 'meditate' | 'breathe') => {
    if (auto[id]) { toast(E.auto); return; }
    Vibration.vibrate(20);
    setPrefs((p) => {
      const list = new Set(p.ess?.[k] || []);
      if (list.has(id)) list.delete(id); else list.add(id);
      p.ess = { [k]: [...list] }; // only today is kept
    });
  };

  const mine = habits.habits.filter((h) => !isTask(h)).map((h) => status(habits, h));
  const tickHabit = (h: Habit) => {
    Vibration.vibrate(20);
    const next = JSON.parse(JSON.stringify(habits));
    const x = next.habits.find((y: Habit) => y.id === h.id);
    if (!x) return;
    const res = toggle(next, x);
    setHabits(() => next);
    if (res.msg) toast(res.msg);
    if (res.party) celebrate();
  };

  return (
    <View style={{ flex: 1 }}>
      <Scene time={g} top={top} />
      <ScrollView contentContainerStyle={[styles.wrap, { paddingTop: top, paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <View style={styles.eyebrow}>
            {g === 'morning' ? <Sunrise size={22} color={GREET[g].ic} /> : g === 'afternoon' ? <Sun size={22} color={GREET[g].ic} /> : g === 'evening' ? <Sunset size={22} color={GREET[g].ic} /> : <Moon size={22} color={GREET[g].ic} fill={GREET[g].ic} />}
            <GradText size={13} font="semibold" spacing={0.26} stops={GREET[g].stops}>{content.greet[g].toUpperCase()}</GradText>
          </View>
          <GradText size={32} font="head" lh={1.2} lead={S.hey.split(' ')[0] + ' '} stops={['#D8B4FE', '#A855F7', '#7C3AED']}>{S.hey.split(' ').slice(1).join(' ')}</GradText>
        </View>

        <View style={styles.section}>
          <Label>{E.thisWeek}</Label>
          <Week />
        </View>

        <View style={styles.section}>
          <Txt size={22} font="head">{E.title}</Txt>
          {ESSENTIALS.map((e) => (
            <HabitCard key={e.id} name={E.items[e.id]} done={auto[e.id] || byHand.includes(e.id)} onTick={() => tickEssential(e.id)} onOpen={() => onOpen(e.tab)} />
          ))}
        </View>

        <View style={styles.section}>
          <Txt size={22} font="head">{E.yours}</Txt>
          {mine.length ? mine.map((s) => (
            <HabitCard key={s.h.id} name={s.h.name} sub={s.done ? undefined : s.tag || s.when || repText(s.h.rep)} done={s.done} disabled={!s.due && !s.done} onTick={() => tickHabit(s.h)} onOpen={() => onOpen('habits')} />
          )) : <Txt size={13} color={colors.muted}>{E.none}</Txt>}
          <Press onPress={onAddHabit} buzz to={0.97} style={styles.add} accessibilityLabel={E.add}>
            <Grad radius={99} stops={VIOLET} />
            <Shine radius={99} alpha={0.4} />
            <Icon name="plus" size={18} color="#FFFFFF" width={2.6} />
            <Txt size={15} font="semibold" color="#FFFFFF">{E.add}</Txt>
          </Press>
        </View>
      </ScrollView>
    </View>
  );
}

// A slim habit card: checkbox, name (and a quiet line), and a link to its page.
function HabitCard({ name, sub, done, disabled, onTick, onOpen }: { name: string; sub?: string; done: boolean; disabled?: boolean; onTick: () => void; onOpen: () => void }) {
  return (
    <View style={[styles.card, done && styles.cardDone, disabled && { opacity: 0.6 }]}>
      <Press onPress={onTick} disabled={disabled} to={0.85} hitSlop={8} style={[styles.check, done && styles.checkOn]} accessibilityRole="checkbox" accessibilityState={{ checked: done, disabled: !!disabled }} accessibilityLabel={name}>
        {done ? <Icon name="check" size={15} color="#FFFFFF" width={3.2} /> : null}
      </Press>
      <View style={{ flex: 1, gap: 1 }}>
        <Txt size={15} font="semibold" numberOfLines={1} color={done ? 'rgba(245,245,247,0.7)' : colors.fg}>{name}</Txt>
        {sub ? <Txt size={12} color={colors.muted} numberOfLines={1}>{sub}</Txt> : null}
      </View>
      <Press onPress={onOpen} to={0.9} hitSlop={8} style={styles.link} accessibilityLabel={E.open(name)}>
        <ArrowUpRight size={18} color={colors.fg} strokeWidth={2.2} />
      </Press>
    </View>
  );
}

// The picture behind the greeting, by time of day: a rising sun in the morning, a high sun with clouds in
// the afternoon, a low moon in a dusky sky in the evening, and a moon with stars at night, over hills.
type Time = 'morning' | 'afternoon' | 'evening' | 'night';
const SKY: Record<Time, { sky: string; orbA: string; orbB: string; halo: string; hill: string; front: string; cy: number }> = {
  morning: { sky: '#8A8A8A', orbA: '#FFFFFF', orbB: '#CFCFCF', halo: '#E5E5E5', hill: '#2E2E2E', front: '#0A0A0A', cy: 92 },
  afternoon: { sky: '#8A8A8A', orbA: '#FFFFFF', orbB: '#D6D6D6', halo: '#EDEDED', hill: '#2A2A2A', front: '#0A0A0A', cy: 48 },
  evening: { sky: '#6E6E6E', orbA: '#F5F5F5', orbB: '#BDBDBD', halo: '#DADADA', hill: '#262626', front: '#080808', cy: 80 },
  night: { sky: '#5A5A5A', orbA: '#FFFFFF', orbB: '#BFBFBF', halo: '#E8E8E8', hill: '#232323', front: '#060606', cy: 58 },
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
          <Stop offset="0" stopColor={c.sky} stopOpacity={0.22} />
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
      {time === 'afternoon' ? <Path d={`M ${w * 0.6} ${top + 96} q 10 -18 28 -10 q 10 -16 28 -4 q 18 -2 18 14 z`} fill="#E5E5E5" opacity={0.55} /> : null}
      {time === 'morning' ? <Path d={`M ${w * 0.56} ${top + 60} q 8 -14 22 -8 q 8 -12 22 -3 q 14 -1 14 11 z`} fill="#E5E5E5" opacity={0.5} /> : null}
      <Path d={`M ${w * 0.45} ${top + 190} L ${w * 0.66} ${top + 122} L ${w * 0.78} ${top + 150} L ${w * 0.92} ${top + 104} L ${w} ${top + 130} L ${w} ${h} L ${w * 0.45} ${h} Z`} fill="url(#hill)" />
      {[0.86, 0.9, 0.95, 0.99].map((x, i) => {
        const bx = w * x, by = top + 152 + i * 6, hh = 46 + (i % 2) * 18;
        return <Path key={x} d={`M ${bx} ${by - hh} L ${bx - 9} ${by} L ${bx + 9} ${by} Z`} fill={c.front} opacity={0.9} />;
      })}
    </Svg>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, gap: 26, paddingHorizontal: 20 },
  head: { gap: 6 },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  section: { gap: 10 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  cardDone: { backgroundColor: 'rgba(34,197,94,0.08)', borderColor: 'rgba(34,197,94,0.3)' },
  check: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.28)' },
  checkOn: { backgroundColor: GREEN, borderColor: GREEN },
  link: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)' },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: 99, marginTop: 4 },
});
