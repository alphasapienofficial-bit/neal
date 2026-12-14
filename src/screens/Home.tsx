// Home: a hero (Revybe, the greeting and the apps as chips with their streaks), then Habits: this week's day
// pills, the essential habits (workout, meditate, breath work, focus) and your own habits.
import { Dumbbell, Flame, Moon, Sparkles, TrendingUp, Wind } from 'lucide-react-native';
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
import { DragList } from '../components/DragList';
import { MaintSheet, MaintWizard } from '../components/food/CalorieSheets';
import { Slider } from '../components/Slider';
import { Sheet } from '../components/Sheet';
import { Btn } from '../components/ui';
import { Label, Txt } from '../components/Txt';
import { content } from '../constants/content';
import { colors, VIOLET } from '../constants/theme';
import { CalmLog, FocusData, GymData, Habit, Prefs, Tab } from '../constants/types';
import { TomatoIcon } from '../components/TomatoIcon';
import { addDays, clock, fmtK, greeting, nice, parse, today, WEEK, weekKeys } from '../helpers/dates';
import { countsFor, fin, isTask, repText, status, streak, toggle } from '../helpers/habits';
import { bodyBurn, eatenOn } from '../helpers/food';
import { useStore } from '../store';

const S = content.start;
const E = content.essentials;
const GREEN = '#22C55E';
const HEAD_GRAD = ['#D8B4FE', '#A855F7', '#7C3AED'];
const GOLD = ['#FDE68A', '#F5C04A', '#C98A1E'];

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

// ---------- essential habits ----------
type EssId = 'workout' | 'meditate' | 'breathe' | 'focus';
const ESSENTIALS: { id: EssId; tab: Tab; tint: string; Ic: IconC }[] = [
  { id: 'workout', tab: 'workout', Ic: Dumbbell, tint: '#FB923C' },
  { id: 'meditate', tab: 'meditate', Ic: MeditateIcon, tint: '#A5B4FC' },
  { id: 'breathe', tab: 'breathe', Ic: Wind, tint: '#60A5FA' },
  { id: 'focus', tab: 'focus', Ic: TomatoIcon, tint: '#F87171' },
];
const focusOn = (focus: FocusData, day: string) => (focus.hist?.[day]?.n || 0) > 0 || (focus.day?.d === day && focus.day.n > 0);
// Done by a session that day: a workout logged, minutes meditated or breathed, a focus round finished.
const fromSession = (id: EssId, day: string, gym: GymData, calm: CalmLog, focus: FocusData) => {
  const c = calm[day];
  if (id === 'workout') return gym.hist.some((h) => h.d === day);
  if (id === 'breathe') return (c?.b || 0) > 0;
  if (id === 'focus') return focusOn(focus, day);
  return (c?.min || 0) - (c?.b || 0) > 0;
};
// A tick or untick by hand wins over the session; otherwise the session decides.
const handOf = (prefs: Prefs, day: string): Partial<Record<EssId, boolean>> => {
  const v = prefs.ess?.[day] as unknown;
  if (Array.isArray(v)) return Object.fromEntries(v.map((id) => [id, true])); // older saves kept a list
  return (v as Partial<Record<EssId, boolean>>) || {};
};
// days in a row something happened, up to today (today counts once it has happened)
const runOf = (has: (day: string) => boolean) => {
  let day = today(), n = 0;
  if (!has(day)) day = addDays(day, -1);
  while (n < 366 && has(day)) { n++; day = addDays(day, -1); }
  return n;
};

