// Habits+: the day's summary card, then Habits and To do with this week's rings and today's list.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, FlatList, ScrollView, StyleSheet, Vibration, View } from 'react-native';
import { CircleCheck, Dumbbell, Flame, Timer } from 'lucide-react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { FREE_ITEMS, HabitSheet } from '../components/HabitSheet';
import { TaskQuickSheet } from '../components/TaskQuickSheet';
import { GoalSheet } from '../components/GoalSheet';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Label, Txt } from '../components/Txt';
import { Empty, Seg } from '../components/ui';
import { Grad } from '../components/Grad';
import { GradCard, ON } from '../components/GradCard';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { Habit } from '../constants/types';
import { fmtK, MON, WEEK, nice, parse, today, weekKeys } from '../helpers/dates';
import { focusedToday } from '../helpers/focus';
import { burnOn, weekCount } from '../helpers/gym';
import { cnt, countsFor, dayCount, isTask, repText, status, Status, streak, toggle } from '../helpers/habits';
import { summarize } from '../helpers/summary';
import { useStore } from '../store';

const H = content.habits;
const GREEN = '#22C55E';
export type HabitsTab = 'habits' | 'todo';

function Ring({ d, n }: { d: number; n: number }) {
  const pct = n ? Math.round((d / n) * 100) : 0;
  if (n && d >= n) {
    return (
      <View style={styles.full}>
        <Svg width={14} height={14} viewBox="0 0 24 24"><Path d="m5 12.5 4.5 4.5L19 7.5" stroke="#fff" strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
      </View>
    );
  }
  return (
    <Svg width={26} height={26} viewBox="0 0 36 36">
      <Circle cx={18} cy={18} r={15} stroke={colors.surf3} strokeWidth={4} fill="none" />
      {pct ? <Circle cx={18} cy={18} r={15} stroke={colors.accent} strokeWidth={4} fill="none" strokeLinecap="round" strokeDasharray={`${(pct / 100) * 94.2} 94.2`} transform="rotate(-90 18 18)" /> : null}
    </Svg>
  );
}

function Week() {
  const { habits, toast } = useStore();
  const t = today();
  return (
    <View style={styles.week}>
      {weekKeys().map((k) => {
        const d = parse(k), future = k > t, c = future ? { d: 0, n: 0 } : countsFor(habits, k), now = k === t, full = c.n > 0 && c.d >= c.n;
        return (
          <Press key={k} disabled={future} onPress={() => toast(H.dayToast(nice(k), c.d, c.n))} style={[styles.day, full && styles.dayFull, now && styles.dayNow, future && { opacity: 0.45 }]}>
            {full ? <Grad radius={20} /> : null}
            <Txt size={11} font="semibold" color={full ? 'rgba(11,8,22,0.65)' : now ? colors.accentSoft : colors.muted}>{WEEK[d.getDay()]}</Txt>
            <Txt size={16} font="display" color={full ? colors.onAccent : colors.fg}>{String(d.getDate())}</Txt>
            <Txt size={10} color={full ? 'rgba(11,8,22,0.6)' : colors.faint}>{MON[d.getMonth()]}</Txt>
            <View style={{ marginTop: 4 }}><Ring {...c} /></View>
          </Press>
        );
      })}
    </View>
  );
}

function Row({ s, line, i, onEdit }: { s: Status; line: string; i: number; onEdit: (h: Habit) => void }) {
  const { habits, setHabits, toast, celebrate } = useStore();
  const h = s.h;
  const tick = () => {
    Vibration.vibrate(20);
    const next = JSON.parse(JSON.stringify(habits));
    const x = next.habits.find((y: Habit) => y.id === h.id);
    if (!x) return;
    const res = toggle(next, x);
    setHabits(() => next);
    if (res.msg) toast(res.msg);
    if (res.party) celebrate();
  };
  const counting = !!h.goal && !s.done;
  const done = s.done;
  return (
    <View style={[styles.card, done && styles.cardDone, !s.due && !done && { opacity: 0.75 }]}>
      <Press to={0.99} onPress={() => onEdit(h)} style={styles.rowOpen} accessibilityLabel={`Edit ${h.name}`}>
        <View style={styles.num}><Txt size={15} lh={1} font="display" center color={done ? GREEN : colors.accentSoft}>{(i + 1 < 10 ? '0' : '') + (i + 1)}</Txt></View>
        <View style={{ flex: 1, gap: 3 }}>
          <Txt size={16} font="semibold" numberOfLines={2} color={colors.fg}>{h.name}</Txt>
          <View style={styles.meta}>
            {s.tag && !done ? <View style={styles.tag}><Txt size={11.5} font="bold" color={colors.onAccent}>{s.tag}</Txt></View> : null}
            <Txt size={12.5} color={colors.muted} numberOfLines={1} style={{ flexShrink: 1 }}>{line}</Txt>
          </View>
        </View>
      </Press>
      {s.due || done ? (
        <Press onPress={tick} to={0.88} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={`Done: ${h.name}`} style={[styles.tick, done && styles.tickOn]}>
          {counting ? <Txt size={12} font="bold">{`${cnt(h, today())}/${h.goal}`}</Txt> : <Icon name="check" size={18} color={done ? colors.white : colors.faint} width={3} />}
        </Press>
      ) : null}
    </View>
  );
}

