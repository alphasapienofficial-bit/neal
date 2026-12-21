// Home: a hero (Revybe, the greeting and Explore apps: a sideways row of app cards, each with a bar for how
// much you did this week), then Your habits: this week's day pills and your habit cards.
import { ListTodo, Apple, Brain, Briefcase, CalendarDays, Droplet, Flower2, PenLine, Smartphone, Sun, BookOpen, Cookie, Dumbbell, Footprints, Flame, Moon, Sparkles, TrendingUp, Wind } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, LayoutAnimation, ScrollView, StyleSheet, useWindowDimensions, Vibration, View, AppState } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { MenuButton, NAV_H } from '../components/Chrome';
import { GradText } from '../components/GradText';
import { Grad, Shine } from '../components/Grad';
import { HabitSheet } from '../components/HabitSheet';
import { Cta } from '../components/Cta';
import { EssKey, useEssentials } from '../helpers/essentials';
import { partNow, partOf, PARTS } from '../helpers/parts';
import { PART_ICON, PART_TINT } from '../components/PartIcon';
import { Shimmer } from '../components/Shimmer';
import { Obsidian } from '../components/Obsidian';
import { useHead, useObsidian } from '../components/useLook';
import { LogChip, LogKind } from '../components/LogChips';
import { RecipeSheet } from '../components/food/RecipeSheets';
import { RECIPES, SNACK_IDS } from '../constants/recipes';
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
import { CalmLog, FocusData, GymData, Habit, Prefs, Recipe, Tab } from '../constants/types';
import { TomatoIcon } from '../components/TomatoIcon';
import { addDays, clock, pad, fmtK, greeting, nice, parse, today, WEEK, weekKeys } from '../helpers/dates';
import { countsFor, fin, isTask, repText, Status, status, streak, toggle } from '../helpers/habits';
import { bodyBurn, eatenOn } from '../helpers/food';
import { useStore } from '../store';

const S = content.start;
const E = content.essentials;
const GREEN = '#22C55E';
const GOLD = ['#FDE68A', '#F5C04A', '#C98A1E'];

// ---------- essential apps ----------
// The parts of Revybe you use every day, each a card that opens its screen with today's number on it.
type IconC = React.ComponentType<{ size?: number; color: string; strokeWidth?: number }>;
const APPS: { tab: Tab; name: string; Ic: IconC; tint: string }[] = [
  { tab: 'workout', name: E.apps.workout, Ic: Dumbbell, tint: '#FB923C' },
  { tab: 'steps', name: E.apps.steps, Ic: Footprints, tint: '#34D399' },
  { tab: 'meditate', name: E.apps.meditate, Ic: MeditateIcon, tint: '#A5B4FC' },
  { tab: 'breathe', name: E.apps.breathe, Ic: Wind, tint: '#60A5FA' },
  { tab: 'focus', name: E.apps.focus, Ic: TomatoIcon, tint: '#F87171' },
  { tab: 'todo', name: E.apps.todo, Ic: ListTodo, tint: '#60A5FA' },
  { tab: 'food', name: E.apps.food, Ic: Flame, tint: '#FBBF24' },
  { tab: 'sleep', name: E.apps.sleep, Ic: Moon, tint: '#22D3EE' },
  { tab: 'recipes', name: E.apps.recipes, Ic: BookOpen, tint: '#A3E635' },
];

// ---------- essential habits ----------
type EssId = 'workout' | 'meditate' | 'breathe' | 'focus';
const ESSENTIALS: { id: EssId; tab: Tab; tint: string; Ic: IconC }[] = [
  { id: 'workout', tab: 'workout', Ic: Dumbbell, tint: '#FB923C' },
  { id: 'meditate', tab: 'meditate', Ic: MeditateIcon, tint: '#A5B4FC' },
  { id: 'breathe', tab: 'breathe', Ic: Wind, tint: '#60A5FA' },
  { id: 'focus', tab: 'focus', Ic: TomatoIcon, tint: '#F87171' },
];
const WORK_RE = /work\s*out|exercis|gym|yoga/i;
const CALM_RE = /meditat|breath/i;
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