export function HomeScreen({ onOpen, onMenu, onAddHabit, top, bottom }: { onOpen: (t: Tab) => void; onMenu: () => void; onAddHabit: () => void; top: number; bottom: number }) {
  const { habits, setHabits, toast, celebrate, confirm, gym, calm, focus, prefs, setPrefs } = useStore();
  const essDone = (id: EssId, day: string) => handOf(prefs, day)[id] ?? fromSession(id, day, gym, calm, focus);
  const setEss = (id: EssId, done: boolean) => {
    Vibration.vibrate(20);
    setPrefs((p) => {
      const ess = (p.ess || {}) as Record<string, unknown>;
      const day = { ...handOf(p, k), [id]: done };
      const keep = Object.keys(ess).sort().slice(-60).filter((d) => d !== k); // about two months of hand ticks
      p.ess = Object.fromEntries([...keep.map((d) => [d, ess[d]]), [k, day]]) as Prefs['ess'];
    });
  };
  // unticking something a session logged asks first; the session itself stays in its log
  const tickEssential = (id: EssId) => {
    const done = essDone(id, k);
    if (done && fromSession(id, k, gym, calm, focus)) confirm({ title: E.untickTitle, text: E.untickText, ok: E.untickOk, onOk: () => setEss(id, false) });
    else setEss(id, !done);
  };
  const [editing, setEditing] = useState<Habit | null>(null);
  const [dayOpen, setDayOpen] = useState('');
  const [editMode, setEditMode] = useState(false); // the Edit habits sheet
  const [dragging, setDragging] = useState(false); // a habit is held in that sheet
  const [heroH, setHeroH] = useState(0);
  const [explore, setExplore] = useState(false); // shows a remove button on each of your habits // the day shown in the week's day sheet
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
  // moves one of your habits from one place in the list to another (to-dos keep their own order after them)
  const moveHabit = (from: number, to: number) => setHabits((d) => {
    const mineList = d.habits.filter((h) => !isTask(h)), rest = d.habits.filter((h) => isTask(h));
    const [x] = mineList.splice(from, 1);
    mineList.splice(to, 0, x);
    d.habits = [...mineList, ...rest];
  });
  const removeAll = () => confirm({
    title: E.removeAllTitle, text: E.removeAllText, ok: E.removeAll, danger: true,
    onOk: () => { setHabits((d) => { d.habits = d.habits.filter((x) => isTask(x)); }); setEditMode(false); },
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

  // Explore apps: a chip just above the nav that opens a sheet of the apps (on Home with or without habits)
  const exploreChip = (
    <>
      <Press onPress={() => setExplore(true)} to={0.95} style={[styles.explore, { bottom: bottom - 34 }]} accessibilityLabel={E.explore}>
        <Grad radius={99} stops={['#1E1E24', '#111115', '#0A0A0C']} x1={0} y1={0} x2={1} y2={1} />
        <View style={styles.exploreIcons}>
          {APPS.slice(0, 3).map((x) => <View key={x.tab} style={[styles.exploreDot, { backgroundColor: `${x.tint}33` }]}><x.Ic size={12} color={x.tint} strokeWidth={2.4} /></View>)}
        </View>
        <ExploreLabel />
      </Press>
      {explore ? <ExploreSheet onClose={() => setExplore(false)} onOpen={onOpen} /> : null}
    </>
  );

  if (empty) {
    // No habits yet: Revybe in gold, the greeting and an add button in the middle of the screen,
    // the settings button at the top right and an Explore apps chip just above the nav.
    return (
      <View style={{ flex: 1 }}>
        <View style={[styles.emptyTop, { top: top - 34 }]}><MenuButton onPress={onMenu} /></View>
        <View style={[styles.emptyWrap, { paddingTop: top, paddingBottom: bottom + 56 }]}>
          <GradText size={14} font="semibold" spacing={0.3} stops={GOLD}>{S.eyebrow.toUpperCase()}</GradText>
          <GradText size={32} font="head" lh={1.2} lead={greetWords[0] + ' '} stops={HEAD_GRAD}>{greetWords.slice(1).join(' ')}</GradText>
          <Txt size={14} color={colors.muted} center>{E.emptyLine}</Txt>
          <Press onPress={onAddHabit} buzz to={0.96} style={styles.addSmall} accessibilityLabel={E.add}>
            <Grad radius={99} stops={['#6D28D9', '#4C1D95', '#2E1065']} x1={0} y1={0} x2={1} y2={1} />
            <Shimmer />
            <Icon name="plus" size={16} color="#FFFFFF" width={2.6} />
            <Txt size={14} font="semibold" color="#FFFFFF">{E.add}</Txt>
          </Press>
        </View>
        {exploreChip}
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom + 60 }]} showsVerticalScrollIndicator={false}>
        {/* the hero: brand, greeting and the apps. With no habits yet it is a card in the middle of the screen
            with an add button; once there is one it slides up and sits at the top with curved bottom corners. */}
        <View style={[styles.hero, { paddingTop: top }]} onLayout={(e) => setHeroH(e.nativeEvent.layout.height)}>
          <Glow height={heroH || 600} />
          <View style={styles.head}>
            <View style={styles.heroTop}>
              <GradText size={14} font="semibold" spacing={0.3} stops={GOLD}>{S.eyebrow.toUpperCase()}</GradText>
              <MenuButton onPress={onMenu} />
            </View>
            <GradText size={32} font="head" lh={1.2} lead={greetWords[0] + ' '} stops={HEAD_GRAD}>{greetWords.slice(1).join(' ')}</GradText>
          </View>
          <AppChips onOpen={onOpen} />
        </View>

        <View style={[styles.section, { gap: 14 }]}>
        <GradText size={22} font="head" stops={HEAD_GRAD}>{E.habitsHead}</GradText>

        {/* this week: one pill per day, counting the essential habits and yours */}
        <View style={styles.weekCard}>
          <View style={styles.weekHead}>
            <Label>{E.thisWeek}</Label>
            <Txt size={12} font="semibold" color={colors.muted}>{E.weekDone(todayC.d + ESSENTIALS.filter((e) => essDone(e.id, k)).length, todayC.n + ESSENTIALS.length)}</Txt>
          </View>
          <View style={styles.week}>
            {weekKeys().map((day) => {
              const future = day > k;
              const c = future ? { d: 0, n: 0 } : countsFor(habits, day);
              const ed = future ? 0 : ESSENTIALS.filter((e) => essDone(e.id, day)).length;
              return <Day key={day} day={day} isToday={day === k} future={future} d={c.d + ed} n={c.n + ESSENTIALS.length} onPress={() => setDayOpen(day)} />;
            })}
          </View>
        </View>
        </View>

        <View style={styles.section}>
          <GradText size={17} font="semibold" trail={E.titleRest} stops={HEAD_GRAD}>{E.titleGrad}</GradText>
          {ESSENTIALS.map((e) => {
            const done = essDone(e.id, k);
            return (
              <View key={e.id} style={[styles.card, styles.essCard, done && styles.cardDone]}>
                <Check done={done} label={E.items[e.id]} onPress={() => tickEssential(e.id)} />
                <View style={[styles.essIc, { backgroundColor: `${e.tint}1F` }]}><e.Ic size={16} color={e.tint} strokeWidth={2.3} /></View>
                <Txt size={15} font="semibold" numberOfLines={1} style={{ flex: 1 }} color={done ? 'rgba(245,245,247,0.7)' : colors.fg}>{E.items[e.id]}</Txt>
                <Press onPress={() => onOpen(e.tab)} to={0.94} style={styles.go} accessibilityLabel={E.startLabel[e.id]}>
                  <Txt size={13} font="semibold" color="#0A0A0A">{E.start[e.id]}</Txt>
                  <Icon name="chev" size={12} color="#0A0A0A" width={2.8} />
                </Press>
              </View>
            );
          })}
        </View>

        <View style={styles.section}>
            <View style={styles.headRow}>
              <GradText size={17} font="semibold" trail={E.yoursRest} stops={HEAD_GRAD} style={{ flex: 1 }}>{E.yoursGrad}</GradText>
              <Press onPress={() => setEditMode(true)} to={0.9} style={styles.square} accessibilityLabel={E.editHabits}>
                <Icon name="edit" size={18} color={colors.fg} width={2.4} />
              </Press>
              <Press onPress={onAddHabit} buzz to={0.9} style={styles.square} accessibilityLabel={E.add}>
                <Grad radius={14} stops={VIOLET} />
                <Icon name="plus" size={20} color="#FFFFFF" width={2.8} />
              </Press>
            </View>

            {mine.map((s, i) => <HabitCard key={s.h.id} s={s} tint={TINTS[i % TINTS.length]} onTick={() => tickHabit(s.h)} onEdit={() => setEditing(s.h)} />)}
          </View>
      </ScrollView>
      {dayOpen ? (
        <Sheet onClose={() => setDayOpen('')} title={dayOpen === k ? E.today : nice(dayOpen)}>
          <View style={{ gap: 8 }}>
            <Txt size={13} font="semibold" color={colors.muted}>{E.title}</Txt>
            {ESSENTIALS.map((e) => <DayRow key={e.id} name={E.items[e.id]} done={essDone(e.id, dayOpen)} />)}
            <Txt size={13} font="semibold" color={colors.muted} style={{ marginTop: 8 }}>{E.yours}</Txt>
            {habits.habits.filter((h) => !isTask(h)).length
              ? habits.habits.filter((h) => !isTask(h)).map((h) => <DayRow key={h.id} name={h.name} done={fin(h, dayOpen)} />)
              : <Txt size={13} color={colors.muted}>{E.none}</Txt>}
          </View>
        </Sheet>
      ) : null}
      {exploreChip}
      {editMode ? (
        <Sheet tall lockScroll={dragging} onClose={() => setEditMode(false)} title={E.editHabits} footer={<Btn label={E.removeAll} kind="danger" icon="trash" onPress={removeAll} />}>
          <Txt size={13} color={colors.muted}>{E.reorderHint}</Txt>
          <DragList
            items={habits.habits.filter((h) => !isTask(h))}
            keyOf={(h) => h.id}
            rowH={72}
            onDrag={setDragging}
            onReorder={moveHabit}
            renderRow={(h, { lift, lifted, drop }) => (
              <Press onLongPress={lift} delayLongPress={220} onPressOut={drop} onPress={() => setEditing(h)} to={0.99} style={[styles.editRow, lifted && styles.editRowLifted]} accessibilityLabel={E.edit(h.name)} accessibilityHint={E.reorderHint}>
                <Icon name="grip" size={18} color={lifted ? colors.fg : colors.faint} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt size={15} font="semibold" numberOfLines={1}>{h.name}</Txt>
                  <Txt size={12} color={colors.muted} numberOfLines={1}>{[h.time ? clock(h.time) : '', repText(h.rep)].filter(Boolean).join(' · ')}</Txt>
                </View>
                <Press onPress={() => setEditing(h)} to={0.9} style={styles.editBtn} accessibilityLabel={E.edit(h.name)}><Icon name="edit" size={16} color={colors.fg} /></Press>
                <Press onPress={() => removeHabit(h)} to={0.9} style={styles.remove} accessibilityLabel={E.remove(h.name)}><Icon name="trash" size={16} color="#F87171" /></Press>
              </Press>
            )}
          />
        </Sheet>
      ) : null}
      {editing ? <HabitSheet key={editing.id} habit={editing} task={false} onClose={() => setEditing(null)} /> : null}
    </View>
  );
}

