// Log steps: a pill just above the nav on Workout with today's steps and a thin bar against the goal.
import { Footprints } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { content } from '../constants/content';
import { fmtK, today } from '../helpers/dates';
import { STEPS_TINT, stepsOn } from '../screens/Steps';
import { useStore } from '../store';
import { Grad } from './Grad';
import { Icon } from './Icon';
import { Press } from './Press';
import { Txt } from './Txt';

export function StepsPill({ onPress, bottom }: { onPress: () => void; bottom: number }) {
  const { gym } = useStore();
  const n = stepsOn(gym.steps, today()), goal = gym.stepGoal || 8000;
  const pct = Math.min(1, n / goal), tint = STEPS_TINT;
  return (
    <Press onPress={onPress} to={0.95} style={[styles.pill, { bottom, borderColor: `${tint}55` }]} accessibilityLabel={content.steps.logTitle}>
      <Grad radius={99} stops={['#1E1E24', '#111115', '#0A0A0C']} x1={0} y1={0} x2={1} y2={1} />
      <View style={[styles.ic, { backgroundColor: `${tint}26` }]}><Footprints size={14} color={tint} strokeWidth={2.4} /></View>
      <View style={{ gap: 4 }}>
        <Txt size={12.5} font="semibold" numberOfLines={1}>{n ? fmtK(n) : content.steps.logTitle}</Txt>
        <View style={styles.bar}><View style={[styles.fill, { width: `${Math.round(pct * 100)}%`, backgroundColor: tint, opacity: pct ? 1 : 0 }]} /></View>
      </View>
      <View style={[styles.go, { backgroundColor: tint }]}><Icon name="plus" size={12} color="#0A0A0A" width={3} /></View>
    </Press>
  );
}

const styles = StyleSheet.create({
  pill: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 9, height: 46, paddingLeft: 6, paddingRight: 6, borderRadius: 99, overflow: 'hidden', borderWidth: 1, boxShadow: '0px 12px 26px -12px rgba(0,0,0,0.95)', zIndex: 18, elevation: 18 },
  ic: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  bar: { width: 70, height: 4, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.09)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 99 },
  go: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginLeft: 4 },
});
