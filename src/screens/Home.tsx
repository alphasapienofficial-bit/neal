// Home: a hero panel (Revybe and the date, a time-of-day greeting, and the apps as a sideways row of black chips),
// then this week's habit rings (tap a day to see it) and your own habits as slim cards with a checkbox.
// Tap a habit's name to edit it.
import { Dumbbell, Flame, Moon, Wind } from 'lucide-react-native';
import React, { useState } from 'react';
import { FlatList, ScrollView, StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { MenuButton } from '../components/Chrome';
import { GradText } from '../components/GradText';
import { Grad, Shine } from '../components/Grad';
import { HabitSheet } from '../components/HabitSheet';
import { Icon } from '../components/Icon';
import { MeditateIcon } from '../components/MeditateIcon';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { Txt } from '../components/Txt';
import { content } from '../constants/content';
import { colors, VIOLET } from '../constants/theme';
import { Habit, Tab } from '../constants/types';
import { TomatoIcon } from '../components/TomatoIcon';
import { greeting, nice, parse, today, WEEK, weekKeys } from '../helpers/dates';
import { countsFor, fin, isTask, repText, status, toggle } from '../helpers/habits';
import { useStore } from '../store';

const S = content.start;
const E = content.essentials;
const GREEN = '#22C55E';
const HEAD_GRAD = ['#D8B4FE', '#A855F7', '#7C3AED'];

// ---------- essential apps ----------
// The parts of Revybe you use every day, each a card that opens its screen with today's number on it.
type IconC = React.ComponentType<{ size?: number; color: string; strokeWidth?: number }>;
const APPS: { tab: Tab; name: string; Ic: IconC; tint: string }[] = [
  { tab: 'workout', name: E.apps.workout, Ic: Dumbbell, tint: '#FB923C' },
  { tab: 'meditate', name: E.apps.meditate, Ic: MeditateIcon, tint: '#A5B4FC' },
  { tab: 'breathe', name: E.apps.breathe, Ic: Wind, tint: '#60A5FA' },
  { tab: 'focus', name: E.apps.focus, Ic: TomatoIcon, tint: '#F87171' },
  { tab: 'food', name: E.apps.food, Ic: Flame, tint: '#FBBF24' },
  { tab: 'sleep', name: E.apps.sleep, Ic: Moon, tint: '#22D3EE' },
];

export function HomeScreen({ onOpen, onMenu, onAddHabit, top, bottom }: { onOpen: (t: Tab) => void; onMenu: () => void; onAddHabit: () => void; top: number; bottom: number }) {
  const { habits, setHabits, toast, celebrate, confirm } = useStore();
  const [editing, setEditing] = useState<Habit | null>(null);
  const [dayOpen, setDayOpen] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [heroH, setHeroH] = useState(0); // shows a remove button on each of your habits // the day shown in the week's day sheet
  const g = greeting();
  const greetWords = content.greet[g].split(' '); // "Good" plain, "morning" in the gradient
  const k = today();

  const mine = habits.habits.filter((h) => !isTask(h)).map((h) => status(habits, h));
  const removeHabit = (h: Habit) => confirm({
    title: E.removeTitle(h.name), text: E.removeText, ok: E.removeOk, danger: true,
    onOk: () => setHabits((d) => { d.habits = d.habits.filter((x) => x.id !== h.id); }),
  });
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
      <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        {/* the hero: greeting and essential apps on a deep panel whose bottom corners curve in */}
        <View style={[styles.hero, { paddingTop: top }]} onLayout={(e) => setHeroH(e.nativeEvent.layout.height)}>
          <Glow height={heroH || 600} />
          <View style={styles.head}>
            <View style={styles.heroTop}>
              <View style={styles.brand}>
                <View style={styles.brandDot} />
                <Txt size={14} font="semibold" spacing={0.04} color="rgba(245,245,247,0.8)">{S.eyebrow}</Txt>
              </View>
              <View style={styles.topRight}>
                <View style={styles.datePill}><Txt size={12} font="semibold" color="rgba(245,245,247,0.8)">{nice(k)}</Txt></View>
                <MenuButton onPress={onMenu} />
              </View>
            </View>
            <GradText size={32} font="head" lh={1.2} lead={greetWords[0] + ' '} stops={HEAD_GRAD}>{greetWords.slice(1).join(' ')}</GradText>
          </View>
          <View style={styles.section}>
            <Txt size={13} font="semibold" color="rgba(245,245,247,0.7)">{E.appsHead}</Txt>
            <FlatList
              horizontal
              data={APPS}
              keyExtractor={(x) => x.tab}
              showsHorizontalScrollIndicator={false}
              style={styles.appList}
              contentContainerStyle={styles.appRow}
              renderItem={({ item: x }) => (
                <Press onPress={() => onOpen(x.tab)} to={0.95} style={styles.chip} accessibilityLabel={x.name}>
                  <x.Ic size={17} color={x.tint} strokeWidth={2.2} />
                  <Txt size={14} font="semibold" numberOfLines={1}>{x.name}</Txt>
                </Press>
              )}
            />
          </View>
        </View>

        <View style={styles.section}>
          <GradText size={22} font="head" trail={E.weekRest} stops={HEAD_GRAD}>{E.weekGrad}</GradText>
          <View style={styles.week}>
            {weekKeys().map((day) => {
              const future = day > k;
              const c = future ? { d: 0, n: 0 } : countsFor(habits, day);
              return <Day key={day} day={day} isToday={day === k} future={future} d={c.d} n={c.n} onPress={() => setDayOpen(day)} />;
            })}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.headRow}>
            <GradText size={22} font="head" trail={E.yoursRest} stops={HEAD_GRAD} style={{ flex: 1 }}>{E.yoursGrad}</GradText>
            {mine.length ? (
              <>
                <Press onPress={() => setEditMode(!editMode)} to={0.9} style={styles.square} accessibilityLabel={editMode ? E.doneEditing : E.editHabits}>
                  <View pointerEvents="none" style={[styles.squareFill, { opacity: editMode ? 1 : 0 }]} />
                  <Icon name={editMode ? 'check' : 'edit'} size={18} color={editMode ? '#0A0A0A' : colors.fg} width={2.4} />
                </Press>
                <Press onPress={onAddHabit} buzz to={0.9} style={styles.square} accessibilityLabel={E.add}>
                  <Grad radius={14} stops={VIOLET} />
                  <Icon name="plus" size={20} color="#FFFFFF" width={2.8} />
                </Press>
              </>
            ) : null}
          </View>
          {mine.map((s) => {
            const off = !s.due && !s.done;
            return (
              <View key={s.h.id} style={[styles.card, s.done && styles.cardDone, off && !editMode && { opacity: 0.6 }]}>
                {editMode ? null : <Check done={s.done} disabled={off} label={s.h.name} onPress={() => tickHabit(s.h)} />}
                <Press onPress={() => setEditing(s.h)} to={0.99} style={{ flex: 1, gap: 1 }} accessibilityLabel={E.edit(s.h.name)}>
                  <Txt size={15} font="semibold" numberOfLines={1} color={s.done ? 'rgba(245,245,247,0.7)' : colors.fg}>{s.h.name}</Txt>
                  {!s.done ? <Txt size={12} color={colors.muted} numberOfLines={1}>{s.tag || s.when || repText(s.h.rep)}</Txt> : null}
                </Press>
                {editMode ? (
                  <Press onPress={() => removeHabit(s.h)} to={0.9} style={styles.remove} accessibilityLabel={E.remove(s.h.name)}>
                    <Icon name="trash" size={17} color="#F87171" />
                  </Press>
                ) : null}
              </View>
            );
          })}
          {!mine.length ? (
            <>
              <Txt size={13} color={colors.muted}>{E.none}</Txt>
              <Press onPress={onAddHabit} buzz to={0.97} style={styles.add} accessibilityLabel={E.add}>
                <Grad radius={99} stops={VIOLET} />
                <Shine radius={99} alpha={0.4} />
                <Icon name="plus" size={18} color="#FFFFFF" width={2.6} />
                <Txt size={15} font="semibold" color="#FFFFFF">{E.add}</Txt>
              </Press>
            </>
          ) : null}
        </View>
      </ScrollView>
      {dayOpen ? (
        <Sheet onClose={() => setDayOpen('')} title={dayOpen === k ? E.today : nice(dayOpen)}>
          <View style={{ gap: 8 }}>
            <Txt size={13} font="semibold" color={colors.muted}>{E.yours}</Txt>
            {habits.habits.filter((h) => !isTask(h)).length
              ? habits.habits.filter((h) => !isTask(h)).map((h) => <DayRow key={h.id} name={h.name} done={fin(h, dayOpen)} />)
              : <Txt size={13} color={colors.muted}>{E.none}</Txt>}
          </View>
        </Sheet>
      ) : null}
      {editing ? <HabitSheet key={editing.id} habit={editing} task={false} onClose={() => setEditing(null)} /> : null}
    </View>
  );
}