export function HomeScreen({ onOpen, onLog, onMenu, onAddHabit, habitAsk = 0, top, bottom }: { onOpen: (t: Tab) => void; onLog: (k: LogKind) => void; onMenu: () => void; onAddHabit: () => void; habitAsk?: number; top: number; bottom: number }) {
  const HG = useHead(), obs = useObsidian();
  const { habits, setHabits, toast, celebrate, confirm, gym, calm, focus, prefs, setPrefs, pro, openPro, success } = useStore();
  // Essentials count only when ticked (by hand, or confirmed after a session)
  const essDone = (id: EssId, day: string) => !!handOf(prefs, day)[id];
  const ess = useEssentials();
  const [essPick, setEssPick] = useState<EssKey | null>(null);
  const tickEss = (id: EssKey) => { if (essDone(id, k)) ess.set(id, k, false); else setEssPick(id); };
  // a ticked habit about working out or meditating also fills that day's ring
  const habitHit = (re: RegExp, day: string) => habits.habits.some((h) => !isTask(h) && re.test(h.name) && fin(h, day));
  const [editing, setEditing] = useState<Habit | null>(null);
  const [choose, setChoose] = useState(false); // the nav's habits button: Add a habit or Edit habits
  const [first, setFirst] = useState(false); // the add habit form, from the no-habits view
  const askSeen = useRef(habitAsk);
  useEffect(() => {
    if (habitAsk === askSeen.current) return;
    askSeen.current = habitAsk;
    if (habits.habits.some((h) => !isTask(h))) setChoose(true); // Add a habit or Edit habits
    else onAddHabit();
  }, [habitAsk]); // eslint-disable-line react-hooks/exhaustive-deps
  const [dayOpen, setDayOpen] = useState('');
  const [editMode, setEditMode] = useState(false); // the Edit habits sheet
  const [dragging, setDragging] = useState(false); // a habit is held in that sheet
  const [heroH, setHeroH] = useState(0);
  const { height: winH, width: winW } = useWindowDimensions();
  const g = greeting();
  const first_ = (prefs.sync?.name || '').trim();
  const k = today();

  const mine = habits.habits.filter((h) => !isTask(h)).map((h) => status(habits, h));
  const today_ = mine.filter((s) => s.due || s.done);
  const grid = prefs.homeView === 'grid'; // Settings: the week grid instead of This Week and the cards
  // tick a habit on any day of the week: today goes through the usual tick, other days just flip that day
  const tickOn = (h: Habit, day: string) => {
    if (day === k) { tickHabit(h); return; }
    Vibration.vibrate(15);
    const next = JSON.parse(JSON.stringify(habits));
    const x = next.habits.find((y: Habit) => y.id === h.id);
    if (!x) return;
    if (fin(x, day)) delete x.log[day]; else x.log[day] = x.goal || 1;
    setHabits(() => next);
  }; // habits that apply today; others hide until their day

  // Focus: every time you open the app, the first undone habit for this part of the day comes up (even if
  // its time has passed, then marked Overdue), or else the first undone habit. Nothing undone: no sheet.
  const [focusId, setFocusId] = useState<string | null>(null);
  const focusCheck = useRef<() => void>(() => {});
  focusCheck.current = () => {
    if (focusId) return;
    const p = partNow();
    const open = mine.filter((s) => s.due && !s.done);
    const pick = open.find((s) => partOf(s.h) === p) || open[0];
    if (pick) setTimeout(() => setFocusId(pick.h.id), 700);
  };
  const nowHM = (() => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; })();
  const late = (s: Status) => s.due && !s.done && (s.h.next < k || (!!s.h.time && nowHM > s.h.time));

  // Cheers: a small success card when Workout, Meditate, both Essentials, a routine or every habit gets done
  const snap = {
    workout: essDone('workout', k), meditate: essDone('meditate', k),
    parts: Object.fromEntries(PARTS.map((p) => { const l = today_.filter((s) => partOf(s.h) === p); return [p, l.length > 0 && l.every((s) => s.done)]; })) as Record<string, boolean>,
    all: today_.length > 0 && today_.every((s) => s.done),
  };
  const prevSnap = useRef(snap), bornAt = useRef(Date.now()).current;
  useEffect(() => {
    const a = prevSnap.current, C = content.parts.cheers;
    prevSnap.current = snap;
    if (Date.now() - bornAt < 3000) return; // saved data arriving at launch isn't something you just did
    const cheer = (t: string[]) => success({ title: t[0], text: t[1], dismiss: true });
    if (!a.all && snap.all) return cheer(C.all);
    const doneP = PARTS.find((p) => !a.parts[p] && snap.parts[p]);
    if (doneP) return cheer([content.parts.routineDone(content.parts.routine[doneP]), content.parts.routineText]);
    if ((!a.workout || !a.meditate) && snap.workout && snap.meditate) return cheer(C.ess);
    if (!a.workout && snap.workout) return cheer(C.workout);
    if (!a.meditate && snap.meditate) return cheer(C.meditate);
  }, [snap.workout, snap.meditate, snap.all, JSON.stringify(snap.parts)]); // eslint-disable-line react-hooks/exhaustive-deps

  // saved habits can arrive a moment after Home first draws, so look again while the app is just opening
  const openedAt = useRef(Date.now()).current;
  useEffect(() => { if (Date.now() - openedAt < 4000) focusCheck.current(); }, [habits.habits.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    focusCheck.current();
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') focusCheck.current(); });
    return () => sub?.remove?.();
  }, []);
  const todayC = countsFor(habits, k);
  // No habits yet: an add button in place of this week. The switch follows the habit count one step behind
  // so it can glide instead of jumping.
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

  // the gold diamond and REVYBE: top left of the hero, or above the headline while there are no habits
  const brand = (
    <View style={styles.brand}>
      <View style={styles.brandMark}><Grad radius={3} stops={GOLD} x1={0} y1={0} x2={1} y2={1} /></View>
      <GradText size={14} font="semibold" spacing={1.2} stops={GOLD}>{S.eyebrow.toUpperCase()}</GradText>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom + 60 }]} showsVerticalScrollIndicator={false}>
        {/* the hero: brand, greeting and the apps. With no habits yet it is a card in the middle of the screen
            with an add button; once there is one it slides up and sits at the top with curved bottom corners. */}
        <View style={[styles.hero, { paddingTop: top }, empty && { minHeight: Math.round(winH * 0.62), justifyContent: 'space-between', paddingBottom: 26 }]} onLayout={(e) => setHeroH(e.nativeEvent.layout.height)}>
          <Glow height={heroH || 600} />
          <View style={styles.head}>
            <View style={styles.heroTop}>
              {empty ? <View /> : brand}
              <MenuButton onPress={onMenu} />
            </View>
            {empty ? null : (
              <View style={{ gap: 6, marginTop: 4 }}>
                <GradText size={28} font="head" lh={1.2} stops={HG}>{E.heroTitle}</GradText>
                <Txt size={14.5} color="rgba(235,235,245,0.68)">{content.greetSub}</Txt>
              </View>
            )}
          </View>
          {/* this week: a pill per day with three rings, outside in: your habits (green), a workout
              (orange) and meditation (lavender) that day; the legend underneath */}
          {empty ? (
            // No habits yet: the hero reaches past the middle of the screen, with the headline and the
            // Add a habit button at its foot
            <View style={styles.emptyHero}>
              <View style={{ marginBottom: 6 }}>{brand}</View>
              <View style={styles.emptyTag}><Sparkles size={12} color="#E9D5FF" strokeWidth={2.4} /><Txt size={11.5} font="semibold" color="#E9D5FF" style={{ letterSpacing: 0.6 }}>{E.emptyEyebrow}</Txt></View>
              <Txt size={30} font="head" lh={1.2}>{E.emptyTitle}</Txt>
              <Txt size={14.5} color="rgba(235,235,245,0.62)" lh={1.5}>{E.emptySub}</Txt>
              <Cta label={E.addOne} onPress={onAddHabit} id="addBig" style={{ marginTop: 10 }} />
            </View>
          ) : grid ? null : <WeekCard
            days={weekKeys().map((day) => {
              const future = day > k, c = future ? { d: 0, n: 0 } : countsFor(habits, day);
              return { day, future, d: c.d, n: c.n, work: !future && (essDone('workout', day) || habitHit(WORK_RE, day)), calm: !future && (essDone('meditate', day) || habitHit(CALM_RE, day)) };
            })}
            onDay={setDayOpen}
          />}
        </View>

        {empty ? (
          <AppCarousel onOpen={onOpen} width={winW - 40} />
        ) : (
        <View style={styles.section}>
            {(
              <View style={{ gap: 10 }}>
                {/* Essentials first: Workout and Meditate for everyone */}
                {/* Today's Log: Sleep, Calories and Steps as simple chips; tap one to log */}
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}>
                  {(['sleep', 'food', 'steps'] as const).map((k2) => <LogChip key={k2} kind={k2} variant="chip" onPress={() => onLog(k2)} />)}
                </View>
                {grid ? (
                  <WeekGrid
                    days={weekKeys()}
                    rows={[
                      ...(['workout', 'meditate'] as const).map((id) => ({ key: id, name: content.ess.names[id], look: ESS_LOOK[id], ess: true, on: (d: string) => essDone(id, d), tick: (d: string) => ess.set(id, d, !essDone(id, d)), edit: () => onOpen(id) })),
                      ...mine.map((s, i) => ({ key: s.h.id, name: s.h.name, look: iconFor(s.h.name, i), ess: false, on: (d: string) => fin(s.h, d), tick: (d: string) => tickOn(s.h, d), edit: () => setEditing(s.h) })),
                    ]}
                  />
                ) : <>
                <Txt size={12} font="bold" color={colors.muted} style={{ letterSpacing: 1.2 }}>{content.ess.head.toUpperCase()}</Txt>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {(['workout', 'meditate'] as const).map((id) => (
                    <EssCard key={id} id={id} done={essDone(id, k)} onTick={() => tickEss(id)} onOpen={() => onOpen(id)} />
                  ))}
                </View>
                {mine.length ? <Txt size={12} font="bold" color={colors.muted} style={{ letterSpacing: 1.2, marginTop: 8 }}>{content.ess.yours.toUpperCase()}</Txt> : null}
                {/* your habits grouped into routines: Morning, Afternoon, Evening, Night, Anytime */}
                {PARTS.map((p) => {
                  const list = today_.filter((s) => partOf(s.h) === p);
                  if (!list.length) return null;
                  const P = PART_ICON[p], done = list.filter((s) => s.done).length;
                  return (
                    <View key={p} style={styles.routine}>
                      <View style={styles.routineHead}>
                        <View style={[styles.routineIc, { backgroundColor: `${PART_TINT[p]}22` }]}><P size={14} color={PART_TINT[p]} strokeWidth={2.4} /></View>
                        <Txt size={14} font="semibold" style={{ flex: 1 }}>{content.parts.routine[p]}</Txt>
                        <Txt size={12} font="semibold" color={done === list.length ? GREEN : colors.muted}>{`${done}/${list.length}`}</Txt>
                      </View>
                      {list.map((s) => <HabitCard key={s.h.id} s={s} i={mine.indexOf(s)} late={late(s)} onTick={() => tickHabit(s.h)} onEdit={() => setEditing(s.h)} />)}
                    </View>
                  );
                })}
                </>}
              </View>
            )}
          </View>
        )}
      </ScrollView>
      {first ? <HabitSheet habit={null} task={false} onClose={() => setFirst(false)} /> : null}
      {/* Explore apps is hidden for now */}
      {focusId ? (() => {
        const s = mine.find((x) => x.h.id === focusId);
        if (!s) return null;
        const p = partOf(s.h), P = PART_ICON[p];
        const [Ic, tint] = iconFor(s.h.name, mine.indexOf(s));
        const rest = mine.filter((x) => x.h.id !== s.h.id && x.due && !x.done && partOf(x.h) === p);
        return (
          <Sheet onClose={() => setFocusId(null)} eyebrow={content.parts.focus} title={content.parts.routine[p]} footer={(close) => (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Btn label={content.parts.later} kind="ghost" onPress={close} style={{ flex: 1 }} />
              <Btn label={content.parts.done} icon="check" style={{ flex: 1.5 }} onPress={() => { tickHabit(s.h); if (rest.length) setFocusId(rest[0].h.id); else close(); }} />
            </View>
          )}>
            {/* the habit, big: its icon, name and when */}
            <View style={styles.focusCard}>
              <Obsidian />
              <View style={[styles.focusIc, { backgroundColor: `${tint}22`, borderColor: `${tint}55` }]}><Ic size={34} color={tint} strokeWidth={2} /></View>
              <Txt size={22} font="head" center lh={1.25}>{s.h.name}</Txt>
              <View style={styles.focusWhen}>
                <P size={14} color={PART_TINT[p]} strokeWidth={2.4} />
                <Txt size={13} font="semibold" color="rgba(235,235,245,0.8)">{s.h.time ? clock(s.h.time) : content.parts.names[p]}</Txt>
              </View>
              {late(s) ? <View style={styles.overdue}><Txt size={12} font="bold" color="#F87171">{content.parts.overdue.toUpperCase()}</Txt></View> : null}
              {rest.length ? <Txt size={12.5} color={colors.muted}>{content.parts.more(rest.length)}</Txt> : null}
            </View>
          </Sheet>
        );
      })() : null}
      {essPick ? (
        // Workout or Meditate not done yet: start it now, or mark today as done
        <Sheet onClose={() => setEssPick(null)} eyebrow={content.ess.head} title={content.ess.names[essPick]} footer={(close) => (
          <View style={{ gap: 10 }}>
            <Btn label={content.ess.start[essPick]} icon="play" onPress={() => { const id = essPick; close(); setTimeout(() => onOpen(id), 260); }} />
            <Btn label={content.ess.markDone} kind="ghost" icon="check" onPress={() => { ess.set(essPick, k, true); close(); }} />
          </View>
        )}>
          <Txt size={14.5} color={colors.muted} lh={1.5}>{content.ess.pickText[essPick]}</Txt>
        </Sheet>
      ) : null}
      {dayOpen ? (
        <Sheet onClose={() => setDayOpen('')} title={dayOpen === k ? E.today : nice(dayOpen)}>
          <View style={{ gap: 8 }}>
            <Txt size={13} font="semibold" color={colors.muted}>{content.ess.head}</Txt>
            {(['workout', 'meditate'] as const).map((id) => (
              <DayRow key={id} name={content.ess.names[id]} done={essDone(id, dayOpen)} onPress={() => ess.set(id, dayOpen, !essDone(id, dayOpen))} />
            ))}
            <Txt size={13} font="semibold" color={colors.muted} style={{ marginTop: 8 }}>{E.yours}</Txt>
            {habits.habits.filter((h) => !isTask(h)).length
              ? habits.habits.filter((h) => !isTask(h)).map((h) => <DayRow key={h.id} name={h.name} done={fin(h, dayOpen)} />)
              : <Txt size={13} color={colors.muted}>{E.none}</Txt>}
          </View>
        </Sheet>
      ) : null}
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
      {choose ? (
        <Sheet onClose={() => setChoose(false)} title={E.chooseTitle}>
          {(close: () => void) => (
            <View style={{ gap: 10 }}>
              {([['add', E.chooseAdd, E.chooseAddSub, 'plus'], ['edit', E.chooseEdit, E.chooseEditSub, 'edit']] as const).map(([id, t, sub, ic]) => (
                <Press key={id} onPress={() => { close(); setTimeout(() => (id === 'add' ? onAddHabit() : setEditMode(true)), 260); }} to={0.97} style={styles.choice} accessibilityLabel={t}>
                  <View style={[styles.choiceIc, id === 'add' && { overflow: 'hidden' }]}>
                    {id === 'add' ? <Grad radius={16} stops={VIOLET} /> : null}
                    <Icon name={ic} size={20} color="#FFFFFF" width={2.6} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt size={16} font="semibold">{t}</Txt>
                    <Txt size={13} color={colors.muted}>{sub}</Txt>
                  </View>
                  <Icon name="chev" size={14} color={colors.faint} width={2.6} />
                </Press>
              ))}
            </View>
          )}
        </Sheet>
      ) : null}
      {editing ? <HabitSheet key={editing.id} habit={editing} task={false} onClose={() => setEditing(null)} /> : null}
    </View>
  );
}