// The Explore chip's label and arrow. Every 30 seconds (and once soon after opening) Workout, Meditate
// and Pomodoro drop in from the top one after another, then "Explore apps" comes back and the arrow nudges.
const TEASE = [E.apps.workout, E.apps.meditate, E.apps.focus];
function ExploreLabel() {
  const [label, setLabel] = useState(E.explore);
  const y = useRef(new Animated.Value(0)).current, op = useRef(new Animated.Value(1)).current, nudge = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const wait = (ms: number) => new Promise<void>((r) => { timers.push(setTimeout(r, ms)); });
    const run = (a: Animated.CompositeAnimation) => new Promise<void>((r) => a.start(() => r()));
    const swap = async (next: string) => {
      await run(Animated.parallel([
        Animated.timing(op, { toValue: 0, duration: 160, useNativeDriver: true }),
        Animated.timing(y, { toValue: 10, duration: 160, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]));
      if (!alive) return;
      setLabel(next);
      y.setValue(-12);
      await run(Animated.parallel([
        Animated.timing(op, { toValue: 1, duration: 220, useNativeDriver: true }),
        Animated.spring(y, { toValue: 0, useNativeDriver: true, speed: 18, bounciness: 8 }),
      ]));
    };
    const play = async () => {
      for (const w of TEASE) { if (!alive) return; await swap(w); await wait(750); }
      if (!alive) return;
      await swap(E.explore);
      await run(Animated.sequence([0, 1, 2].flatMap(() => [
        Animated.timing(nudge, { toValue: 5, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(nudge, { toValue: 0, duration: 160, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ])));
    };
    timers.push(setTimeout(play, 2500));
    const every = setInterval(play, 30000);
    return () => { alive = false; timers.forEach(clearTimeout); clearInterval(every); };
  }, [y, op, nudge]);
  return (
    <>
      <View style={styles.exploreLabel}>
        <Animated.View style={{ opacity: op, transform: [{ translateY: y }] }}>
          <Txt size={13} font="semibold" numberOfLines={1}>{label}</Txt>
        </Animated.View>
      </View>
      <Animated.View style={[styles.exploreGo, { transform: [{ translateX: nudge }] }]}><Icon name="chev" size={13} color="#0A0A0A" width={2.6} /></Animated.View>
    </>
  );
}

// The apps, as a grid of cards in a sheet.
function ExploreSheet({ onClose, onOpen }: { onClose: () => void; onOpen: (t: Tab) => void }) {
  return (
    <Sheet onClose={onClose} title={E.explore}>
      {(close: () => void) => (
        <View style={styles.grid}>
          {APPS.map((x) => (
            <Press key={x.tab} to={0.96} onPress={() => { close(); onOpen(x.tab); }} style={styles.gridCard} accessibilityLabel={x.name}>
              <View style={[styles.gridIc, { backgroundColor: `${x.tint}22`, borderColor: `${x.tint}44` }]}><x.Ic size={22} color={x.tint} strokeWidth={2.2} /></View>
              <View style={{ gap: 2 }}>
                <Txt size={15} font="semibold" numberOfLines={1}>{x.name}</Txt>
                <Txt size={12} color={colors.muted} numberOfLines={2}>{E.appDesc[x.tab]}</Txt>
              </View>
            </Press>
          ))}
        </View>
      )}
    </Sheet>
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

// The apps as chips in the hero, two to a row: icon, name and the streak (days in a row you used it).
// Track Calories without a target asks for one first: maintenance, then the target.
function AppChips({ onOpen }: { onOpen: (t: Tab) => void }) {
  const { gym, calm, focus, food, sleep, profile } = useStore();
  const [step, setStep] = useState<'' | 'maint' | 'wizard' | 'goal'>('');
  const next = useRef<'' | 'maint' | 'wizard' | 'goal'>('');
  const closed = (from: typeof step) => { const n = next.current; next.current = ''; setStep((x) => (x === from ? n : x)); };
  const has: Record<string, (d: string) => boolean> = {
    workout: (d) => gym.hist.some((h) => h.d === d),
    meditate: (d) => ((calm[d]?.min || 0) - (calm[d]?.b || 0)) > 0,
    breathe: (d) => (calm[d]?.b || 0) > 0,
    focus: (d) => focusOn(focus, d),
    food: (d) => eatenOn(food, d) > 0,
    sleep: (d) => !!sleep[d],
  };
  const k = today();
  return (
    <View style={styles.apps}>
      {APPS.map((a) => {
        const run = runOf(has[a.tab]);
        const needTarget = a.tab === 'food' && !profile.goalKcal;
        const info = needTarget ? E.appSetTarget : run > 1 ? E.appRun(run) : has[a.tab](k) ? E.appToday : E.appStart;
        const hot = !needTarget && run > 1;
        return (
          <Press key={a.tab} onPress={() => (needTarget ? setStep('maint') : onOpen(a.tab))} to={0.95} style={styles.appChip} accessibilityLabel={`${a.name}, ${info}`}>
            <View style={[styles.appIc, { backgroundColor: `${a.tint}22` }]}><a.Ic size={17} color={a.tint} strokeWidth={2.3} /></View>
            <View style={{ flex: 1, gap: 1 }}>
              <Txt size={14} font="semibold" numberOfLines={1}>{a.name.replace('Track ', '')}</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                {hot ? <Flame size={11} color="#FB923C" strokeWidth={2.6} /> : needTarget ? <Icon name="plus" size={11} color="#C4B5FD" width={3} /> : null}
                <Txt size={12} numberOfLines={1} color={hot ? '#FDBA74' : needTarget ? '#C4B5FD' : colors.muted}>{info}</Txt>
              </View>
            </View>
          </Press>
        );
      })}
      {step === 'maint' ? <MaintSheet onClose={() => closed('maint')} onCalc={() => setStep('wizard')} onSaved={() => { next.current = 'goal'; }} /> : null}
      {step === 'wizard' ? <MaintWizard onClose={() => closed('wizard')} onSaved={() => { next.current = 'goal'; }} /> : null}
      {step === 'goal' ? <GoalSheet onClose={() => closed('goal')} onMaint={() => { next.current = 'maint'; }} /> : null}
    </View>
  );
}

// Pick how many calories to eat a day with a slider; it shows the week's total and, against what your body
// burns, about how much weight that would lose (or gain) a week (7,700 kcal is about 1 kg).
function GoalSheet({ onClose, onMaint }: { onClose: () => void; onMaint: () => void }) {
  const { profile, setProfile, toast } = useStore();
  const burn = bodyBurn(profile);
  const [v, setV] = useState(profile.goalKcal || Math.max(1200, Math.round((burn.kcal - 500) / 50) * 50));
  const [drag, setDrag] = useState(false);
  const diff = burn.kcal - v, kg = (Math.abs(diff) * 7) / 7700;
  const result = Math.abs(diff) < 60 ? E.goalKeep : diff > 0 ? E.goalLose(kg.toFixed(kg < 1 ? 2 : 1)) : E.goalGain(kg.toFixed(kg < 1 ? 2 : 1));
  const tone = Math.abs(diff) < 60 ? colors.fg : diff > 0 ? GREEN : '#FBBF24';
  return (
    <Sheet onClose={onClose} lockScroll={drag} eyebrow={E.goalEyebrow} title={E.goalTitle}>
      {(close: () => void) => (
        <View style={{ gap: 18 }}>
          <View style={{ alignItems: 'center', gap: 2 }}>
            <Txt size={40} font="display">{fmtK(v)}</Txt>
            <Txt size={13} color={colors.muted}>{E.goalDay}</Txt>
          </View>
          <Press onPress={() => { onMaint(); close(); }} to={0.97} style={styles.maintRow} accessibilityLabel={E.goalMaintChange}>
            <Txt size={13} color={colors.muted} style={{ flex: 1 }}>{E.goalMaint(fmtK(burn.kcal))}</Txt>
            <Txt size={13} font="semibold" color="#C4B5FD">{E.goalMaintChange}</Txt>
          </Press>
          <Slider value={v} min={1200} max={4000} step={50} onChange={setV} onDrag={setDrag} tint="#FBBF24" label={E.goalSlider} />
          <View style={styles.goalBox}>
            <Txt size={13} font="semibold" color={colors.muted}>{E.goalWeek(fmtK(v * 7))}</Txt>
            <Txt size={17} font="semibold" color={tone}>{result}</Txt>
            {burn.personal ? null : <Txt size={12} color={colors.faint}>{E.goalBasisHint}</Txt>}
          </View>
          <Btn label={E.goalSave} onPress={() => { setProfile((p) => { p.goalKcal = v; }); toast(E.goalSaved); close(); }} />
          {profile.goalKcal ? <Btn label={E.goalRemove} kind="text" onPress={() => { setProfile((p) => { delete p.goalKcal; }); close(); }} /> : null}
        </View>
      )}
    </Sheet>
  );
}

// One habit: a colour of its own, a big round tick, its name and time and, for daily habits, the streak.
const TINTS = ['#A78BFA', '#60A5FA', '#F472B6', '#FBBF24', '#34D399', '#FB923C'];
function HabitCard({ s, tint, onTick, onEdit }: { s: ReturnType<typeof status>; tint: string; onTick: () => void; onEdit: () => void }) {
  const off = !s.due && !s.done;
  const run = streak(s.h);
  const sub = s.tag || s.when || repText(s.h.rep);
  return (
    <View style={[styles.card, s.done && styles.cardDone, off && { opacity: 0.6 }]}>
      <View pointerEvents="none" style={[styles.cardBar, { backgroundColor: s.done ? GREEN : tint }]} />
      <Press onPress={onEdit} to={0.99} style={{ flex: 1 }} accessibilityLabel={E.edit(s.h.name)}>
        <View style={{ gap: 2 }}>
          <Txt size={16} font="semibold" numberOfLines={1} color={s.done ? 'rgba(245,245,247,0.7)' : colors.fg}>{s.h.name}</Txt>
          <View style={styles.subRow}>
            <Txt size={12} color={s.tag ? '#FBBF24' : colors.muted} numberOfLines={1} style={{ flexShrink: 1 }}>{sub}</Txt>
            {run > 1 ? (
              <View style={styles.streak} accessibilityLabel={E.streakDays(run)}>
                <Flame size={11} color="#FB923C" strokeWidth={2.6} />
                <Txt size={11} font="semibold" color="#FDBA74">{String(run)}</Txt>
              </View>
            ) : null}
          </View>
        </View>
      </Press>
      <Check done={s.done} disabled={off} label={s.h.name} onPress={onTick} />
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
  // the green circle pops in with a little bounce when ticked
  const pop = useRef(new Animated.Value(done ? 1 : 0)).current;
  useEffect(() => {
    if (done) { pop.setValue(0.4); Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 14 }).start(); }
    else Animated.timing(pop, { toValue: 0, duration: 160, useNativeDriver: true }).start();
  }, [done, pop]);
  return (
    <Press onPress={onPress} disabled={disabled} to={0.85} hitSlop={8} style={styles.check} accessibilityRole="checkbox" accessibilityState={{ checked: done, disabled: !!disabled }} accessibilityLabel={label}>
      <View pointerEvents="none" style={styles.checkRing} />
      <Animated.View pointerEvents="none" style={[styles.checkFill, { opacity: pop.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }), transform: [{ scale: pop }] }]}>
        <Icon name="check" size={17} color="#FFFFFF" width={3.4} />
      </Animated.View>
    </Press>
  );
}

// One day of the week as a rounded pill: its name, its date and a ring that fills as the day's habits get
// done (green with a tick when all are done). Today has a brighter edge.
function Day({ day, isToday, future, d, n, onPress }: { day: string; isToday: boolean; future: boolean; d: number; n: number; onPress: () => void }) {
  const full = n > 0 && d >= n, pct = n ? Math.min(1, d / n) : 0;
  const date = parse(day);
  return (
    <Press onPress={onPress} disabled={future} to={0.94} style={[styles.day, isToday && styles.dayNow, future && { opacity: 0.45 }]} accessibilityLabel={E.dayLabel(nice(day), d, n)}>
      <Txt size={12} font="medium" color={isToday ? colors.fg : colors.muted}>{WEEK[date.getDay()]}</Txt>
      <Txt size={14} font="semibold">{String(date.getDate())}</Txt>
      <Svg width={24} height={24} viewBox="0 0 36 36">
        <Circle cx={18} cy={18} r={15} stroke="rgba(255,255,255,0.1)" strokeWidth={4} fill={full ? GREEN : 'none'} />
        {pct > 0 && !full ? <Circle cx={18} cy={18} r={15} stroke={GREEN} strokeWidth={4} fill="none" strokeLinecap="round" strokeDasharray={`${pct * 94.2} 94.2`} transform="rotate(-90 18 18)" /> : null}
        {full ? <Path d="m11 18.5 4.5 4.5 9.5-9.5" stroke="#FFFFFF" strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
      </Svg>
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
  go: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingLeft: 14, paddingRight: 10, borderRadius: 99, backgroundColor: '#F5F5F7' },
  week: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  dayNow: { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.45)' },
  weekHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6 },
  sumHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sumIc: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(216,180,254,0.12)', marginRight: 2 },
  maintRow: { flexDirection: 'row', alignItems: 'center', height: 40, paddingHorizontal: 14, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.04)' },
  goalBox: { gap: 6, padding: 14, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  rings: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 4 },
  ring3: { flex: 1, alignItems: 'center', gap: 2 },
  ring3Box: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  today: { gap: 12, paddingHorizontal: 14, paddingVertical: 14, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  cardBar: { position: 'absolute', left: 0, top: 18, bottom: 18, width: 4, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 20, paddingHorizontal: 7, borderRadius: 99, backgroundColor: 'rgba(251,146,60,0.14)' },
  apps: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  appChip: { width: '48.5%', flexGrow: 1, flexBasis: '45%', flexDirection: 'row', alignItems: 'center', gap: 10, height: 58, paddingHorizontal: 10, borderRadius: 18, backgroundColor: 'rgba(10,10,12,0.85)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  appIc: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  weekCard: { gap: 12, padding: 14, borderRadius: 24, backgroundColor: '#0D0D10', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  essCard: { minHeight: 64, gap: 12 },
  essIc: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  progChip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 12, borderRadius: 14, backgroundColor: 'rgba(34,197,94,0.1)', borderWidth: 1, borderColor: 'rgba(34,197,94,0.3)' },
  month: { gap: 12, padding: 14, borderRadius: 22, backgroundColor: '#0D0D10', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  monthHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mRow: { flexDirection: 'row', gap: 4 },
  mCell: { flex: 1, height: 16 },
  mBlock: { borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.06)' },
  mOn: { backgroundColor: GREEN },
  mNow: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.55)' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 84, paddingLeft: 20, paddingRight: 16, paddingVertical: 14, borderRadius: 26, overflow: 'hidden', backgroundColor: '#0D0D10', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  cardDone: { backgroundColor: 'rgba(34,197,94,0.08)', borderColor: 'rgba(34,197,94,0.3)' },
  check: { width: 34, height: 34 },
  checkRing: { ...StyleSheet.absoluteFillObject, borderRadius: 17, borderWidth: 2, borderColor: 'rgba(255,255,255,0.28)' },
  checkOn: { backgroundColor: GREEN, borderColor: GREEN },
  checkFill: { ...StyleSheet.absoluteFillObject, borderRadius: 17, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 4px 14px -4px rgba(34,197,94,0.8)' },
  appList: { marginHorizontal: -20, flexGrow: 0 },
  appRow: { gap: 10, paddingHorizontal: 20 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 24 },
  emptyTop: { position: 'absolute', right: 20, zIndex: 2 },
  explore: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingLeft: 6, paddingRight: 5, borderRadius: 99, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', boxShadow: '0px 12px 26px -12px rgba(0,0,0,0.95)' },
  exploreLabel: { minWidth: 84, height: 20, overflow: 'hidden', justifyContent: 'center' },
  exploreGo: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F5F7' },
  exploreIcons: { flexDirection: 'row' },
  exploreDot: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginRight: -8, borderWidth: 2, borderColor: '#141418' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gridCard: { width: '48%', flexGrow: 1, gap: 12, padding: 14, borderRadius: 22, backgroundColor: '#0D0D10', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  gridIc: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  addSmall: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 18, borderRadius: 99, overflow: 'hidden', marginTop: 10 },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)' },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  square: { width: 40, height: 40, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#141417', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  squareFill: { ...StyleSheet.absoluteFillObject, backgroundColor: '#F5F5F7' },
  editRowLifted: { backgroundColor: '#18181D', borderColor: 'rgba(255,255,255,0.3)', boxShadow: '0px 14px 30px -10px rgba(0,0,0,0.9)' },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 64, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, backgroundColor: '#0D0D10', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  editBtn: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.07)' },
  remove: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(248,113,113,0.12)' },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: 99, marginTop: 4 },
});
