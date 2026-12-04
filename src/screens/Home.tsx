// Home: the glassy hero, then Habits and To do with this week's rings and today's list.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Vibration, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { FREE_ITEMS, HabitSheet } from '../components/HabitSheet';
import { TaskQuickSheet } from '../components/TaskQuickSheet';
import { GoalSheet } from '../components/GoalSheet';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Label, Txt } from '../components/Txt';
import { Empty, Seg } from '../components/ui';
import { Grad, Shine } from '../components/Grad';
import { CHIP, GradCard, ON, ON_SOFT } from '../components/GradCard';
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
export type HomeTab = 'habits' | 'todo';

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
      {done ? <><Grad radius={22} /><Shine radius={22} alpha={0.45} /></> : null}
      <Press to={0.99} onPress={() => onEdit(h)} style={styles.rowOpen} accessibilityLabel={`Edit ${h.name}`}>
        <Txt size={15} font="display" color={done ? 'rgba(11,8,22,0.55)' : colors.accentSoft} style={styles.num}>{(i + 1 < 10 ? '0' : '') + (i + 1)}</Txt>
        <View style={{ flex: 1, gap: 3 }}>
          <Txt size={16} font="semibold" numberOfLines={2} color={done ? colors.onAccent : colors.fg}>{h.name}</Txt>
          <View style={styles.meta}>
            {s.tag && !done ? <View style={styles.tag}><Txt size={11.5} font="bold" color={colors.onAccent}>{s.tag}</Txt></View> : null}
            <Txt size={12.5} color={done ? 'rgba(11,8,22,0.7)' : colors.muted} numberOfLines={1} style={{ flexShrink: 1 }}>{line}</Txt>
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
function SummaryBox() {
  const { habits, gym, food, profile, focus, mood, pro } = useStore();
  const sum = summarize(habits, gym, food, profile, focus, mood, pro);
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, [sum.body, t]);
  return (
    <Animated.View style={[styles.sum, { opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }]}>
      <View style={styles.sumHead}>
        <Icon name="spark" size={14} color={ON} />
        <Txt size={11} font="bold" spacing={0.14} color={ON_SOFT}>{content.summary.label.toUpperCase()}</Txt>
      </View>
      <Txt size={16} font="display" lh={1.25} color={ON}>{sum.headline}</Txt>
      <Txt size={13} lh={1.45} color="rgba(11,8,22,0.78)">{sum.body}</Txt>
    </Animated.View>
  );
}

// The short gradient card at the top of Home.
function HomeHero({ onTasks, onBurn, onFocus, onWorkout }: { onTasks: () => void; onBurn: () => void; onFocus: () => void; onWorkout: () => void }) {
  const { habits, gym, focus } = useStore();
  const { d, n } = dayCount(habits);
  const tasksOpen = habits.habits.filter(isTask).map((h) => status(habits, h)).filter((x) => x.due && !x.done).length;
  const now = new Date();
  const stats: [string, string, () => void][] = [
    ['flame', `${fmtK(burnOn(gym))} kcal`, onBurn],
    ['timer', `${focusedToday(focus).min} min`, onFocus],
    ['dumbbell', `${weekCount(gym)} this week`, onWorkout],
  ];
  return (
    <GradCard style={styles.hero}>
      <View style={styles.heroTop}>
        <Txt size={11.5} font="bold" spacing={0.14} color={ON_SOFT}>{`${WEEK[now.getDay()].toUpperCase()} · ${now.getDate()} ${MON[now.getMonth()].toUpperCase()}`}</Txt>
        <Press onPress={onTasks} style={styles.taskPill} accessibilityLabel={content.hero.tasks(tasksOpen)}>
          <Icon name="check" size={12} color={colors.accentSoft} width={3} />
          <Txt size={12} font="bold" color={colors.accentSoft}>{`${tasksOpen} ${content.hero.tasks(tasksOpen)}`}</Txt>
        </Press>
      </View>
      <View style={styles.heroBig}>
        <Txt size={34} lh={1.05} font="display" spacing={-0.04} color={ON}>{n ? `${d}/${n}` : '0'}</Txt>
        <View style={{ flex: 1, paddingBottom: 3 }}>
          <Txt size={14} font="bold" color={ON}>{content.hero.habitsWord}</Txt>
          <Txt size={12} color={ON_SOFT}>{content.hero.left(d, n)}</Txt>
        </View>
      </View>
      <SummaryBox />
      <View style={styles.heroStats}>
        {stats.map(([ic, v, go]) => (
          <Press key={ic} onPress={go} style={[styles.heroChip, CHIP]} accessibilityLabel={v}>
            <Icon name={ic} size={13} color={ON} width={2.4} />
            <Txt size={12} font="bold" color={ON} numberOfLines={1}>{v}</Txt>
          </Press>
        ))}
      </View>
    </GradCard>
  );
}

export function HomeScreen({ sub, setSub, adding, setAdding, go, openBurn, bottom }: {
  sub: HomeTab; setSub: (t: HomeTab) => void;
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
        <HomeHero onTasks={() => setSub('todo')} onBurn={openBurn} onFocus={() => go('focus')} onWorkout={() => go('workout')} />
        <Seg<HomeTab>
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
  hero: { gap: 10, paddingVertical: 14 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  taskPill: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 28, paddingHorizontal: 11, borderRadius: 99, backgroundColor: '#0B0816' },
  heroBig: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  sum: { gap: 4, padding: 12, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.3)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)' },
  sumHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroStats: { flexDirection: 'row', gap: 6 },
  heroChip: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, height: 32, paddingHorizontal: 6, borderRadius: 99 },
  wrap: { paddingHorizontal: 16, paddingTop: 4, gap: 18 },
  week: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 20, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  dayFull: { borderColor: 'transparent', boxShadow: '0px 10px 24px -12px rgba(106,76,240,0.9)' },
  dayNow: { borderWidth: 1.5, borderColor: colors.accent, borderTopColor: colors.accent },
  full: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  cards: { gap: 10 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 14, borderRadius: 22, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi, boxShadow: '0px 10px 26px -16px rgba(0,0,0,0.9)' },
  cardDone: { borderColor: 'transparent', boxShadow: '0px 14px 30px -14px rgba(106,76,240,0.85)' },
  rowOpen: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 17, paddingLeft: 16 },
  num: { width: 26 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tag: { paddingHorizontal: 8, height: 20, borderRadius: 99, backgroundColor: colors.accent, justifyContent: 'center' },
  tick: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surf3 },
  tickOn: { backgroundColor: '#000', borderColor: '#000', boxShadow: '0px 6px 14px -4px rgba(0,0,0,0.6)' },
});