// One line in the day sheet: done or not.
function DayRow({ name, done }: { name: string; done: boolean }) {
  return (
    <View style={styles.dayRow}>
      <View style={[styles.dot, done && styles.checkOn]}>{done ? <Icon name="check" size={12} color="#FFFFFF" width={3.2} /> : null}</View>
      <Txt size={14} font="medium" color={done ? colors.fg : colors.muted} style={{ flex: 1 }} numberOfLines={1}>{name}</Txt>
      <Txt size={12} font="semibold" color={done ? GREEN : colors.faint}>{done ? E.doneWord : E.notDone}</Txt>
    </View>
  );
}

function Check({ done, disabled, label, onPress }: { done: boolean; disabled?: boolean; label: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} disabled={disabled} to={0.85} hitSlop={8} style={styles.check} accessibilityRole="checkbox" accessibilityState={{ checked: done, disabled: !!disabled }} accessibilityLabel={label}>
      {/* an empty ring, and a full green circle with a tick that fades in over it when done */}
      <View pointerEvents="none" style={styles.checkRing} />
      <View pointerEvents="none" style={[styles.checkFill, { opacity: done ? 1 : 0 }]}>
        <Icon name="check" size={15} color="#FFFFFF" width={3.2} />
      </View>
    </Press>
  );
}