// Explore apps: one chip just above the nav (three app icons, a label and an arrow). Every 30 seconds the
// label drops through Workout, Meditate and Pomodoro, comes back and the arrow nudges. Tap for all the apps.
function ExploreChip({ onOpen, bottom }: { onOpen: (t: Tab) => void; bottom: number }) {
  const [open, setOpen] = useState(false);
  const [snack, setSnack] = useState<Recipe | null>(null);
  const obs = useObsidian();
  return (
    <>
      <Press onPress={() => setOpen(true)} to={0.95} buzz style={[styles.explore, { bottom }, obs && styles.exploreObs]} accessibilityLabel={E.explore}>
        <Obsidian />
        <Shimmer id="exploreShim" strength={0.16} />
        <View style={styles.exploreIcons}>
          {APPS.slice(0, 3).map((x) => <View key={x.tab} style={[styles.exploreDot, { backgroundColor: x.tint }]}><x.Ic size={13} color="#FFFFFF" strokeWidth={2.5} /></View>)}
        </View>
        <ExploreLabel obs={obs} />
      </Press>
      {open ? <ExploreSheet onClose={() => setOpen(false)} onOpen={onOpen} onSnack={setSnack} /> : null}
      {snack ? <RecipeSheet r={snack} onClose={() => setSnack(null)} /> : null}
    </>
  );
}

