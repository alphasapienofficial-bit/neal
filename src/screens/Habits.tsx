// Habits and To-do screens: this week's rings, today's list and what's coming up.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Vibration, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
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
