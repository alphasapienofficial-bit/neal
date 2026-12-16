// Sleep, Calories and Steps: chips with a thin bar that fills as you log, and the Calories sheet.
// "tile" sits in Home's Log row; "pill" floats just above the nav on the screens they belong to.
import { Flame, Footprints, Moon } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { fmtK, today } from '../helpers/dates';
import { balance } from '../helpers/food';
import { FoodScreen } from '../screens/Food';
import { fmtHM, sleptMin } from '../screens/Sleep';
import { stepsOn } from '../screens/Steps';
import { useStore } from '../store';
import { Grad } from './Grad';
import { Icon } from './Icon';
import { Press } from './Press';
import { Sheet } from './Sheet';
import { Txt } from './Txt';

export type LogKind = 'sleep' | 'food' | 'steps';
const L = content.log;
const META: Record<LogKind, { Ic: React.ComponentType<{ size?: number; color: string; strokeWidth?: number }>; tint: string }> = {
  sleep: { Ic: Moon, tint: '#22D3EE' },
  food: { Ic: Flame, tint: '#FBBF24' },
  steps: { Ic: Footprints, tint: '#34D399' },
};

// Today's number and how full the bar is, for one kind.
function useLog(kind: LogKind) {
  const { sleep, food, gym, profile } = useStore();
  const t = today();
  if (kind === 'sleep') {
    const m = sleep[t] ? sleptMin(sleep[t].bed, sleep[t].wake) : 0;
    return { value: m ? fmtHM(m) : '', pct: Math.min(1, m / 480) };
  }
  if (kind === 'food') {
    const b = balance(food, gym, profile, t);
    return { value: b.eaten ? `${fmtK(b.eaten)} kcal` : '', pct: b.out ? Math.min(1, b.eaten / b.out) : 0 };
  }
  const n = stepsOn(gym.steps, t), goal = gym.stepGoal || 8000;
  return { value: n ? fmtK(n) : '', pct: Math.min(1, n / goal) };
}

export function LogChip({ kind, onPress, variant = 'tile', bottom }: { kind: LogKind; onPress: () => void; variant?: 'tile' | 'pill'; bottom?: number }) {
  const { Ic, tint } = META[kind];
  const { value, pct } = useLog(kind);
  const bar = (
    <View style={[styles.bar, variant === 'pill' && styles.barPill]}>
      <View style={[styles.fill, { width: `${Math.round(pct * 100)}%`, backgroundColor: tint, opacity: pct ? 1 : 0 }]} />
    </View>
  );
  if (variant === 'pill') {
    return (
      <Press onPress={onPress} to={0.95} style={[styles.pill, { bottom, borderColor: `${tint}55` }]} accessibilityLabel={L.action[kind]}>
        <Grad radius={99} stops={['#1E1E24', '#111115', '#0A0A0C']} x1={0} y1={0} x2={1} y2={1} />
        <View style={[styles.pillIc, { backgroundColor: `${tint}26` }]}><Ic size={14} color={tint} strokeWidth={2.4} /></View>
        <View style={{ gap: 4 }}>
          <Txt size={12.5} font="semibold" numberOfLines={1}>{value || L.action[kind]}</Txt>
          {bar}
        </View>
        <View style={[styles.pillGo, { backgroundColor: tint }]}><Icon name="plus" size={12} color="#0A0A0A" width={3} /></View>
      </Press>
    );
  }
  return (
    <Press onPress={onPress} to={0.94} buzz style={[styles.tile, { borderColor: `${tint}4D`, backgroundColor: `${tint}12` }]} accessibilityLabel={L.action[kind]} accessibilityRole="button">
      <View style={styles.tileTop}>
        <Ic size={15} color={tint} strokeWidth={2.4} />
        <Txt size={12.5} font="semibold" color="rgba(245,245,247,0.9)" numberOfLines={1} style={{ flex: 1 }}>{L.name[kind]}</Txt>
        <View style={[styles.tileGo, { backgroundColor: tint }]}><Icon name="plus" size={11} color="#0A0A0A" width={3.2} /></View>
      </View>
      {value ? <Txt size={13.5} font="head" numberOfLines={1} adjustsFontSizeToFit>{value}</Txt> : null}
      {bar}
    </Press>
  );
}

// Calories as a sheet: today's total and your meals, the same as the calories screen.
export function CaloriesSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet tall onClose={onClose} eyebrow={L.name.food} title={L.action.food}>
      <FoodScreen mode="calories" add={0} bottom={0} embedded />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, gap: 8, paddingHorizontal: 11, paddingVertical: 10, borderRadius: 18, borderWidth: 1, boxShadow: '0px 8px 18px -10px rgba(0,0,0,0.9)' },
  tileGo: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tileTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bar: { height: 5, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.09)', overflow: 'hidden' },
  barPill: { width: 70, height: 4 },
  fill: { height: '100%', borderRadius: 99 },
  pill: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 9, height: 46, paddingLeft: 6, paddingRight: 6, borderRadius: 99, overflow: 'hidden', borderWidth: 1, boxShadow: '0px 12px 26px -12px rgba(0,0,0,0.95)', zIndex: 18, elevation: 18 },
  pillIc: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  pillGo: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginLeft: 4 },
});