const TEASE = [E.apps.workout, E.apps.meditate, E.apps.focus];
function ExploreLabel({ obs }: { obs: boolean }) {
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
          <Txt size={12.5} font="head" color="#F5F5F7" numberOfLines={1}>{label}</Txt>
        </Animated.View>
      </View>
      <Animated.View style={[styles.exploreGo, { transform: [{ translateX: nudge }] }]}>
        <Icon name="chev" size={13} color="#0A0A0A" width={2.8} />
      </Animated.View>
    </>
  );
}

// The apps, as a grid of cards in a sheet.
type Ico = React.ComponentType<{ size?: number; color: string; strokeWidth?: number }>;
type GroupX = 'workout' | 'calm' | 'work' | 'nutrition';
const GROUPS_X: { id: GroupX; tabs: Tab[] }[] = [
  { id: 'workout', tabs: ['workout'] },
  { id: 'calm', tabs: ['meditate', 'breathe'] },
  { id: 'work', tabs: ['focus', 'todo'] },
  { id: 'nutrition', tabs: ['recipes'] },
];
// each section's tab: an icon and its colour
const GROUP_LOOK: Record<GroupX, { Ic: Ico; tint: string; stops: string[] }> = {
  workout: { Ic: Dumbbell, tint: '#FB923C', stops: ['#FDBA74', '#F97316', '#C2410C'] },
  calm: { Ic: Flower2, tint: '#A78BFA', stops: ['#C4B5FD', '#8B5CF6', '#6D28D9'] },
  work: { Ic: Briefcase, tint: '#F87171', stops: ['#FCA5A5', '#EF4444', '#B91C1C'] },
  nutrition: { Ic: Apple, tint: '#34D399', stops: ['#6EE7B7', '#10B981', '#047857'] },
};
const SNACKS = SNACK_IDS.map((id) => RECIPES.find((r) => r.id === id)).filter(Boolean) as Recipe[];
const statOf = (r: Recipe) => { const m = /about (\d+) kcal, (\d+) g protein/.exec(r.meta || ''); return m ? E.snackStat(m[1], m[2]) : ''; };
const SNACK_TINTS = ['#FBBF24', '#34D399', '#F97316', '#F472B6', '#60A5FA'];
const timeOf = (r: Recipe) => `${/(\d+)\s*min/.exec(r.meta || '')?.[1] || 5} min`;

// A tint blended into near-black, as a solid colour for gradients.
const mix = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1, 7), 16), base = [11, 11, 14];
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v * a + base[i] * (1 - a)));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
};