function List({ task, onEdit }: { task: boolean; onEdit: (h: Habit) => void }) {
  const { habits } = useStore();
  const all = habits.habits.filter((h) => isTask(h) === task).map((h) => status(habits, h));
  const order = (a: Status, b: Status) => habits.habits.indexOf(a.h) - habits.habits.indexOf(b.h);
  const day = all.filter((s) => s.due || s.done).sort(order);
  const soon = all.filter((s) => !s.due && !s.done).sort((a, b) => (a.h.next < b.h.next ? -1 : 1));
  if (!all.length) return <Empty title={task ? H.emptyTasks : H.emptyHabits} sub={task ? H.emptyTasksSub : H.emptyHabitsSub} icon={task ? 'check' : 'flame'} />;
  const lineFor = (s: Status) => {
    if (task) return s.when || (s.done ? H.doneWord : s.tag ? H.oneTime : H.anyTime);
    const bits: string[] = [];
    if (s.when) bits.push(s.when);
    else if (s.h.goal) bits.push(`${cnt(s.h, today())} of ${s.h.goal} today`);
    else if (!s.tag && !s.done && !s.h.time) bits.push(H.anyTime);
    const run = streak(s.h);
    bits.push(run > 1 ? H.daysInRow(run) : repText(s.h.rep));
    return bits.join(' · ');
  };
  return (
    <View style={{ gap: 18 }}>
      <View style={{ gap: 10 }}>
        <Label>{H.today}</Label>
        <View style={styles.cards}>
          {day.length ? day.map((s, i) => <Row key={s.h.id} s={s} i={i} line={lineFor(s)} onEdit={onEdit} />) : <Txt size={14} color={colors.muted} style={{ padding: 16 }}>{H.clear}</Txt>}
        </View>
      </View>
      {soon.length ? (
        <View style={{ gap: 10 }}>
          <Label>{H.comingUp}</Label>
          <View style={styles.cards}>
            {soon.map((s, i) => <Row key={s.h.id} s={s} i={i} line={`${nice(s.h.next)}${task ? '' : ' · ' + repText(s.h.rep)}`} onEdit={onEdit} />)}
          </View>
        </View>
      ) : null}
    </View>
  );
}

// The written summary of the day, fading in when it changes.
// The gradient card at the top of Home: the day's summary, then four black badges.
const BADGE_ICONS = { burnt: [Flame, '#FF8A4C'], workout: [Dumbbell, '#5CC8FF'], focus: [Timer, '#C4A8FF'], habits: [CircleCheck, '#4ADE80'] } as const;

function HomeHero({ onBurn, onFocus, onWorkout, onHabits }: { onBurn: () => void; onFocus: () => void; onWorkout: () => void; onHabits: () => void }) {
  const { habits, gym, food, profile, focus, mood, pro } = useStore();
  const sum = summarize(habits, gym, food, profile, focus, mood, pro);
  const { d, n } = dayCount(habits);
  const session = gym.hist.find((x) => x.d === today());
  const B = content.hero.badges;
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, [sum.body, t]);
  const badges: [keyof typeof BADGE_ICONS, string, string, () => void][] = [
    ['habits', B.habits, n ? `${d}/${n} done` : '0 due', onHabits],
    ['burnt', B.burnt, `${fmtK(burnOn(gym))} kcal`, onBurn],
    ['workout', B.workout, content.hero.workoutVal(session ? Math.round(session.dur / 60) : 0, weekCount(gym)), onWorkout],
    ['focus', B.focus, `${focusedToday(focus).min} min`, onFocus],
  ];
  return (
    <GradCard style={styles.hero}>
      <Animated.View style={{ gap: 6, opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}>
        <Txt size={10.5} font="bold" spacing={0.16} color="rgba(11,8,22,0.55)">{content.summary.label.toUpperCase()}</Txt>
        <Txt size={19} font="display" lh={1.2} spacing={-0.025} color={ON}>{sum.headline}</Txt>
        <Txt size={13} lh={1.55} color="rgba(11,8,22,0.72)">{sum.body}</Txt>
      </Animated.View>
      <View style={styles.heroRule} />
      <FlatList
        horizontal
        data={badges}
        keyExtractor={(x) => x[0]}
        showsHorizontalScrollIndicator={false}
        style={styles.badgeRow}
        contentContainerStyle={styles.badgeRowIn}
        renderItem={({ item: [k, label, val, go] }) => {
          const [Ic, tint] = BADGE_ICONS[k];
          return (
            <Press onPress={go} to={0.95} style={styles.badge} accessibilityLabel={`${label} ${val}`}>
              <View style={[styles.badgeDot, { backgroundColor: `${tint}26` }]}><Ic size={12} color={tint} strokeWidth={2.6} /></View>
              <Txt size={12.5} font="bold" color="#fff" numberOfLines={1}>{val}</Txt>
              <Txt size={11.5} color="rgba(255,255,255,0.5)" numberOfLines={1}>{label}</Txt>
            </Press>
          );
        }}
      />
    </GradCard>
  );
}

