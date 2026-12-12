// The summary cards above the tab rows of Health and Productivity: today's numbers at a glance.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Dumbbell, Flame, Moon, Timer, Wind } from 'lucide-react-native';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { today, weekKeys } from '../helpers/dates';
import { focusedToday } from '../helpers/focus';
import { balance } from '../helpers/food';
import { weekCount } from '../helpers/gym';
import { fmtHM, sleptMin } from '../screens/Sleep';
import { useStore } from '../store';
import { Txt } from './Txt';

type Stat = { Ic: typeof Flame; color: string; value: string; label: string };
const S = content.sectionSummary;

function Card({ title, stats }: { title: string; stats: Stat[] }) {
  return (
    <View style={styles.card}>
      <Txt size={12} font="semibold" color={colors.muted}>{title}</Txt>
      <View style={styles.row}>
        {stats.map((s) => (
          <View key={s.label} style={styles.stat}>
            <s.Ic size={16} color={s.color} strokeWidth={2.2} />
            <Txt size={17} font="semibold" numberOfLines={1}>{s.value}</Txt>
            <Txt size={12} color={colors.muted} numberOfLines={1}>{s.label}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

export function HealthSummary() {
  const { gym, calm, food, profile, sleep } = useStore();
  const k = today();
  const last = sleep[k];
  return (
    <Card title={S.health} stats={[
      { Ic: Dumbbell, color: '#FB923C', value: String(weekCount(gym)), label: S.workouts },
      { Ic: Wind, color: '#5EEAD4', value: `${calm[k]?.min || 0}m`, label: S.calm },
      { Ic: Flame, color: '#FBBF24', value: String(Math.round(balance(food, gym, profile, k).eaten)), label: S.kcal },
      { Ic: Moon, color: '#22D3EE', value: last ? fmtHM(sleptMin(last.bed, last.wake)).replace(' ', '') : '—', label: S.sleep },
    ]} />
  );
}

export function FocusSummary() {
  const { focus } = useStore();
  const t = focusedToday(focus), k = today();
  const week = weekKeys().reduce((a, d) => a + (d === k ? t.min : focus.hist?.[d]?.min || 0), 0);
  return (
    <Card title={S.productivity} stats={[
      { Ic: Timer, color: '#F87171', value: `${t.min}m`, label: S.focused },
      { Ic: Flame, color: '#FB923C', value: String(t.n), label: S.sessions },
      { Ic: Timer, color: '#FBBF24', value: `${week}m`, label: S.week },
    ]} />
  );
}

const styles = StyleSheet.create({
  card: { gap: 10, padding: 14, borderRadius: 22, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  row: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, gap: 2 },
});