// Explore apps under the empty hero: one sleek card at a time. Swipe through them; every 30 seconds it
// moves on by itself. Dots show where you are.
function AppCarousel({ onOpen, width }: { onOpen: (t: Tab) => void; width: number }) {
  const HG = useHead();
  const ref = useRef<ScrollView>(null);
  const [at, setAt] = useState(0);
  const atRef = useRef(0), drag = useRef(false);
  const [tick, setTick] = useState(0); // re-arms the timer after a swipe
  // 30 seconds after the card last changed (by itself or by a swipe), slide to the next; after the last, back to the first
  useEffect(() => {
    const t = setTimeout(() => {
      if (drag.current) return;
      const n = (atRef.current + 1) % APPS.length;
      requestAnimationFrame(() => ref.current?.scrollTo({ x: n * width, y: 0, animated: true }));
      atRef.current = n; setAt(n);
    }, 10000);
    return () => clearTimeout(t);
  }, [at, tick, width]);
  const settle = (x: number) => { const n = Math.max(0, Math.min(APPS.length - 1, Math.round(x / width))); atRef.current = n; setAt(n); setTick((x) => x + 1); };
  return (
    <View style={{ gap: 12 }}>
      <View style={styles.carHead}>
        <GradText size={18} font="head" trail={E.carouselRest} stops={HG}>{E.carouselGrad}</GradText>
        <View style={styles.dots}>
          {APPS.map((x, i) => <View key={x.tab} style={[styles.pageDot, i === at && { width: 16, backgroundColor: APPS[at].tint }]} />)}
        </View>
      </View>
      <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{ width }} onScrollBeginDrag={() => { drag.current = true; }} onMomentumScrollEnd={(e) => { drag.current = false; settle(e.nativeEvent.contentOffset.x); }} onScrollEndDrag={(e) => { drag.current = false; settle(e.nativeEvent.contentOffset.x); }}>
        {APPS.map((x, i) => (
          <View key={x.tab} style={{ width }}>
            <Press to={0.97} onPress={() => onOpen(x.tab)} style={[styles.carCard, { borderColor: `${x.tint}38` }]} accessibilityLabel={x.name}>
              <Grad radius={26} stops={[mix(x.tint, 0.2), mix(x.tint, 0.05), '#09090B']} x1={1} y1={0} x2={0} y2={1} />
              <View pointerEvents="none" style={styles.carGhost}><x.Ic size={120} color={x.tint} strokeWidth={1.2} /></View>
              <View style={[styles.carIc, { backgroundColor: `${x.tint}22`, borderColor: `${x.tint}55` }]}><x.Ic size={28} color={x.tint} strokeWidth={2.1} /></View>
              <View style={{ flex: 1, gap: 4 }}>
                <Txt size={11} font="bold" color={x.tint} style={{ letterSpacing: 1 }}>{`${String(i + 1).padStart(2, '0')} / ${String(APPS.length).padStart(2, '0')}`}</Txt>
                <Txt size={18} font="head" numberOfLines={1}>{x.name}</Txt>
                <Txt size={12.5} color={colors.muted} lh={1.4} numberOfLines={2}>{E.appDesc[x.tab]}</Txt>
              </View>
              <View style={[styles.xGo, { backgroundColor: x.tint }]}><Icon name="chev" size={13} color="#0A0A0A" width={2.8} /></View>
            </Press>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function ExploreSheet({ onClose, onOpen, onSnack }: { onClose: () => void; onOpen: (t: Tab) => void; onSnack: (r: Recipe) => void }) {
  const HG = useHead();
  const [g, setG] = useState<GroupX>('workout');
  const group = GROUPS_X.find((x) => x.id === g)!;
  return (
    <Sheet onClose={onClose} title={E.explore}>
      {(close: () => void) => (
        <View style={{ gap: 16 }}>
          {/* Today's Log: Sleep, Calories and Steps; tap one to log */}
          <View style={{ gap: 10 }}>
            <GradText size={18} font="head" lead={content.logHead.split(' ')[0] + ' '} stops={HG}>{content.logHead.split(' ').slice(1).join(' ')}</GradText>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['sleep', 'food', 'steps'] as const).map((k2) => <LogChip key={k2} kind={k2} onPress={() => { close(); setTimeout(() => onOpen(k2), 280); }} />)}
            </View>
          </View>
          {/* All apps: a heading, then the four sections as small tiles; the open one fills with its colour */}
          <GradText size={18} font="head" lead={E.allApps.split(' ')[0] + ' '} stops={HG}>{E.allApps.split(' ').slice(1).join(' ')}</GradText>
          <View style={styles.xTabs}>
            {GROUPS_X.map((x) => {
              const on = x.id === g, L = GROUP_LOOK[x.id];
              return (
                <Press key={x.id} onPress={() => setG(x.id)} to={0.95} style={[styles.xTab, on ? { borderColor: `${L.tint}99`, boxShadow: `0px 10px 22px -12px ${L.tint}` } : null]} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={E.exploreGroups[x.id]}>
                  {on ? <Grad radius={18} stops={L.stops} x1={0} y1={0} x2={1} y2={1} /> : null}
                  <L.Ic size={19} color={on ? '#FFFFFF' : L.tint} strokeWidth={2.2} />
                  <Txt size={11.5} font="semibold" color={on ? '#FFFFFF' : 'rgba(235,235,245,0.7)'} numberOfLines={1} adjustsFontSizeToFit>{E.exploreGroups[x.id]}</Txt>
                </Press>
              );
            })}
          </View>
          <View style={{ gap: 10 }}>
            {APPS.filter((a) => group.tabs.includes(a.tab)).map((x) => (
              <Press key={x.tab} to={0.97} onPress={() => { close(); onOpen(x.tab); }} style={[styles.xCard, { borderColor: `${x.tint}33`, backgroundColor: `${x.tint}12` }]} accessibilityLabel={x.name}>
                <View style={[styles.xIc, { backgroundColor: `${x.tint}26`, borderColor: `${x.tint}55` }]}><x.Ic size={24} color={x.tint} strokeWidth={2.2} /></View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Txt size={16} font="semibold" numberOfLines={1}>{x.name}</Txt>
                  <Txt size={12.5} color={colors.muted} numberOfLines={2}>{E.appDesc[x.tab]}</Txt>
                </View>
                <View style={[styles.xGo, { backgroundColor: x.tint }]}><Icon name="chev" size={13} color="#0A0A0A" width={2.8} /></View>
              </Press>
            ))}
          </View>
          {g === 'nutrition' ? (<>
          {/* Nutrition only: quick snacks under the apps, cards that open the recipe */}
            <View style={{ gap: 10 }}>
            <Txt size={13} font="semibold" color={colors.muted}>{E.snacksHead}</Txt>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
              {SNACKS.map((r, i) => {
                const t = SNACK_TINTS[i % SNACK_TINTS.length];
                return (
                  <Press key={r.id} to={0.96} onPress={() => { close(); setTimeout(() => onSnack(r), 280); }} style={[styles.snack, { borderColor: `${t}40`, backgroundColor: `${t}12` }]} accessibilityLabel={r.name}>
                    <View style={styles.snackTop}>
                      <View style={[styles.snackIc, { backgroundColor: `${t}2A` }]}><Cookie size={16} color={t} strokeWidth={2.3} /></View>
                      <View style={styles.snackTime}><Txt size={10.5} font="semibold" color={colors.muted}>{timeOf(r)}</Txt></View>
                    </View>
                    <Txt size={14} font="semibold" lh={1.3} numberOfLines={2}>{r.name}</Txt>
                    <Txt size={11.5} color={t} font="semibold" numberOfLines={1}>{statOf(r)}</Txt>
                  </Press>
                );
              })}
            </ScrollView>
          </View>
          </>) : null}
        </View>
      )}
    </Sheet>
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
// An icon and colour picked from the habit's name; anything else gets a sparkle in the list colour.
const ICONS: [RegExp, Ico, string][] = [
  [/meditat|mindful|calm|pray/i, Flower2, '#34D399'],
  [/breath/i, Wind, '#5EEAD4'],
  [/work\s*out|exercis|gym|yoga|lift|train|push|squat|cardio/i, Dumbbell, '#8B5CF6'],
  [/water|drink|hydrat/i, Droplet, '#38BDF8'],
  [/read|book/i, BookOpen, '#FB923C'],
  [/sleep|bed|nap/i, Moon, '#22D3EE'],
  [/walk|step|run|jog/i, Footprints, '#34D399'],
  [/journal|write|diary|note/i, PenLine, '#F472B6'],
  [/fruit|veg|eat|meal|diet|food|cook/i, Apple, '#4ADE80'],
  [/stud|revis|learn|practice|exam|course/i, Brain, '#60A5FA'],
  [/phone|screen|social/i, Smartphone, '#F87171'],
  [/job|apply|career|network|work/i, Briefcase, '#A78BFA'],
  [/wake|morning|sun/i, Sun, '#FBBF24'],
];
const iconFor = (name: string, i: number): [Ico, string] => {
  const m = ICONS.find(([re]) => re.test(name));
  return m ? [m[1], m[2]] : [Sparkles, TINTS[i % TINTS.length]];
};

// The week grid: one row per Essential and habit, one round checkbox per day. Column headers are the
// day and date; today's column is lit. Future days can't be ticked yet.
type GridRow = { key: string; name: string; look: [Ico, string]; ess: boolean; on: (d: string) => boolean; tick: (d: string) => void; edit: () => void };
function WeekGrid({ days, rows }: { days: string[]; rows: GridRow[] }) {
  const k = today();
  return (
    <View style={styles.grid}>
      <Obsidian />
      <View style={styles.gridRow}>
        <Txt size={12} font="bold" color={colors.muted} style={[styles.gridName, { letterSpacing: 1.1 }]}>{content.parts.gridHead.toUpperCase()}</Txt>
        {days.map((d) => {
          const dt = parse(d), now = d === k;
          return (
            <View key={d} style={[styles.gridHead, now && styles.gridHeadNow]}>
              <Txt size={10} font="semibold" color={now ? '#0A0A0A' : 'rgba(235,235,245,0.55)'}>{WEEK[dt.getDay()].slice(0, 2)}</Txt>
              <Txt size={13} font="bold" color={now ? '#0A0A0A' : colors.fg}>{String(dt.getDate())}</Txt>
            </View>
          );
        })}
      </View>
      {rows.map((r, i) => {
        const [Ic, tint] = r.look;
        return (
          <View key={r.key} style={[styles.gridRow, styles.gridLine, i === 2 && styles.gridSplit]}>
            <Press onPress={r.edit} to={0.98} style={styles.gridName} accessibilityLabel={r.name}>
              <View style={[styles.gridIc, { backgroundColor: `${tint}22` }]}><Ic size={13} color={tint} strokeWidth={2.4} /></View>
              <Txt size={13} font="semibold" numberOfLines={1} style={{ flex: 1 }}>{r.name}</Txt>
            </Press>
            {days.map((d) => {
              const on = r.on(d), future = d > k;
              return (
                <Press key={d} onPress={future ? undefined : () => r.tick(d)} disabled={future} to={0.85} style={styles.gridCell} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: future }} accessibilityLabel={`${r.name} ${d}`}>
                  <View style={[styles.gridBox, on && styles.gridBoxOn, future && styles.gridBoxOff, d === k && !on && { borderColor: 'rgba(255,255,255,0.55)' }]}>
                    {on ? <Icon name="check" size={12} color="#FFFFFF" width={3.4} /> : null}
                  </View>
                </Press>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

// An Essential as a card, like a habit card: its icon, name, a line about today, and the round tick.
const ESS_LOOK: Record<EssKey, [Ico, string]> = { workout: [Dumbbell, '#FB923C'], meditate: [Flower2, '#A78BFA'] };
function EssCard({ id, done, onTick, onOpen }: { id: EssKey; done: boolean; onTick: () => void; onOpen: () => void }) {
  const obs = useObsidian();
  const [Ic, tint] = ESS_LOOK[id];
  const c = done ? GREEN : tint;
  return (
    // half-width tile: icon and tick on top, the name and a short line under them
    <View style={[styles.essCard, obs && styles.cardObs, done && styles.cardDone]}>
      {obs && !done ? <Obsidian /> : null}
      {done ? <View pointerEvents="none" style={styles.essBar} /> : null}
      {/* one line: icon, name, tick */}
      <Press onPress={onOpen} to={0.98} style={styles.essMain} accessibilityLabel={content.ess.start[id]}>
        <View style={[styles.essIc, { backgroundColor: `${c}24`, borderColor: `${c}40` }]}><Ic size={18} color={c} strokeWidth={2.3} /></View>
        <Txt size={15} font="semibold" numberOfLines={1} style={{ flex: 1 }}>{content.ess.names[id]}</Txt>
      </Press>
      <Check done={done} label={content.ess.names[id]} onPress={onTick} />
    </View>
  );
}

// A habit as a card: its icon in a tinted circle, the name and when, and a round tick on the right.
// Done: the card turns green with a green bar on its left edge.
export function HabitCard({ s, i, onTick, onEdit, late }: { s: ReturnType<typeof status>; i: number; onTick: () => void; onEdit: () => void; late?: boolean }) {
  const obs = useObsidian();
  const off = !s.due && !s.done;
  const run = streak(s.h);
  const sub = s.tag || s.when || repText(s.h.rep);
  const [Ic, tint] = iconFor(s.h.name, i);
  const c = s.done ? GREEN : tint;
  return (
    <View style={[styles.card, obs && styles.cardObs, s.done && styles.cardDone, off && { opacity: 0.6 }]}>
      {obs && !s.done ? <Obsidian /> : null}
      {s.done ? <View pointerEvents="none" style={styles.cardBar} /> : null}
      <Press onPress={onEdit} to={0.99} style={styles.cardMain} accessibilityLabel={E.edit(s.h.name)}>
        <View style={[styles.hIc, { backgroundColor: `${c}24`, borderColor: `${c}40` }]}><Ic size={18} color={c} strokeWidth={2.3} /></View>
        <View style={{ flex: 1, gap: 1 }}>
          <Txt size={15} font="semibold" numberOfLines={1}>{s.h.name}</Txt>
          <View style={styles.subRow}>
            {late ? <Txt size={12.5} font="bold" color="#F87171">{content.parts.overdue}</Txt> : null}
            <Txt size={13} color={late ? 'rgba(248,113,113,0.75)' : s.tag ? '#FBBF24' : 'rgba(235,235,245,0.62)'} numberOfLines={1} style={{ flexShrink: 1 }}>{late ? (s.h.time ? clock(s.h.time) : repText(s.h.rep)) : sub}</Txt>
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
function DayRow({ name, done, onPress }: { name: string; done: boolean; onPress?: () => void }) {
  if (onPress) return (
    // a row you can tick: Essentials in the day sheet
    <Press onPress={onPress} buzz to={0.98} style={styles.dayRow} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={name}>
      <View style={[styles.dot, done && styles.checkOn]}>{done ? <Icon name="check" size={12} color="#FFFFFF" width={3.2} /> : null}</View>
      <Txt size={14} font="medium" color={done ? colors.fg : colors.muted} style={{ flex: 1 }} numberOfLines={1}>{name}</Txt>
      <Txt size={12} font="semibold" color={done ? GREEN : colors.faint}>{done ? E.doneWord : E.notDone}</Txt>
    </Press>
  );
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
        <Icon name="check" size={14} color="#FFFFFF" width={3.4} />
      </Animated.View>
    </Press>
  );
}

// This week, compact and without a card: a one-line header (title, days with every habit done, the ring
// legend) and the day pills.
type WeekDay = { day: string; future: boolean; d: number; n: number; work: boolean; calm: boolean };
function WeekCard({ days, onDay }: { days: WeekDay[]; onDay: (d: string) => void }) {
  const HG = useHead(), obs = useObsidian();
  const k = today(), now = parse(k);
  return (
    <View style={[styles.weekCard, obs && styles.weekCardObs]}>
      {obs ? <><View pointerEvents="none" style={styles.obsBase} /><Obsidian /></> : <Grad radius={28} stops={['#1A1030', '#120A22', '#1C0F38']} x1={0} y1={0} x2={0.4} y2={1} />}
            <View style={styles.weekHead}>
        <CalendarDays size={17} color="#F5F5F7" strokeWidth={2} />
        <GradText size={15} font="semibold" lead={content.weekTitle.split(' ')[0] + ' '} stops={HG} style={{ flex: 1 }}>{content.weekTitle.split(' ').slice(1).join(' ')}</GradText>
        <Txt size={13.5} color="rgba(235,235,245,0.72)">{`${now.getDate()} ${MONTHS[now.getMonth()]}, ${WEEK[now.getDay()].slice(0, 3)}`}</Txt>
      </View>
      <View style={styles.week}>
        {days.map((x) => <Day key={x.day} day={x.day} isToday={x.day === k} future={x.future} d={x.d} n={x.n} work={x.work} calm={x.calm} onPress={() => onDay(x.day)} />)}
      </View>
      {/* what the rings mean: small badges under the days */}
      <View style={styles.legend}>
        {([[GREEN, E.legendHabits], [MARK.work, E.legendWork], [MARK.calm, E.legendCalm]] as const).map(([c, t]) => (
          <View key={t} style={styles.legendItem}>
            <View style={[styles.legendRing, { borderColor: c }]} />
            <Txt size={11} font="medium" color="rgba(245,245,247,0.88)">{t}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// One day of the week as a rounded pill: its name, its date and a ring that fills as the day's habits get
// done (green with a tick when all are done). Today has a brighter edge.
const MARK = { work: '#FB923C', calm: '#8B5CF6' };
function Day({ day, isToday, future, d, n, work, calm, onPress }: { day: string; isToday: boolean; future: boolean; d: number; n: number; work?: boolean; calm?: boolean; onPress: () => void }) {
  const obs = useObsidian();
  const pct = n ? Math.min(1, d / n) : 0;
  const date = parse(day);
  const base = isToday ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.09)';
  return (
    <Press onPress={onPress} disabled={future} to={0.94} style={[styles.day, isToday && (obs ? styles.dayNowObs : styles.dayNow), future && { opacity: 0.45 }]} accessibilityLabel={E.dayLabel(nice(day), d, n)}>
      <Txt size={10.5} font="medium" color={isToday ? (obs ? '#0A0A0A' : '#1A1033') : 'rgba(235,235,245,0.6)'}>{WEEK[date.getDay()].slice(0, 1)}</Txt>
      <Txt size={14} font="semibold" color={isToday ? (obs ? '#0A0A0A' : '#1A1033') : colors.fg}>{String(date.getDate())}</Txt>
      <Svg width={24} height={24} viewBox="0 0 36 36">
        <Circle cx={18} cy={18} r={15.5} stroke={base} strokeWidth={3.5} fill="none" />
        {pct > 0 ? <Circle cx={18} cy={18} r={15.5} stroke={GREEN} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeDasharray={`${pct * 97.4} 97.4`} transform="rotate(-90 18 18)" /> : null}
        <Circle cx={18} cy={18} r={10.5} stroke={work ? MARK.work : base} strokeWidth={3.5} fill="none" />
        <Circle cx={18} cy={18} r={5.5} stroke={calm ? MARK.calm : base} strokeWidth={3.5} fill="none" />
      </Svg>
    </Press>
  );
}

// The hero's light: a soft white glow from the top right on black, and a thin lit edge along the bottom.
// The hero's surface: black flowing into a deep, dark purple towards the bottom right, a soft violet haze in
// the top right, faint arcs and a thin violet light along the bottom edge.
function Glow({ height }: { height: number }) {
  const obs = useObsidian();
  const { width } = useWindowDimensions();
  const cx = width * 1.02, cy = -height * 0.08;
  if (obs) return (
    // Obsidian: pure black with one soft white sheen in the top left and a hairline along the bottom
    <Svg pointerEvents="none" width={width} height={height} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="obsSheen" cx="10%" cy="0%" r="75%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.08" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="obsEdge" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
          <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.22" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="#000000" />
      <Rect width={width} height={height} fill="url(#obsSheen)" />
    </Svg>
  );
  return (
    <Svg pointerEvents="none" width={width} height={height} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id="obs" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#000000" />
          <Stop offset="0.55" stopColor="#07040D" />
          <Stop offset="1" stopColor="#1A0B2E" />
        </LinearGradient>
        <RadialGradient id="g1" cx="88%" cy="8%" r="60%">
          <Stop offset="0" stopColor="#4C1D95" stopOpacity="0.38" />
          <Stop offset="1" stopColor="#4C1D95" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="g2" cx="0%" cy="100%" r="60%">
          <Stop offset="0" stopColor="#000000" stopOpacity="0.7" />
          <Stop offset="1" stopColor="#000000" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="heroEdge" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#A78BFA" stopOpacity="0" />
          <Stop offset="0.5" stopColor="#C4B5FD" stopOpacity="0.55" />
          <Stop offset="1" stopColor="#A78BFA" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#obs)" />
      <Rect width={width} height={height} fill="url(#g1)" />
      <Rect width={width} height={height} fill="url(#g2)" />
      {[0.32, 0.5, 0.68, 0.86].map((r, i) => (
        <Circle key={r} cx={cx} cy={cy} r={width * r} stroke="#C4B5FD" strokeOpacity={0.06 - i * 0.012} strokeWidth={1} fill="none" />
      ))}
      <Rect x={width * 0.15} y={height - 1.5} width={width * 0.7} height={1.5} fill="url(#heroEdge)" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  grid: { borderRadius: 22, overflow: 'hidden', paddingVertical: 6, backgroundColor: '#070708', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  gridRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, minHeight: 48 },
  gridLine: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)' },
  gridSplit: { borderTopColor: 'rgba(255,255,255,0.14)' },
  gridName: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 7, paddingRight: 4 },
  gridIc: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  gridHead: { width: 32, alignItems: 'center', paddingVertical: 5, borderRadius: 12 },
  gridHeadNow: { backgroundColor: '#F5F5F7' },
  gridCell: { width: 32, height: 44, alignItems: 'center', justifyContent: 'center' },
  gridBox: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.6, borderColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  gridBoxOn: { backgroundColor: GREEN, borderColor: GREEN },
  gridBoxOff: { borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.1)' },
  overdue: { height: 24, paddingHorizontal: 10, borderRadius: 99, justifyContent: 'center', backgroundColor: 'rgba(248,113,113,0.14)', borderWidth: 1, borderColor: 'rgba(248,113,113,0.4)' },
  routine: { gap: 8, padding: 8, paddingTop: 10, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.025)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  routineHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  routineIc: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  focusCard: { alignItems: 'center', gap: 10, paddingVertical: 24, paddingHorizontal: 16, borderRadius: 24, overflow: 'hidden', backgroundColor: '#070708', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  focusIc: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', borderWidth: 1, marginBottom: 4 },
  focusWhen: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 28, paddingHorizontal: 12, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.06)' },
  essCard: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 60, paddingLeft: 11, paddingRight: 12, borderRadius: 20, overflow: 'hidden', backgroundColor: '#100C1A', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  essMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 },
  essTop: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  essIc: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  essBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: GREEN },
  listPill: { position: 'absolute', top: 5, bottom: 5, left: 5, borderRadius: 99, backgroundColor: '#F5F5F7', boxShadow: '0px 6px 16px -8px rgba(255,255,255,0.45)' },
  listCount: { minWidth: 22, height: 20, paddingHorizontal: 6, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  weekCardObs: { backgroundColor: '#050506', borderColor: 'rgba(255,255,255,0.08)', boxShadow: 'none' },
  weekEdgeObs: { backgroundColor: 'rgba(255,255,255,0.35)', boxShadow: '0px 0px 12px 1px rgba(255,255,255,0.18)' },
  obsBase: { ...StyleSheet.absoluteFillObject, backgroundColor: '#060607' },
  dayNowObs: { backgroundColor: '#F5F5F7', boxShadow: '0px 6px 18px -8px rgba(255,255,255,0.5)' },
  cardObs: { backgroundColor: '#070708', borderColor: 'rgba(255,255,255,0.09)' },
  secHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  weekEdge: { position: 'absolute', left: '15%', right: '15%', bottom: 0, height: 1.5, backgroundColor: 'rgba(196,181,253,0.6)', boxShadow: '0px 0px 14px 2px rgba(167,139,250,0.5)' },
  cardMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  hIc: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  wrap: { flexGrow: 1, gap: 20, paddingHorizontal: 20 },
  hero: { marginHorizontal: -20, paddingHorizontal: 20, paddingBottom: 0, gap: 22, backgroundColor: '#000000' }, // no border or rounded edge: it runs straight into the habits below
  brandMark: { width: 11, height: 11, borderRadius: 3, overflow: 'hidden', transform: [{ rotate: '45deg' }] },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 36, marginBottom: 0 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF', boxShadow: '0px 0px 10px 2px rgba(255,255,255,0.5)' },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  datePill: { height: 28, paddingHorizontal: 12, borderRadius: 99, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 46, paddingHorizontal: 16, borderRadius: 99, backgroundColor: '#000000', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', boxShadow: '0px 8px 18px -10px rgba(0,0,0,0.9)' },
  head: { gap: 2 },
  section: { gap: 14 },
  go: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingLeft: 14, paddingRight: 10, borderRadius: 99, backgroundColor: '#F5F5F7' },
  week: { flexDirection: 'row', gap: 5 },
  day: { flex: 1, alignItems: 'center', gap: 3, paddingTop: 7, paddingBottom: 6, borderRadius: 99, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.035)' },
  dayNow: { backgroundColor: '#F4F1FF', borderColor: '#FFFFFF', boxShadow: '0px 0px 22px -4px rgba(196,181,253,0.65)' },
  weekHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 2 },
  sumHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sumIc: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(216,180,254,0.12)', marginRight: 2 },
  maintRow: { flexDirection: 'row', alignItems: 'center', height: 40, paddingHorizontal: 14, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.04)' },
  goalBox: { gap: 6, padding: 14, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  rings: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 4 },
  ring3: { flex: 1, alignItems: 'center', gap: 2 },
  ring3Box: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  today: { gap: 12, paddingHorizontal: 14, paddingVertical: 14, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  cardBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: GREEN },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 20, paddingHorizontal: 7, borderRadius: 99, backgroundColor: 'rgba(251,146,60,0.14)' },
  explore: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, paddingLeft: 6, paddingRight: 6, borderRadius: 99, overflow: 'hidden', backgroundColor: '#050506', borderWidth: 1, borderColor: 'rgba(255,255,255,0.55)', boxShadow: '0px 12px 28px -10px rgba(0,0,0,1), 0px 0px 18px -6px rgba(255,255,255,0.25)', zIndex: 5 },
  exploreObs: {},
  exploreLabel: { minWidth: 96, height: 20, overflow: 'hidden', justifyContent: 'center', marginLeft: 4 },
  exploreGo: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F5F7' },
  exploreIcons: { flexDirection: 'row' },
  exploreDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: -8, borderWidth: 2, borderColor: '#050506' },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  choiceIc: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  legendRing: { width: 9, height: 9, borderRadius: 5, borderWidth: 2 },
  marks: { flexDirection: 'row', gap: 3 },
  mark: { width: 6, height: 6, borderRadius: 3 },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendTick: { width: 11, height: 11, borderRadius: 6, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center' },
  lists: { flexDirection: 'row', padding: 5, height: 56, borderRadius: 99, backgroundColor: '#0C0C0E', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  listTab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 99 },
  listFill: { ...StyleSheet.absoluteFillObject, borderRadius: 99, backgroundColor: '#EDE9FE' },
  proBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 7, backgroundColor: 'rgba(245,192,74,0.14)', borderWidth: 1, borderColor: 'rgba(245,192,74,0.55)' },
  weekCard: { gap: 12, paddingHorizontal: 12, paddingVertical: 12, borderRadius: 20, overflow: 'hidden', backgroundColor: '#140C26', borderWidth: 1, borderColor: 'rgba(167,139,250,0.28)' },
  weekScore: { height: 24, paddingHorizontal: 10, borderRadius: 99, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  addFull: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 56, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(196,181,253,0.25)' },
  progChip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 12, borderRadius: 14, backgroundColor: 'rgba(34,197,94,0.1)', borderWidth: 1, borderColor: 'rgba(34,197,94,0.3)' },
  month: { gap: 12, padding: 14, borderRadius: 22, backgroundColor: '#0D0D10', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  monthHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mRow: { flexDirection: 'row', gap: 4 },
  mCell: { flex: 1, height: 16 },
  mBlock: { borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.06)' },
  mOn: { backgroundColor: GREEN },
  mNow: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.55)' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, paddingLeft: 11, paddingRight: 12, paddingVertical: 8, borderRadius: 20, overflow: 'hidden', backgroundColor: '#100C1A', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  cardDone: { backgroundColor: '#0B2416', borderColor: 'rgba(34,197,94,0.35)' },
  check: { width: 28, height: 28 },
  checkRing: { ...StyleSheet.absoluteFillObject, borderRadius: 14, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  checkOn: { backgroundColor: GREEN, borderColor: GREEN },
  checkFill: { ...StyleSheet.absoluteFillObject, borderRadius: 14, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 4px 12px -4px rgba(34,197,94,0.8)' },
  xTabs: { flexDirection: 'row', gap: 8 },
  xTab: { flex: 1, height: 64, gap: 5, paddingHorizontal: 4, borderRadius: 18, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#111116', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  xCard: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 84, padding: 14, borderRadius: 24, overflow: 'hidden', borderWidth: 1 },
  xIc: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  xGo: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  snack: { width: 156, padding: 12, gap: 8, borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  snackTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  snackIc: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  snackTime: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.06)' },
  carHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  carCard: { flexDirection: 'row', alignItems: 'center', gap: 14, height: 124, paddingHorizontal: 16, borderRadius: 26, borderWidth: 1, overflow: 'hidden', backgroundColor: '#0B0B0E' },
  carGhost: { position: 'absolute', right: -26, bottom: -34, opacity: 0.08 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  pageDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.18)' },
  emptyHero: { gap: 8 },
  emptyTag: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 10, height: 26, borderRadius: 99, backgroundColor: 'rgba(168,85,247,0.18)', borderWidth: 1, borderColor: 'rgba(216,180,254,0.3)', marginBottom: 4 },
  carIc: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gridCard: { width: '48%', flexGrow: 1, gap: 12, padding: 14, borderRadius: 22, backgroundColor: '#0D0D10', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  gridIc: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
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