export function HabitsScreen({ sub, setSub, adding, setAdding, go, openBurn, bottom }: {
  sub: HabitsTab; setSub: (t: HabitsTab) => void;
  adding: '' | 'habit' | 'task'; setAdding: (a: '' | 'habit' | 'task') => void;
  go: (t: 'focus' | 'workout') => void; openBurn: () => void; bottom: number;
}) {
  const { habits } = useStore();
  const [editing, setEditing] = useState<Habit | null>(null);
  const [manual, setManual] = useState(false);
  const open = habits.habits.filter(isTask).map((h) => status(habits, h)).filter((s) => s.due && !s.done).length;
  return (
    <>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        <HomeHero onBurn={openBurn} onFocus={() => go('focus')} onWorkout={() => go('workout')} onHabits={() => setSub('habits')} />
        <Seg<HabitsTab>
          value={sub}
          onChange={setSub}
          items={[{ id: 'habits', label: H.tabHabits }, { id: 'todo', label: H.tabTodo, badge: open ? String(open) : undefined }]}
        />
        {sub === 'habits' ? (
          <>
            <View style={{ gap: 10 }}>
              <Label>{H.thisWeek}</Label>
              <Week />
            </View>
            <List task={false} onEdit={setEditing} />
          </>
        ) : <List task onEdit={setEditing} />}
      </ScrollView>
      {editing ? <HabitSheet key={editing.id} habit={editing} task={isTask(editing)} onClose={() => setEditing(null)} /> : null}
      {adding === 'habit' ? <GoalSheet onClose={() => setAdding('')} onManual={() => setManual(true)} /> : null}
      {manual ? <HabitSheet habit={null} task={false} onClose={() => setManual(false)} /> : null}
      {adding === 'task' ? <TaskQuickSheet onClose={() => setAdding('')} /> : null}
    </>
  );
}
export { FREE_ITEMS };

const styles = StyleSheet.create({
  hero: { gap: 16, paddingVertical: 22, paddingHorizontal: 20, borderRadius: 26 },
  heroRule: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(11,8,22,0.18)' },
  badgeRow: { flexGrow: 0, borderRadius: 99, overflow: 'hidden' },
  badgeRowIn: { gap: 6 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 34, paddingLeft: 5, paddingRight: 13, borderRadius: 99, backgroundColor: '#0B0816', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  badgeDot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  wrap: { paddingHorizontal: 16, paddingTop: 4, gap: 18 },
  week: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 20, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  dayFull: { borderColor: 'transparent', boxShadow: '0px 10px 24px -12px rgba(106,76,240,0.9)' },
  dayNow: { borderWidth: 1.5, borderColor: colors.accent, borderTopColor: colors.accent },
  full: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  cards: { gap: 10 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 14, borderRadius: 22, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi, boxShadow: '0px 10px 26px -16px rgba(0,0,0,0.9)' },
  cardDone: { borderColor: 'rgba(34,197,94,0.35)', borderTopColor: 'rgba(34,197,94,0.45)' },
  rowOpen: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 17, paddingLeft: 16 },
  num: { width: 26, alignSelf: 'stretch', justifyContent: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tag: { paddingHorizontal: 8, height: 20, borderRadius: 99, backgroundColor: colors.accent, justifyContent: 'center' },
  tick: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surf3 },
  tickOn: { backgroundColor: GREEN, borderColor: GREEN, boxShadow: '0px 8px 18px -6px rgba(34,197,94,0.75)' },
});
