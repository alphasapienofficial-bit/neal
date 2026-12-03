// The obsidian card at the top of Home: calories burnt, workouts this week, focus time and tasks,
// each with a thin violet meter towards a simple daily or weekly target.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { focusedToday } from '../helpers/focus';
import { burnOn, weekCount } from '../helpers/gym';
import { MON, WEEKDAY, fmtK } from '../helpers/dates';
import { dayCount, isTask, status } from '../helpers/habits';
import { useStore } from '../store';
import { Glow, Grad } from './Grad';
import { Icon } from './Icon';
import { Press } from './Press';
import { Label, Txt } from './Txt';

const T = content.hero;

type Stat = { icon: string; value: string; unit: string; label: string; pct: number; onPress: () => void };

function StatTile({ s }: { s: Stat }) {
  return (
    <Press onPress={s.onPress} to={0.97} style={styles.tile} accessibilityLabel={`${s.value} ${s.unit} ${s.label}`}>
      <View style={styles.tileTop}>
        <View style={styles.ic}><Icon name={s.icon} size={15} color={colors.accentSoft} width={2.2} /></View>
        <Txt size={11} font="semibold" color={colors.muted} numberOfLines={1} style={{ flex: 1 }}>{s.label}</Txt>
      </View>
      <View style={styles.valRow}>
        <Txt size={26} lh={1.1} font="display" spacing={-0.03} color={colors.white} numberOfLines={1}>{s.value}</Txt>
        <Txt size={12} font="medium" color={colors.accentSoft}>{s.unit}</Txt>
      </View>
      <View style={styles.meter}>
        {s.pct > 0 ? <View style={{ width: `${Math.max(6, Math.min(100, s.pct))}%`, height: '100%' }}><Grad radius={99} x2={1} y2={0} /></View> : null}
      </View>
    </Press>
  );
}

export function Hero({ onBurn, onFocus, onWorkout, onTasks }: { onBurn: () => void; onFocus: () => void; onWorkout: () => void; onTasks: () => void }) {
  const { habits, gym, focus } = useStore();
  const now = new Date();
  const { d, n } = dayCount(habits);
  const tasks = habits.habits.filter(isTask).map((h) => status(habits, h)).filter((s) => s.due || s.done);
  const tasksDone = tasks.filter((s) => s.done).length;
  const f = focusedToday(focus);
  const burnt = burnOn(gym), wk = weekCount(gym);
  const stats: Stat[] = [
    { icon: 'flame', value: fmtK(burnt), unit: 'kcal', label: T.burnt, pct: (burnt / 500) * 100, onPress: onBurn },
    { icon: 'dumbbell', value: String(wk), unit: '/ 4', label: T.workouts(wk), pct: (wk / 4) * 100, onPress: onWorkout },
    { icon: 'timer', value: f.min >= 60 ? `${Math.floor(f.min / 60)}h ${f.min % 60}` : String(f.min), unit: 'min', label: T.focused, pct: (f.min / 60) * 100, onPress: onFocus },
    { icon: 'check', value: `${tasksDone}`, unit: `/ ${tasks.length}`, label: T.tasksLabel, pct: tasks.length ? (tasksDone / tasks.length) * 100 : 0, onPress: onTasks },
  ];
  return (
    <View style={styles.card}>
      <Glow radius={28} spots={[{ x: 100, y: 0, r: 55, color: '#6A4CF0', a: 0.28 }, { x: 0, y: 100, r: 45, color: '#A58BFF', a: 0.08 }]} />
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Label color={colors.accentSoft}>{WEEKDAY[now.getDay()]}</Label>
          <Txt size={20} font="display" spacing={-0.02} color={colors.white}>{`${now.getDate()} ${MON[now.getMonth()]}`}</Txt>
        </View>
        <View style={styles.habits}>
          <View style={styles.habDot}><Grad radius={5} /></View>
          <Txt size={12.5} font="bold" color={colors.fg}>{n ? `${d}/${n}` : '0'}</Txt>
          <Txt size={12} color={colors.muted}>{T.habitsShort}</Txt>
        </View>
      </View>
      <View style={styles.grid}>
        {stats.map((s) => <StatTile key={s.icon} s={s} />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 28, padding: 16, gap: 14, overflow: 'hidden', backgroundColor: '#0A0A0D',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)', borderTopColor: 'rgba(255,255,255,0.16)',
    boxShadow: '0px 20px 44px -22px rgba(0,0,0,0.9)',
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 2 },
  habits: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 32, paddingHorizontal: 12, borderRadius: 99, backgroundColor: 'rgba(165,139,255,0.1)', borderWidth: 1, borderColor: 'rgba(165,139,255,0.28)' },
  habDot: { width: 8, height: 8, borderRadius: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: {
    width: '46%', flexGrow: 1, gap: 10, padding: 13, borderRadius: 20,
    backgroundColor: '#121217', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', borderTopColor: 'rgba(255,255,255,0.12)',
  },
  tileTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ic: { width: 28, height: 28, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(165,139,255,0.13)', borderWidth: 1, borderColor: 'rgba(165,139,255,0.22)' },
  valRow: { flexDirection: 'row', alignItems: 'baseline', gap: 5 },
  meter: { height: 4, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.07)', overflow: 'hidden' },
});
