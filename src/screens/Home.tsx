// Home: a calm evening scene. A small eyebrow and a big serif greeting with a moon (or sun) over hills,
// then a stack of big glass cards, one per thing you can do. Each card has its own colour, a progress
// ring around a glowing icon, this week's days, two stats and a big button. Swipe for the next card.
import { ArrowRight, ArrowUpRight, BarChart3, Flower2, Menu as MenuIc, Timer, Layers, LayoutGrid, BookOpen, Briefcase, ChefHat, Dumbbell, Flame, ListTodo, Moon, Sprout, Sun, Sunrise, Sunset, Trophy } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Grad, Shine } from '../components/Grad';
import { GradText } from '../components/GradText';
import { Sheet } from '../components/Sheet';
import { Btn } from '../components/ui';
import { HabitSheet } from '../components/HabitSheet';
import { HomeHabits } from './Habits';
import { Habit } from '../constants/types';
import { TomatoIcon } from '../components/TomatoIcon';
import { QuickCalSheet } from '../components/food/QuickCalSheet';
import { fmtHM, SleepLogDialog, sleptMin } from './Sleep';
import { calmStreak } from './Meditate';
import { Txt } from '../components/Txt';
import { content } from '../constants/content';
import { RECIPES } from '../constants/recipes';
import { colors, th, VIOLET } from '../constants/theme';
import { addDays, fmtK, greeting, today, weekKeys, WEEK } from '../helpers/dates';
import { focusedToday } from '../helpers/focus';
import { balance } from '../helpers/food';
import { burnOn, liveNow, weekCount } from '../helpers/gym';
import { countsFor, dayCount, fin, isTask, status, streak } from '../helpers/habits';
import { useStore } from '../store';

const S = content.start;
export type StartAction = keyof typeof S.options;
type Option = Exclude<StartAction, 'track'>;
// tint: the light icon colour; hi → deep: the icon tile's gradient. Only the icon tile and small
// indicators use these; every card itself is the same deep purple glass.
type Opt = { id: Option; Ic: typeof Sprout; tint: string; hi: string; deep: string };

// Home's cards: Habits wide on top, Workout and Meditate side by side, then Pomodoro wide.
const OPTS: Opt[] = [
  { id: 'habit', Ic: Sprout, tint: '#4ADE80', hi: '#4ADE80', deep: '#15803D' }, // green
  { id: 'workout', Ic: Dumbbell, tint: '#FDE68A', hi: '#FB923C', deep: '#C2410C' }, // orange
  { id: 'meditate', Ic: Flower2, tint: '#C7D2FE', hi: '#818CF8', deep: '#3730A3' }, // indigo
  { id: 'pomodoro', Ic: TomatoIcon as unknown as typeof Sprout, tint: '#FCA5A5', hi: '#EF4444', deep: '#991B1B' }, // tomato red
];
const SILVER = '#C0C0C0';
// The greeting's colours: golden by day, amber at sunset, silver-to-graphite at night.
const GREET: Record<'morning' | 'afternoon' | 'evening' | 'night', { ic: string; stops: string[] }> = {
  morning: { ic: '#F5C04A', stops: ['#FDE68A', '#F5C04A', '#C98A1E'] },
  afternoon: { ic: '#F5C04A', stops: ['#FDE68A', '#F5C04A', '#C98A1E'] },
  evening: { ic: '#F59E0B', stops: ['#FDE68A', '#F59E0B', '#E06A2C'] },
  night: { ic: '#C9CDD6', stops: ['#F1F2F5', '#A3A8B4', '#5B606B'] },
};
const WHITE = '#F5F5F5';

