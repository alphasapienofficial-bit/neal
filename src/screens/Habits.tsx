// Habits and To-do screens: this week's rings, today's list and what's coming up.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Vibration, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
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
import { WEEK, nice, parse, today, weekKeys } from '../helpers/dates';
import { cnt, countsFor, isTask, repText, status, Status, streak, toggle } from '../helpers/habits';
import { useStore } from '../store';

const H = content.habits;
const GREEN = '#22C55E';


function Week() {
  const { habits, toast } = useStore();
  const t = today();
  return (
    <View style={styles.week}>
      {weekKeys().map((k) => {
        const d = parse(k), future = k > t, c = future ? { d: 0, n: 0 } : countsFor(habits, k), now = k === t, full = c.n > 0 && c.d >= c.n;
        return (
          <Press key={k} disabled={future} onPress={() => toast(H.dayToast(nice(k), c.d, c.n))} style={[styles.day, full && styles.dayFull, now && styles.dayNow, future && { opacity: 0.45 }]}>
            {full ? <Grad radius={14} /> : null}
            <Txt size={10} font="semibold" color={full ? 'rgba(11,8,22,0.65)' : now ? colors.accentSoft : colors.muted}>{WEEK[d.getDay()].slice(0, 2)}</Txt>
            <Txt size={14} font="display" color={full ? colors.onAccent : colors.fg}>{String(d.getDate())}</Txt>
            {!full ? <View style={styles.mini}><View style={[styles.miniFill, { width: `${c.n ? Math.round((c.d / c.n) * 100) : 0}%` }]} /></View> : <View style={styles.miniDone} />}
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
        <View style={[styles.num, done && styles.numDone]}><Txt size={10.5} lh={1.1} font="bold" center numberOfLines={1} color={done ? GREEN : colors.accentSoft}>{String(i + 1)}</Txt></View>
        <View style={{ flex: 1, gap: 1 }}>
          <Txt size={14.5} font="semibold" numberOfLines={1} color={colors.fg}>{h.name}</Txt>
          <View style={styles.meta}>
            {s.tag && !done ? <View style={styles.tag}><Txt size={10.5} font="bold" color={colors.onAccent}>{s.tag}</Txt></View> : null}
            <Txt size={11.5} color={colors.muted} numberOfLines={1} style={{ flexShrink: 1 }}>{line}</Txt>
          </View>
        </View>
      </Press>
      {s.due || done ? (
        <Press onPress={tick} to={0.88} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={`Done: ${h.name}`} style={[styles.tick, done && styles.tickOn]}>
          {counting ? <Txt size={10.5} font="bold">{`${cnt(h, today())}/${h.goal}`}</Txt> : <Icon name="check" size={15} color={done ? colors.white : colors.faint} width={3} />}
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
  wrap: { paddingHorizontal: 16, paddingTop: 4, gap: 18 },
  week: { flexDirection: 'row', gap: 5 },
  mini: { width: '56%', height: 3, marginTop: 3, borderRadius: 99, backgroundColor: colors.surf3, overflow: 'hidden' },
  miniFill: { height: '100%', borderRadius: 99, backgroundColor: colors.accent },
  miniDone: { width: '56%', height: 3, marginTop: 3, borderRadius: 99, backgroundColor: 'rgba(11,8,22,0.55)' },
  day: { flex: 1, alignItems: 'center', gap: 1, paddingVertical: 7, borderRadius: 14, overflow: 'hidden', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  dayFull: { borderColor: 'transparent', boxShadow: '0px 10px 24px -12px rgba(106,76,240,0.9)' },
  dayNow: { borderWidth: 1.5, borderColor: colors.accent, borderTopColor: colors.accent },
  cards: { gap: 6 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 10, borderRadius: 18, overflow: 'hidden', backgroundColor: '#0D0C12', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', borderTopColor: 'rgba(255,255,255,0.14)', boxShadow: '0px 12px 26px -14px rgba(0,0,0,0.95)' },
  cardDone: { borderColor: 'rgba(34,197,94,0.28)', borderTopColor: 'rgba(34,197,94,0.42)' },
  rowOpen: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 10, paddingLeft: 13 },
  num: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(165,139,255,0.35)', backgroundColor: 'rgba(165,139,255,0.08)' },
  numDone: { borderColor: 'rgba(34,197,94,0.45)', backgroundColor: 'rgba(34,197,94,0.1)' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tag: { paddingHorizontal: 7, height: 17, borderRadius: 99, backgroundColor: colors.accent, justifyContent: 'center' },
  tick: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surf3 },
  tickOn: { backgroundColor: GREEN, borderColor: GREEN, boxShadow: '0px 8px 18px -6px rgba(34,197,94,0.75)' },
});