// One day of the week: its name and date, and a ring that fills as that day's habits get done.
function Day({ day, isToday, future, d, n, onPress }: { day: string; isToday: boolean; future: boolean; d: number; n: number; onPress: () => void }) {
  const full = n > 0 && d >= n, pct = n ? Math.min(1, d / n) : 0;
  const date = parse(day);
  return (
    <Press onPress={onPress} disabled={future} to={0.94} style={[styles.day, isToday && styles.dayNow, future && { opacity: 0.45 }]} accessibilityLabel={E.dayLabel(nice(day), d, n)}>
      <Txt size={12} font="semibold" color={isToday ? colors.fg : colors.muted}>{WEEK[date.getDay()]}</Txt>
      <Txt size={14} font="semibold">{String(date.getDate())}</Txt>
      <Svg width={26} height={26} viewBox="0 0 36 36">
        <Circle cx={18} cy={18} r={15} stroke="rgba(255,255,255,0.1)" strokeWidth={4} fill={full ? GREEN : 'none'} />
        {pct > 0 && !full ? <Circle cx={18} cy={18} r={15} stroke={GREEN} strokeWidth={4} fill="none" strokeLinecap="round" strokeDasharray={`${pct * 94.2} 94.2`} transform="rotate(-90 18 18)" /> : null}
        {full ? <Path d="m11 18.5 4.5 4.5 9.5-9.5" stroke="#FFFFFF" strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
      </Svg>
    </Press>
  );
}

// The hero's light: a violet glow from the top right and a faint blue one from the left, on near-black.
function Glow({ height }: { height: number }) {
  const { width } = useWindowDimensions();
  return (
    <Svg pointerEvents="none" width={width} height={height} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="heroV" cx="88%" cy="6%" r="70%">
          <Stop offset="0" stopColor="#A855F7" stopOpacity="0.42" />
          <Stop offset="0.45" stopColor="#7C3AED" stopOpacity="0.12" />
          <Stop offset="1" stopColor="#7C3AED" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="heroB" cx="0%" cy="70%" r="60%">
          <Stop offset="0" stopColor="#3B82F6" stopOpacity="0.16" />
          <Stop offset="1" stopColor="#3B82F6" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="heroEdge" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
          <Stop offset="0.5" stopColor="#C4B5FD" stopOpacity="0.5" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="#050506" />
      <Rect width={width} height={height} fill="url(#heroV)" />
      <Rect width={width} height={height} fill="url(#heroB)" />
      <Rect x={width * 0.15} y={height - 1.5} width={width * 0.7} height={1.5} fill="url(#heroEdge)" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, gap: 26, paddingHorizontal: 20 },
  hero: { marginHorizontal: -20, paddingHorizontal: 20, paddingBottom: 26, gap: 26, overflow: 'hidden', borderBottomLeftRadius: 40, borderBottomRightRadius: 40, backgroundColor: '#050506' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#A855F7', boxShadow: '0px 0px 10px 2px rgba(168,85,247,0.7)' },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  datePill: { height: 28, paddingHorizontal: 12, borderRadius: 99, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 46, paddingHorizontal: 16, borderRadius: 99, backgroundColor: '#000000', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', boxShadow: '0px 8px 18px -10px rgba(0,0,0,0.9)' },
  head: { gap: 6 },
  section: { gap: 10 },
  week: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: 18, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  dayNow: { borderColor: 'rgba(255,255,255,0.5)' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  cardDone: { backgroundColor: 'rgba(34,197,94,0.08)', borderColor: 'rgba(34,197,94,0.3)' },
  check: { width: 28, height: 28 },
  checkRing: { ...StyleSheet.absoluteFillObject, borderRadius: 14, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  checkOn: { backgroundColor: GREEN, borderColor: GREEN },
  checkFill: { ...StyleSheet.absoluteFillObject, borderRadius: 14, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center' },
  appList: { marginHorizontal: -20, flexGrow: 0 },
  appRow: { gap: 10, paddingHorizontal: 20 },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)' },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  square: { width: 40, height: 40, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#141417', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  squareFill: { ...StyleSheet.absoluteFillObject, backgroundColor: '#F5F5F7' },
  remove: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(248,113,113,0.12)' },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: 99, marginTop: 4 },
});
