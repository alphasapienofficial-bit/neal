// Habits and To-do screens: this week's rings, today's list and what's coming up.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Vibration, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { FREE_ITEMS, HabitSheet } from '../components/HabitSheet';
import { TaskQuickSheet } from '../components/TaskQuickSheet';
import { GoalSheet } from '../components/GoalSheet';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Label, Txt } from '../components/Txt';
import { Empty } from '../components/ui';
import { Grad } from '../components/Grad';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { Habit } from '../constants/types';
import { MON, WEEK, nice, parse, today, weekKeys } from '../helpers/dates';
import { cnt, countsFor, isTask, repText, status, Status, streak, toggle } from '../helpers/habits';
import { useStore } from '../store';

const H = content.habits;
const GREEN = '#22C55E';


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
          <Press key={k} disabled={future} onPress={() => toast(H.dayToast(nice(k), c.d, c.n))} style={[styles.day, now && !full && styles.dayNow, full && styles.dayFull, future && { opacity: 0.45 }]}>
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

// The polished-black card face: a soft diagonal sheen over near-black, like obsidian.
function Obsidian() {
  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="obs" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#1C1A26" />
          <Stop offset="0.45" stopColor="#0E0D14" />
          <Stop offset="1" stopColor="#07070A" />
        </LinearGradient>
        <LinearGradient id="obsHi" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#A58BFF" stopOpacity="0.10" />
          <Stop offset="0.5" stopColor="#A58BFF" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill="url(#obs)" />
      <Rect width="100" height="100" fill="url(#obsHi)" />
    </Svg>
  );
}

// The check button. Ticking it pops the circle, fills it green with a glow, and sends out a soft ring.
function Tick({ done, onPress, label, children }: { done: boolean; onPress: () => void; label: string; children: React.ReactNode }) {
  const pop = useRef(new Animated.Value(1)).current;
  const ring = useRef(new Animated.Value(0)).current;
  const was = useRef(done);
  useEffect(() => {
    if (done && !was.current) {
      pop.setValue(0.78); ring.setValue(0);
      Animated.parallel([
        Animated.spring(pop, { toValue: 1, speed: 14, bounciness: 14, useNativeDriver: true }),
        Animated.timing(ring, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start();
    }
    was.current = done;
  }, [done, pop, ring]);
  return (
    <Press onPress={onPress} to={0.86} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={label} style={styles.tickHit}>
      <Animated.View pointerEvents="none" style={[styles.ring, { opacity: ring.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.7, 0] }), transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }] }]} />
      <Animated.View style={[styles.tick, done && styles.tickOn, { transform: [{ scale: pop }] }]}>{children}</Animated.View>
    </Press>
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
      <Obsidian />
      <Press to={0.99} onPress={() => onEdit(h)} style={styles.rowOpen} accessibilityLabel={`Edit ${h.name}`}>
        <View style={[styles.num, done && styles.numDone]}><Txt size={11.5} lh={1.1} font="bold" center numberOfLines={1} color={done ? GREEN : colors.accentSoft}>{String(i + 1)}</Txt></View>
        <View style={{ flex: 1, gap: 3 }}>
          <Txt size={15.5} font="semibold" numberOfLines={1} color={done ? 'rgba(244,244,246,0.75)' : colors.fg}>{h.name}</Txt>
          <View style={styles.meta}>
            {s.tag && !done ? <View style={styles.tag}><Txt size={10.5} font="bold" color={colors.onAccent}>{s.tag}</Txt></View> : null}
            <Txt size={12} color={done ? GREEN : colors.muted} numberOfLines={1} style={{ flexShrink: 1 }}>{line}</Txt>
          </View>
        </View>
      </Press>
      {s.due || done ? (
        <Tick done={done} onPress={tick} label={`Done: ${h.name}`}>
          {counting ? <Txt size={11} font="bold">{`${cnt(h, today())}/${h.goal}`}</Txt> : <Icon name="check" size={17} color={done ? colors.white : colors.faint} width={3.2} />}
        </Tick>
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

// Habits (task=false): this week's rings and today's habits. To-do (task=true): today's and upcoming tasks.
export function HabitsScreen({ task, adding, setAdding, bottom }: {
  task: boolean;
  adding: '' | 'habit' | 'task'; setAdding: (a: '' | 'habit' | 'task') => void; bottom: number;
}) {
  const [editing, setEditing] = useState<Habit | null>(null);
  const [manual, setManual] = useState(false);
  return (
    <>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        {task ? <List task onEdit={setEditing} /> : (
          <>
            <View style={{ gap: 10 }}>
              <Label>{H.thisWeek}</Label>
              <Week />
            </View>
            <List task={false} onEdit={setEditing} />
          </>
        )}
      </ScrollView>
      {editing ? <HabitSheet key={editing.id} habit={editing} task={isTask(editing)} onClose={() => setEditing(null)} /> : null}
      {!task && adding === 'habit' ? <GoalSheet onClose={() => setAdding('')} onManual={() => setManual(true)} /> : null}
      {manual ? <HabitSheet habit={null} task={false} onClose={() => setManual(false)} /> : null}
      {task && adding === 'task' ? <TaskQuickSheet onClose={() => setAdding('')} /> : null}
    </>
  );
}
export { FREE_ITEMS };

const styles = StyleSheet.create({
  week: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 20, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  dayFull: { borderWidth: 0, borderColor: 'transparent', boxShadow: '0px 10px 24px -12px rgba(106,76,240,0.9)' },
  dayNow: { borderWidth: 1.5, borderColor: colors.accent, borderTopColor: colors.accent },
  full: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  wrap: { paddingHorizontal: 16, paddingTop: 4, gap: 18 },
  cards: { gap: 10 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 12, borderRadius: 22, overflow: 'hidden', backgroundColor: '#0D0C12', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', borderTopColor: 'rgba(255,255,255,0.14)', boxShadow: '0px 12px 26px -14px rgba(0,0,0,0.95)' },
  cardDone: { borderColor: 'rgba(34,197,94,0.28)', borderTopColor: 'rgba(34,197,94,0.42)' },
  rowOpen: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 16, paddingLeft: 15 },
  num: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(165,139,255,0.35)', backgroundColor: 'rgba(165,139,255,0.08)' },
  numDone: { borderColor: 'rgba(34,197,94,0.45)', backgroundColor: 'rgba(34,197,94,0.1)' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tag: { paddingHorizontal: 7, height: 17, borderRadius: 99, backgroundColor: colors.accent, justifyContent: 'center' },
  tickHit: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  tick: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.14)', backgroundColor: 'rgba(255,255,255,0.03)' },
  ring: { position: 'absolute', width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: GREEN },
  tickOn: { backgroundColor: GREEN, borderColor: '#4ADE80', boxShadow: '0px 0px 18px 2px rgba(34,197,94,0.55)' },
});