export function HomeScreen({ onGo, onMenu, onRecipes, onAddHabit, top, bottom }: { onGo: (a: StartAction) => void; onMenu: () => void; onRecipes: () => void; onAddHabit: () => void; top: number; bottom: number }) {
  const [sheet, setSheet] = useState<'' | 'sleep' | 'cal' | 'workout' | 'meditate'>('');
  const st = useStore();
  const tk = today();
  const lastSleep = st.sleep[tk] || st.sleep[addDays(tk, -1)];
  const slept = lastSleep ? sleptMin(lastSleep.bed, lastSleep.wake) : 0;
  const eatenK = balance(st.food, st.gym, st.profile, tk).eaten;
  const { habits, prefs, setPrefs } = useStore();
  const view = prefs.homeView || 'stack';
  const setView = (v: 'stack' | 'grid') => { if (v !== view) setPrefs((p) => { p.homeView = v; }); };
  const hasHabits = habits.habits.some((h) => !isTask(h));
  const idOf = (o: Option): StartAction => (o === 'habit' && hasHabits ? 'track' : o);
  const intro = useRef(new Animated.Value(0)).current;
  const g = greeting();
  useEffect(() => {
    Animated.timing(intro, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [intro]);
  const rise = (from: number) => ({ opacity: intro, transform: [{ translateY: intro.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] });

  // The four built-in habits. Done when marked, or when the thing itself was logged today.
  const marked = prefs.done?.[tk] || [];
  const isDone = (id: string) => marked.includes(id) || (id === 'meditate' && !!st.calm[tk]?.min) || (id === 'sleep' && !!st.sleep[tk]) || (id === 'calories' && eatenK > 0);
  const mark = (id: string) => setPrefs((p) => {
    const d = (p.done = p.done || {});
    const l = d[tk] || [];
    d[tk] = l.includes(id) ? l.filter((x) => x !== id) : [...l, id];
    Object.keys(d).sort().slice(0, -60).forEach((k) => delete d[k]);
  });
  const BUILT = [
    { id: 'workout', Ic: Dumbbell, c: '#FB923C', label: content.home.bWorkout, sub: '' },
    { id: 'meditate', Ic: Flower2, c: '#818CF8', label: content.home.bMeditate, sub: st.calm[tk]?.min ? `${st.calm[tk].min} min` : '' },
    { id: 'calories', Ic: Flame, c: '#FBBF24', label: content.home.bCalories, sub: eatenK ? `${fmtK(eatenK)} kcal` : '' },
    { id: 'sleep', Ic: Moon, c: '#22D3EE', label: content.home.bSleep, sub: slept ? fmtHM(slept) : '' },
  ] as const;
  const mine = habits.habits.some((h) => !isTask(h));
  const [editing, setEditing] = useState<Habit | null>(null);
  const myStat = habits.habits.filter((h) => !isTask(h)).map((h) => status(habits, h)).filter((x) => x.due || x.done);
  const doneN = BUILT.filter((b) => isDone(b.id)).length + myStat.filter((x) => x.done).length;
  const totalN = BUILT.length + myStat.length;
  const open = (id: string) => setSheet(id === 'calories' ? 'cal' : id === 'sleep' ? 'sleep' : (id as 'workout' | 'meditate'));
  const word = content.greet[g].split(' ');

  return (
    <View style={{ flex: 1 }}>
      <Atmos />
      <Scene time={g} top={top} />
      <Press onPress={onMenu} to={0.9} style={[styles.menuBtn, { top: top - 30, right: 20 }]} accessibilityLabel={S.settingsBtn}>
        <MenuIc size={20} color={colors.fg} strokeWidth={2.2} />
      </Press>
      <ScrollView contentContainerStyle={[styles.wrap, styles.centre, { paddingTop: top + 20, paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.hello, rise(12)]}>
          <Txt size={12.5} font="bold" spacing={0.4} color={colors.muted}>{S.brand}</Txt>
          <View style={styles.heyRow}>
            <Txt size={38} font="head" spacing={-0.02} lh={1.2}>{word[0] + ' '}</Txt>
            <GradText size={38} font="head" spacing={-0.02} lh={1.2} stops={GREET[g].stops}>{word.slice(1).join(' ')}</GradText>
          </View>
          <Txt size={15} color="#8E8E93" center>{S.ask}</Txt>
        </Animated.View>
        {/* how today is going, across the essentials and your own habits */}
        <Animated.View style={[styles.prog, rise(16)]}>
          <View style={styles.progHead}>
            <Txt size={13} font="bold">{content.home.progress(doneN, totalN)}</Txt>
            <Txt size={13} font="display" color="#C084FC">{`${Math.round((doneN / Math.max(1, totalN)) * 100)}%`}</Txt>
          </View>
          <View style={styles.progTrack}><View style={[styles.progFill, { width: `${(doneN / Math.max(1, totalN)) * 100}%` }]}><Grad radius={99} stops={VIOLET} /></View></View>
        </Animated.View>
        <Animated.View style={[styles.sect, rise(18)]}><Txt size={12} font="bold" spacing={0.14} color={colors.muted}>{content.home.coreHead.toUpperCase()}</Txt></Animated.View>
        <Animated.View style={[styles.built, rise(20)]}>
          {BUILT.map((b) => {
            const done = isDone(b.id);
            return (
              <Press key={b.id} to={0.94} onPress={() => open(b.id)} style={[styles.bTile, done && styles.bDone]} accessibilityLabel={`${b.label}${done ? ', done' : ''}`}>
                <View style={styles.bNum}><Txt size={10.5} font="bold" color="#FFFFFF">{String(BUILT.indexOf(b) + 1)}</Txt></View>
                <View style={[styles.bIc, { boxShadow: `0px 0px 16px 0px ${b.c}33` }]}><b.Ic size={22} color={b.c} strokeWidth={2.1} /></View>
                <Txt size={12.5} font="bold" center numberOfLines={2} lh={1.2}>{b.label}</Txt>
                <Txt size={11} color={done ? '#4ADE80' : colors.muted} center numberOfLines={1}>{b.sub || (done ? content.home.done : content.home.todo)}</Txt>
                {done ? <View style={styles.bTick}><Icon name="check" size={10} color="#FFFFFF" width={3.4} /></View> : null}
              </Press>
            );
          })}
        </Animated.View>
        {mine ? (
          <Animated.View style={[{ gap: 10 }, rise(26)]}>
            <Txt size={12} font="bold" spacing={0.14} color={colors.muted}>{content.home.mineHead.toUpperCase()}</Txt>
            <HomeHabits start={BUILT.length} onEdit={setEditing} />
          </Animated.View>
        ) : (
          <Animated.View style={rise(26)}>
            <Press to={0.95} onPress={onAddHabit} style={styles.addHabit} accessibilityLabel={content.home.addHabit}>
              <Grad radius={99} stops={VIOLET} />
              <Shine radius={99} alpha={0.4} />
              <Icon name="plus" size={16} color="#FFFFFF" width={2.8} />
              <Txt size={15} font="bold" color="#FFFFFF">{content.home.addHabit}</Txt>
            </Press>
          </Animated.View>
        )}
      </ScrollView>
      {editing ? <HabitSheet key={editing.id} habit={editing} task={false} onClose={() => setEditing(null)} /> : null}
      {sheet === 'sleep' ? <SleepLogDialog onClose={() => setSheet('')} /> : null}
      {sheet === 'cal' ? <QuickCalSheet onClose={() => setSheet('')} onRecipes={onRecipes} /> : null}
      {sheet === 'workout' || sheet === 'meditate' ? (
        <Sheet onClose={() => setSheet('')} eyebrow={content.home.today} title={sheet === 'workout' ? content.home.bWorkout : content.home.bMeditate} footer={(close) => (
          <View style={{ gap: 10 }}>
            <Btn label={sheet === 'workout' ? content.home.startWorkout : content.home.startMeditate} icon="play" onPress={() => { const a = sheet; close(); setTimeout(() => onGo(a), 260); }} />
            <Btn label={marked.includes(sheet) ? content.home.unmark : content.home.markDone} kind="ghost" icon="check" onPress={() => { mark(sheet); close(); }} />
          </View>
        )}>
          <Txt size={14.5} color={colors.muted}>{sheet === 'workout' ? content.home.workoutText : content.home.meditateText}</Txt>
        </Sheet>
      ) : null}
    </View>
  );
}

// Soft indigo-purple light behind the whole screen, kept dim so the cards stay in front.
function Atmos() {
  const { width: w, height: h } = useWindowDimensions();
  return (
    <Svg pointerEvents="none" width={w} height={h} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id="atBase" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000000" />
          <Stop offset="0.45" stopColor="#000000" />
          <Stop offset="1" stopColor="#000000" />
        </LinearGradient>
      </Defs>
      <Rect width={w} height={h} fill="url(#atBase)" />
    </Svg>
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

// week: Mon–Sun ticks (habits, workout). bars: a small weekly chart with a caption (to-dos, calories, sleep, focus).
type CardData = { badge: string; pct: number; line: string; week: (boolean | null)[]; bars?: { vals: number[]; caption: string }; stats: [typeof Flame, string, string][]; cta: string };

function useCard(opt: Opt): CardData {
  const { habits, focus, food, gym, profile, recipes, desk, sleep, calm } = useStore();
  const C = S.cards, k = today(), wk = weekKeys();
  const future = (d: string) => d > k;
  const none = wk.map(() => null);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  switch (opt.id) {
    case 'habit': {
      const { d, n } = dayCount(habits);
      const full = (day: string) => { const c = countsFor(habits, day); return c.n > 0 && c.d >= c.n; };
      let cur = 0; let day = full(k) ? k : addDays(k, -1);
      while (cur < 365 && full(day)) { cur++; day = addDays(day, -1); }
      const best = Math.max(cur, ...habits.habits.filter((h) => !isTask(h)).map((h) => streak(h)), 0);
      return { badge: n ? `${d}/${n} done` : C.noHabits, pct: n ? d / n : 0, line: C.habitsTag, week: wk.map((x) => (future(x) ? null : full(x))), stats: [[Flame, C.days(cur), C.curStreak], [Trophy, C.days(best), C.bestStreak]], cta: C.cta.habit };
    }
    case 'todo': {
      const all = habits.habits.filter(isTask).map((h) => status(habits, h)).filter((x) => x.due || x.done);
      const left = all.filter((x) => !x.done).length, done = all.length - left;
      const up = habits.habits.filter((h) => isTask(h) && h.next > k).length;
      return { badge: C.leftBadge(left), pct: all.length ? done / all.length : 0, line: C.todoTag, week: none, bars: (() => { const v = wk.map((x) => habits.habits.filter((h) => isTask(h) && fin(h, x)).length); return { vals: v, caption: C.tasksWeek(sum(v)) }; })(), stats: [[ListTodo, String(done), C.doneToday], [BarChart3, String(up), C.upcoming]], cta: C.cta.todo };
    }
    case 'study':
    case 'work': {
      const fo = focusedToday(focus);
      const why = ((opt.id === 'study' ? desk.studyFor : desk.workFor) || '').trim();
      return { badge: `${fo.min} min today`, pct: Math.min(1, fo.min / 120), line: why ? (opt.id === 'study' ? C.studyFor(why) : C.workOn(why)) : opt.id === 'study' ? C.studyTag : C.workTag, week: none, bars: (() => { const v = wk.map((x) => (x === k ? fo.n : focus.hist?.[x]?.n || 0)); return { vals: v, caption: C.sessionsWeek(sum(v)) }; })(), stats: [[Flame, String(fo.n), C.sessions], [BarChart3, `${fo.min}m`, C.focused]], cta: C.cta[opt.id] };
    }
    case 'workout': {
      const wc = weekCount(gym);
      return { badge: liveNow(gym) ? C.inProgress : `${wc} this week`, pct: Math.min(1, wc / 5), line: C.workoutTag, week: wk.map((x) => (future(x) ? null : gym.hist.some((h) => h.d === x))), stats: [[Flame, `${fmtK(burnOn(gym))}`, C.kcalToday], [Trophy, String(gym.hist.length), C.total]], cta: liveNow(gym) ? C.cta.resume : C.cta.workout };
    }
    case 'sleep': {
      const l = sleep[k] || sleep[addDays(k, -1)];
      const lm = l ? sleptMin(l.bed, l.wake) : 0;
      const mins = wk.map((x) => (sleep[x] ? sleptMin(sleep[x].bed, sleep[x].wake) : 0)).filter(Boolean);
      const avg = mins.length ? Math.round(mins.reduce((a, b) => a + b, 0) / mins.length) : 0;
      return { badge: l ? fmtHM(lm) : C.noSleep, pct: Math.min(1, lm / 480), line: C.sleepTag, week: none, bars: { vals: wk.map((x) => (sleep[x] ? sleptMin(sleep[x].bed, sleep[x].wake) : 0)), caption: avg ? C.sleepAvg(fmtHM(avg)) : C.sleepNoWeek }, stats: [[Moon, avg ? fmtHM(avg) : '—', C.avg], [Trophy, mins.length ? fmtHM(Math.max(...mins)) : '—', C.bestNight]], cta: C.cta.sleep };
    }
    case 'pomodoro': {
      const fo = focusedToday(focus);
      return { badge: `${fo.min} min today`, pct: Math.min(1, fo.min / 120), line: C.pomodoroTag, week: wk.map((x) => (future(x) ? null : (x === k ? fo.n : focus.hist?.[x]?.n || 0) > 0)), stats: [[Flame, String(fo.n), C.sessions], [BarChart3, `${fo.min}m`, C.focused]], cta: C.cta.pomodoro };
    }
    case 'meditate': {
      const m = calm[k]?.min || 0, run = calmStreak(calm);
      return { badge: `${m} ${C.calmToday}`, pct: Math.min(1, m / 10), line: C.meditateTag, week: wk.map((x) => (future(x) ? null : !!calm[x]?.min)), stats: [[Flame, String(run), C.calmStreak], [Trophy, `${m}`, C.calmToday]], cta: C.cta.meditate };
    }
    case 'calories': {
      const b = balance(food, gym, profile, k), left = b.out - b.eaten;
      return { badge: `${fmtK(b.eaten)} kcal`, pct: b.out ? Math.min(1, b.eaten / b.out) : 0, line: C.caloriesTag, week: none, stats: [[Flame, fmtK(Math.abs(left)), left >= 0 ? C.left : C.over], [BarChart3, fmtK(b.out), C.target]], cta: C.cta.calories };
    }
    default: {
      const all = [...recipes.add, ...RECIPES.filter((r) => !recipes.del.includes(r.id))];
      return { badge: `${all.length} recipes`, pct: 1, line: C.cookLine, week: wk.map(() => null), stats: [[Sprout, String(all.filter((r) => r.type === 'veg').length), C.veg], [Flame, String(all.filter((r) => r.type !== 'veg').length), C.nonveg]], cta: C.cta.cook };
    }
  }
}

const TILT = [0, 0.35, 0.7, 1.05, 1.4, 1.75, 2.1]; // degrees, front to back

// Stacked cards on a native horizontal scroll: the front card fills the width and the next ones sit
// behind it, edges peeking out on the right; each card's place follows the scroll on the UI thread.
function Deck({ opts, onOpen }: { opts: Opt[]; onOpen: (o: Opt) => void }) {
  const { width } = useWindowDimensions();
  // Seven layers: the front card and six behind it, each 6px right, 4.5px down and a little more tilted.
  const PEEK = 6, DEPTH = 6, DROP = 4.5;
  const W = Math.min(width, 560) - 40 - PEEK * DEPTH;
  const H = Math.round(Math.min(500, W * 1.38));
  const GAP = 14, I = W + GAP;
  const x = useRef(new Animated.Value(0)).current;
  const n = opts.length;
  return (
    <View style={{ gap: 18 }}>
      <Animated.ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={I}
        decelerationRate="fast"
        disableIntervalMomentum
        style={[styles.deck, { marginVertical: -18 }]}
        contentContainerStyle={{ paddingLeft: 20, paddingRight: width - 20 - W, gap: GAP, paddingTop: 24, paddingBottom: 34 + DROP * DEPTH }}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: true })}
      >
        {opts.map((o, i) => {
          const tx = x.interpolate({ inputRange: [(i - 1) * I, i * I], outputRange: [-(I - PEEK), 0], extrapolateLeft: 'extend', extrapolateRight: 'clamp' });
          // Depth behind the front card: 0 in front, up to DEPTH behind.
          // Depth behind the front card: 0 in front, up to DEPTH behind. dIn maps depth 6..0 to the scroll.
          const dIn = Array.from({ length: DEPTH + 1 }, (_, k) => (i - DEPTH + k) * I);
          const byDepth = (vals: number[]) => x.interpolate({ inputRange: dIn, outputRange: [...vals].reverse(), extrapolate: 'clamp' });
          const lvl = (out: [number, number]) => x.interpolate({ inputRange: [(i - DEPTH) * I, i * I], outputRange: out, extrapolate: 'clamp' });
          const shown = x.interpolate({ inputRange: [(i - DEPTH - 1) * I, (i - DEPTH) * I], outputRange: [0, 1], extrapolate: 'clamp' });
          const fade = byDepth([1, 0.97, 0.93, 0.89, 0.85, 0.8, 0.75]);
          return (
            <Animated.View key={o.id} style={[styles.slot, { width: W, height: H, zIndex: n - i, elevation: n - i, opacity: Animated.multiply(shown, fade), transform: [{ translateX: tx }, { translateY: lvl([DROP * DEPTH, 0]) }, { rotate: x.interpolate({ inputRange: dIn, outputRange: TILT.map((t) => `${t}deg`).reverse(), extrapolate: 'clamp' }) }] }]}>
              <BigCard opt={o} w={W} onOpen={() => onOpen(o)} />
              {/* rear cards get darker the further back they sit */}
              <Animated.View pointerEvents="none" style={[styles.shade, { opacity: byDepth([0, 0.28, 0.36, 0.44, 0.5, 0.56, 0.62]) }]} />
              {/* the edge colour belongs to the position in the stack: one ring per depth, shown at that depth */}
              {/* each card's edge is its own colour, brightest at the front */}
              <Animated.View pointerEvents="none" style={[styles.edge, { borderColor: '#FFFFFF', opacity: byDepth([0.2, 0.15, 0.13, 0.11, 0.1, 0.09, 0.08]) }]} />
            </Animated.View>
          );
        })}
      </Animated.ScrollView>
    </View>
  );
}


// The other home layout: the first card wide, the rest in two columns (a lone last card goes wide too). Each comes in with a short rise.
function Grid({ opts, onOpen }: { opts: Opt[]; onOpen: (o: Opt) => void }) {
  return (
    <View style={styles.grid}>
      {opts.map((o, i) => <GridCard key={o.id} opt={o} i={i} wide={i === 0 || (i === opts.length - 1 && (opts.length - 1) % 2 === 1)} onOpen={() => onOpen(o)} />)}
    </View>
  );
}

const GridCard = React.memo(function GridCard({ opt, i, wide, onOpen }: { opt: Opt; i: number; wide: boolean; onOpen: () => void }) {
  const d = useCard(opt);
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(t, { toValue: 1, duration: 420, delay: 60 * i, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [t, i]);
  const anim = { opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] };
  const pct = Math.max(0.04, Math.min(1, d.pct || 0));
  const tile = (
    <View style={[styles.gTile, { boxShadow: `0px 0px 18px 0px ${opt.hi}33` }]}>
      <opt.Ic size={22} color={opt.hi} strokeWidth={2.1} />
    </View>
  );
  const bar = (
    <View style={styles.gTrack}><View style={[styles.gFill, { width: `${pct * 100}%`, backgroundColor: opt.hi }]} /></View>
  );
  return (
    <Animated.View style={[wide ? styles.gWideWrap : styles.gHalfWrap, anim]}>
      <Press onPress={onOpen} to={0.97} style={[styles.gCard, wide && styles.gWide]} accessibilityLabel={`${S.options[opt.id]}, ${d.badge}`}>
        <Svg pointerEvents="none" style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id={`g${opt.id}`} x1="0" y1="0" x2="0.6" y2="1">
              <Stop offset="0" stopColor="#141416" />
              <Stop offset="0.55" stopColor="#08080A" />
              <Stop offset="1" stopColor="#000000" />
            </LinearGradient>
            <RadialGradient id={`gh${opt.id}`} cx="100%" cy="0%" r="80%">
              <Stop offset="0" stopColor={opt.hi} stopOpacity="0.14" />
              <Stop offset="1" stopColor={opt.hi} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="100" height="100" fill={`url(#g${opt.id})`} />
          <Rect width="100" height="100" fill={`url(#gh${opt.id})`} />
        </Svg>
        {wide ? (
          <>
            <View style={styles.gRow}>
              {tile}
              <View style={{ flex: 1, gap: 2 }}>
                <Txt size={20} font="head" numberOfLines={1}>{S.options[opt.id]}</Txt>
                <Txt size={13} color={colors.muted} numberOfLines={1}>{d.line}</Txt>
              </View>
              <View style={styles.gGo}><ArrowUpRight size={18} color="#000000" strokeWidth={2.4} /></View>
            </View>
            <View style={styles.gRow}>
              <Txt size={13} font="bold" style={{ flexShrink: 0 }}>{d.badge}</Txt>
              <View style={{ flex: 1 }}>{bar}</View>
            </View>
          </>
        ) : (
          <>
            <View style={styles.gTop}>
              {tile}
              <ArrowUpRight size={18} color={colors.muted} strokeWidth={2.2} />
            </View>
            <View style={{ gap: 3 }}>
              <Txt size={17} font="head" numberOfLines={1}>{S.options[opt.id]}</Txt>
              <Txt size={12.5} color={colors.muted} numberOfLines={2}>{d.line}</Txt>
            </View>
            <View style={{ gap: 7 }}>
              <Txt size={12.5} font="bold" numberOfLines={1}>{d.badge}</Txt>
              {bar}
            </View>
          </>
        )}
      </Press>
    </Animated.View>
  );
});

const BigCard = React.memo(function BigCard({ opt, w, onOpen }: { opt: Opt; w: number; onOpen: () => void }) {
  const d = useCard(opt);
  const ring = Math.round(Math.min(170, w * 0.48)), tile = Math.round(ring * 0.66);
  // The icon floats gently up and down.
  const float = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(float, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(float, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [float]);
  const showWeek = d.week.some((x) => x !== null);
  return (
    <View style={styles.big}>
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          {/* deep purple glass, the same on every card: plum at the top into midnight purple */}
          <LinearGradient id={`base${opt.id}`} x1="0.1" y1="0" x2="0.55" y2="1">
            <Stop offset="0" stopColor="#0A0A0A" stopOpacity="1" />
            <Stop offset="0.4" stopColor="#030303" stopOpacity="1" />
            <Stop offset="1" stopColor="#000000" stopOpacity="1" />
          </LinearGradient>
          <RadialGradient id={`tl${opt.id}`} cx="8%" cy="4%" r="55%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.06" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id={`bot${opt.id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.82" stopColor="#8B5CF6" stopOpacity="0" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0.03" />
          </LinearGradient>
          <LinearGradient id={`sheen${opt.id}`} x1="0" y1="0" x2="0.8" y2="0.7">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.035" />
            <Stop offset="0.3" stopColor="#FFFFFF" stopOpacity="0.025" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </LinearGradient>
          <RadialGradient id={`glow${opt.id}`} cx="50%" cy="30%" r="55%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.04" />
            <Stop offset="1" stopColor="#A78BFA" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100" height="100" fill={`url(#base${opt.id})`} />
        <Rect width="100" height="100" fill={`url(#glow${opt.id})`} />
        <Rect width="100" height="100" fill={`url(#sheen${opt.id})`} />
        <Rect width="100" height="100" fill={`url(#tl${opt.id})`} />
        <Rect width="100" height="100" fill={`url(#bot${opt.id})`} />
        <Path d="M0 88 C 20 80, 38 84, 55 88 S 85 94, 100 84 L 100 100 L 0 100 Z" fill="#FFFFFF" opacity={0.025} />
        <Path d="M0 93 C 25 86, 50 96, 72 91 S 92 88, 100 92 L 100 100 L 0 100 Z" fill="#000000" opacity={0.35} />
      </Svg>
      <View style={styles.cardTop}>
        <View style={styles.badge}>
          <opt.Ic size={17} color={opt.hi} strokeWidth={2.4} />
          <Txt size={15} font="bold">{d.badge}</Txt>
        </View>
      </View>
      <Press onPress={onOpen} to={0.97} style={[styles.ringWrap, { width: ring, height: ring * 0.86 }]} accessibilityLabel={S.options[opt.id]}>
        <Animated.View style={[{ transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [5, -7] }) }, { rotate: float.interpolate({ inputRange: [0, 1], outputRange: ['-2deg', '2deg'] }) }] }, { width: tile, height: tile, borderRadius: tile * 0.3, boxShadow: `0px 0px 26px 0px ${opt.hi}26` }]}>
          <View style={[styles.tile, { borderRadius: tile * 0.3, borderColor: 'rgba(255,255,255,0.14)' }]}>
            <Svg pointerEvents="none" style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
              <Defs>
                <LinearGradient id={`tile${opt.id}`} x1="0.15" y1="0" x2="0.85" y2="1">
                  <Stop offset="0" stopColor="#1A1A1A" stopOpacity="1" />
                  <Stop offset="0.5" stopColor="#0A0A0A" stopOpacity="1" />
                  <Stop offset="1" stopColor="#000000" stopOpacity="1" />
                </LinearGradient>
                <LinearGradient id={`tileHi${opt.id}`} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.08" />
                  <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0" />
                </LinearGradient>
              </Defs>
              <Rect width="100" height="100" fill={`url(#tile${opt.id})`} />
              <Rect width="100" height="100" fill={`url(#tileHi${opt.id})`} />
            </Svg>
            <opt.Ic size={tile * 0.48} color={opt.hi} strokeWidth={2.1} />
          </View>
        </Animated.View>
      </Press>
      <View style={{ gap: 4 }}>
        <Txt size={34} font="head" lh={1.2} numberOfLines={1} adjustsFontSizeToFit>{S.options[opt.id]}</Txt>
        <Txt size={15} color="rgba(255,255,255,0.72)" numberOfLines={1}>{d.line}</Txt>
      </View>
      {showWeek ? (
        <View style={styles.week}>
          {d.week.map((v, i) => {
            const isToday = weekKeys()[i] === today();
            return (
              <View key={i} style={styles.day}>
                <View style={[styles.dayDot, v && { backgroundColor: WHITE, borderColor: WHITE, boxShadow: '0px 0px 10px 0px rgba(255,255,255,0.25)' }, isToday && !v && { borderColor: WHITE, borderWidth: 2 }]}>
                  {v ? <Icon name="check" size={14} color="#0A0A0A" width={3} /> : null}
                </View>
                <Txt size={12.5} font={isToday ? 'bold' : 'medium'} color={isToday ? colors.fg : colors.muted}>{WEEK[(i + 1) % 7]}</Txt>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={styles.pills}>
          {(() => {
            const one = d.bars ? { Ic: BarChart3, text: d.bars.caption } : { Ic: d.stats[0][0], text: `${d.stats[0][1]} ${d.stats[0][2]}` };
            return (
              <View style={[styles.pill, { borderColor: 'rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.04)' }]}>
                <one.Ic size={14} color={opt.hi} strokeWidth={2.4} />
                <Txt size={12.5} font="semibold" color="rgba(255,255,255,0.85)" numberOfLines={1}>{one.text}</Txt>
              </View>
            );
          })()}
        </View>
      )}
      <Press onPress={onOpen} to={0.96} style={styles.cta} accessibilityLabel={d.cta}>
        {/* the same violet gradient and shine as the add button in the nav */}
        <Grad radius={99} />
        <Shine radius={99} alpha={0.5} />
        <opt.Ic size={19} color={colors.onAccent} strokeWidth={2.4} />
        <Txt size={16.5} font="bold" color={colors.onAccent}>{d.cta}</Txt>
        <ArrowRight size={20} color={colors.onAccent} strokeWidth={2.4} />
      </Press>
    </View>
  );
});

const styles = StyleSheet.create({
  centre: { flexGrow: 1, justifyContent: 'center' },
  hello: { alignItems: 'center', gap: 6 },
  built: { flexDirection: 'row', gap: 8 },
  bTile: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 14, paddingHorizontal: 4, borderRadius: 20, backgroundColor: 'rgba(11,11,13,0.92)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  bIc: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', marginBottom: 2 },
  bTick: { position: 'absolute', top: 8, right: 8, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: '#22C55E', boxShadow: '0px 0px 8px 0px rgba(34,197,94,0.6)' },
  bDone: { borderColor: 'rgba(34,197,94,0.55)' },
  prog: { gap: 8 },
  progHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  progTrack: { height: 8, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  progFill: { height: 8, borderRadius: 99, overflow: 'hidden' },
  sect: { marginBottom: -16 },
  addHabit: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, height: 50, paddingHorizontal: 26, borderRadius: 99, overflow: 'hidden', boxShadow: '0px 0px 26px 0px rgba(124,58,237,0.5)' },
  bNum: { position: 'absolute', top: 8, left: 8, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: '#7C3AED' },
  menuBtn: { position: 'absolute', right: 0, zIndex: 5, width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  quick: { flexDirection: 'row', gap: 10 },
  qChip: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, height: 50, borderRadius: 99, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  qIc: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  viewRow: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: -8 },
  toggle: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  toggleBtn: { width: 38, height: 32, borderRadius: 99, alignItems: 'center', justifyContent: 'center' },
  toggleOn: { backgroundColor: '#F5F5F7', boxShadow: '0px 4px 12px -4px rgba(255,255,255,0.35)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  gWideWrap: { width: '100%' },
  gHalfWrap: { width: '48.2%' },
  gCard: { minHeight: 172, padding: 14, gap: 12, justifyContent: 'space-between', borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: '#000000' },
  gWide: { minHeight: 0, gap: 16, padding: 16 },
  gRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  gTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  gTile: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0A0A0B', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  gGo: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F5F7' },
  gTrack: { height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  gFill: { height: 5, borderRadius: 3 },
  heyRow: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexGrow: 1, gap: 28, paddingHorizontal: 20 },
  head: { gap: 6 },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  deck: { marginHorizontal: -20 },
  slot: { borderRadius: 38, boxShadow: '0px 12px 24px -14px rgba(0,0,0,0.9)' },
  shade: { ...StyleSheet.absoluteFillObject, borderRadius: 38, backgroundColor: '#000000' },
  edge: { ...StyleSheet.absoluteFillObject, borderRadius: 38, borderWidth: 1.5 },
  big: { flex: 1, padding: 18, gap: 10, borderRadius: 38, overflow: 'hidden', borderWidth: 0, backgroundColor: '#000000', justifyContent: 'space-between' },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 42, paddingHorizontal: 16, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  square: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  ringWrap: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  tile: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1.2, overflow: 'hidden' },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 12, borderRadius: 99, borderWidth: 1, maxWidth: '100%' },
  bars: { flexDirection: 'row', gap: 8, height: 64 },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barTrack: { flex: 1, width: '100%', justifyContent: 'flex-end', borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.05)', overflow: 'hidden' },
  bar: { width: '100%', borderRadius: 6 },
  day: { alignItems: 'center', gap: 6 },
  dayDot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)', backgroundColor: 'rgba(255,255,255,0.03)' },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  statIc: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cta: { height: 54, borderRadius: 99, overflow: 'hidden', boxShadow: '0px 10px 24px -12px rgba(255,255,255,0.3)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginHorizontal: 10 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 34, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.18)' },
});
