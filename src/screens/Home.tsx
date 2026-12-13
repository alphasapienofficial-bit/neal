// Home: a hero panel (Revybe and the date, a time-of-day greeting, and the apps as a sideways row of black chips),
// then this week's habit rings (tap a day to see it) and your own habits as slim cards with a checkbox.
// Tap a habit's name to edit it.
import { Dumbbell, Flame, Moon, Wind } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, FlatList, LayoutAnimation, ScrollView, StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { MenuButton } from '../components/Chrome';
import { GradText } from '../components/GradText';
import { Grad, Shine } from '../components/Grad';
import { HabitSheet } from '../components/HabitSheet';
import { Icon } from '../components/Icon';
import { MeditateIcon } from '../components/MeditateIcon';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { Label, Txt } from '../components/Txt';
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
  const todayC = countsFor(habits, k);
  // The layout follows the habit count one step behind, so the switch between the centred card and the
  // top hero can be animated: the next layout change glides instead of jumping.
  const [empty, setEmpty] = useState(mine.length === 0);
  useEffect(() => {
    if ((mine.length === 0) === empty) return;
    LayoutAnimation.configureNext(LayoutAnimation.create(450, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity));
    setEmpty(mine.length === 0);
  }, [mine.length, empty]);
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
      <ScrollView contentContainerStyle={[styles.wrap, empty ? styles.wrapEmpty : null, { paddingBottom: bottom }, empty ? { paddingTop: top } : null]} showsVerticalScrollIndicator={false}>
        {/* the hero: brand, greeting and the apps. With no habits yet it is a card in the middle of the screen
            with an add button; once there is one it slides up and sits at the top with curved bottom corners. */}
        <View style={[styles.hero, empty ? styles.heroCard : { paddingTop: top }]} onLayout={(e) => setHeroH(e.nativeEvent.layout.height)}>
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
              style={empty ? styles.appListCard : styles.appList}
              contentContainerStyle={empty ? styles.appRowCard : styles.appRow}
              renderItem={({ item: x }) => (
                <Press onPress={() => onOpen(x.tab)} to={0.95} style={styles.chip} accessibilityLabel={x.name}>
                  <x.Ic size={17} color={x.tint} strokeWidth={2.2} />
                  <Txt size={14} font="semibold" numberOfLines={1}>{x.name}</Txt>
                </Press>
              )}
            />
          </View>
          {empty ? (
            <Press onPress={onAddHabit} buzz to={0.96} style={styles.addSmall} accessibilityLabel={E.add}>
              <Grad radius={99} stops={['#6D28D9', '#4C1D95', '#2E1065']} x1={0} y1={0} x2={1} y2={1} />
              <Shimmer />
              <Icon name="plus" size={16} color="#FFFFFF" width={2.6} />
              <Txt size={14} font="semibold" color="#FFFFFF">{E.add}</Txt>
            </Press>
          ) : null}
        </View>

        {!empty ? (
          <View style={styles.section}>
            <View style={styles.headRow}>
              <GradText size={22} font="head" trail={E.yoursRest} stops={HEAD_GRAD} style={{ flex: 1 }}>{E.yoursGrad}</GradText>
              <Press onPress={() => setEditMode(!editMode)} to={0.9} style={styles.square} accessibilityLabel={editMode ? E.doneEditing : E.editHabits}>
                <View pointerEvents="none" style={[styles.squareFill, { opacity: editMode ? 1 : 0 }]} />
                <Icon name={editMode ? 'check' : 'edit'} size={18} color={editMode ? '#0A0A0A' : colors.fg} width={2.4} />
              </Press>
              <Press onPress={onAddHabit} buzz to={0.9} style={styles.square} accessibilityLabel={E.add}>
                <Grad radius={14} stops={VIOLET} />
                <Icon name="plus" size={20} color="#FFFFFF" width={2.8} />
              </Press>
            </View>

            {/* this week: a ring per day that fills as that day's habits get done; tap a day to see it */}
            <View style={styles.weekCard}>
              <View style={styles.weekHead}>
                <Label>{E.thisWeek}</Label>
                <Txt size={12} font="semibold" color={colors.muted}>{E.todayCount(todayC.d, todayC.n)}</Txt>
              </View>
              <View style={styles.week}>
                {weekKeys().map((day) => {
                  const future = day > k;
                  const c = future ? { d: 0, n: 0 } : countsFor(habits, day);
                  return <Day key={day} day={day} isToday={day === k} future={future} d={c.d} n={c.n} onPress={() => setDayOpen(day)} />;
                })}
              </View>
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
          </View>
        ) : null}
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

// A soft band of light that sweeps across a button now and then.
function Shimmer() {
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const l = Animated.loop(Animated.sequence([
      Animated.timing(x, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.delay(1200),
      Animated.timing(x, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]));
    l.start();
    return () => l.stop();
  }, [x]);
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-160, 260] }) }] }]}>
      <Svg width={90} height="100%">
        <Defs>
          <LinearGradient id="shim" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
            <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.28} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width={90} height="100%" fill="url(#shim)" />
      </Svg>
    </Animated.View>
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

// One day of the week: its letter, and its date inside a ring that fills as the day's habits get done
// (full and green with a tick when all are done). Today is lit.
function Day({ day, isToday, future, d, n, onPress }: { day: string; isToday: boolean; future: boolean; d: number; n: number; onPress: () => void }) {
  const full = n > 0 && d >= n, pct = n ? Math.min(1, d / n) : 0;
  const date = parse(day);
  return (
    <Press onPress={onPress} disabled={future} to={0.92} style={[styles.day, future && { opacity: 0.4 }]} accessibilityLabel={E.dayLabel(nice(day), d, n)}>
      <Txt size={12} font="semibold" color={isToday ? colors.fg : colors.muted}>{WEEK[date.getDay()].slice(0, 1)}</Txt>
      <View style={styles.dayRing}>
        <Svg width={36} height={36} viewBox="0 0 36 36" style={StyleSheet.absoluteFill}>
          <Circle cx={18} cy={18} r={16} stroke={isToday ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.1)'} strokeWidth={2.5} fill={full ? GREEN : isToday ? '#1A1A1F' : 'none'} />
          {pct > 0 && !full ? <Circle cx={18} cy={18} r={16} stroke={GREEN} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeDasharray={`${pct * 100.5} 100.5`} transform="rotate(-90 18 18)" /> : null}
        </Svg>
        {full ? <Icon name="check" size={14} color="#FFFFFF" width={3.2} /> : <Txt size={13} font="semibold" color={isToday ? colors.fg : 'rgba(245,245,247,0.75)'}>{String(date.getDate())}</Txt>}
      </View>
    </Press>
  );
}

// The hero's light: a soft white glow from the top right on black, and a thin lit edge along the bottom.
function Glow({ height }: { height: number }) {
  const { width } = useWindowDimensions();
  return (
    <Svg pointerEvents="none" width={width} height={height} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="heroV" cx="88%" cy="4%" r="70%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.16" />
          <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.04" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="heroEdge" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
          <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.35" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="#000000" />
      <Rect width={width} height={height} fill="url(#heroV)" />
      <Rect x={width * 0.15} y={height - 1.5} width={width * 0.7} height={1.5} fill="url(#heroEdge)" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, gap: 26, paddingHorizontal: 20 },
  hero: { marginHorizontal: -20, paddingHorizontal: 20, paddingBottom: 26, gap: 26, overflow: 'hidden', borderBottomLeftRadius: 40, borderBottomRightRadius: 40, backgroundColor: '#000000', borderWidth: 1, borderTopWidth: 0, borderColor: 'rgba(255,255,255,0.08)' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF', boxShadow: '0px 0px 10px 2px rgba(255,255,255,0.5)' },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  datePill: { height: 28, paddingHorizontal: 12, borderRadius: 99, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 46, paddingHorizontal: 16, borderRadius: 99, backgroundColor: '#000000', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', boxShadow: '0px 8px 18px -10px rgba(0,0,0,0.9)' },
  head: { gap: 6 },
  section: { gap: 10 },
  week: { flexDirection: 'row' },
  day: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 4 },
  dayRing: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  weekCard: { gap: 10, paddingVertical: 14, paddingHorizontal: 10, borderRadius: 24, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  weekHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  cardDone: { backgroundColor: 'rgba(34,197,94,0.08)', borderColor: 'rgba(34,197,94,0.3)' },
  check: { width: 28, height: 28 },
  checkRing: { ...StyleSheet.absoluteFillObject, borderRadius: 14, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  checkOn: { backgroundColor: GREEN, borderColor: GREEN },
  checkFill: { ...StyleSheet.absoluteFillObject, borderRadius: 14, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center' },
  appList: { marginHorizontal: -20, flexGrow: 0 },
  appRow: { gap: 10, paddingHorizontal: 20 },
  appListCard: { marginHorizontal: -18, flexGrow: 0 },
  appRowCard: { gap: 10, paddingHorizontal: 18 },
  wrapEmpty: { justifyContent: 'center' },
  heroCard: { marginHorizontal: 0, paddingTop: 18, paddingHorizontal: 18, borderTopLeftRadius: 32, borderTopRightRadius: 32, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, borderTopWidth: 1 },
  addSmall: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 18, borderRadius: 99, overflow: 'hidden', marginTop: -8 },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)' },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  square: { width: 40, height: 40, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#141417', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  squareFill: { ...StyleSheet.absoluteFillObject, backgroundColor: '#F5F5F7' },
  remove: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(248,113,113,0.12)' },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: 99, marginTop: 4 },
});
