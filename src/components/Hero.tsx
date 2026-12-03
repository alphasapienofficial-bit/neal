// The glassy card at the top of Home: the date, today's habits, and how the day is going.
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

export function Hero({ onBurn, onFocus, onWorkout, onTasks }: { onBurn: () => void; onFocus: () => void; onWorkout: () => void; onTasks: () => void }) {
  const { habits, gym, focus } = useStore();
  const now = new Date();
  const { d, n } = dayCount(habits);
  const tasksOpen = habits.habits.filter(isTask).map((h) => status(habits, h)).filter((s) => s.due && !s.done).length;
  const f = focusedToday(focus);
  const tiles = [
    { icon: 'flame', value: fmtK(burnOn(gym)), label: T.burnt, onPress: onBurn, plus: true },
    { icon: 'timer', value: String(f.min), label: T.focused, onPress: onFocus },
    { icon: 'dumbbell', value: String(weekCount(gym)), label: T.workouts(weekCount(gym)), onPress: onWorkout },
    { icon: 'check', value: String(tasksOpen), label: T.tasks(tasksOpen), onPress: onTasks },
  ];
  return (
    <View style={styles.card}>
      {/* the light the glass sits on */}
      <Glow radius={30} spots={[
        { x: 92, y: -5, r: 62, color: '#B9A4FF', a: 0.5 },
        { x: 0, y: 105, r: 70, color: '#5B3FE0', a: 0.55 },
        { x: 60, y: 60, r: 40, color: '#8E6CFF', a: 0.18 },
      ]} />
      <View pointerEvents="none" style={styles.frost} />
      <View pointerEvents="none" style={styles.ringDeco} />
      <View pointerEvents="none" style={styles.ringDeco2} />

      <View style={styles.head}>
        <Label color="rgba(255,255,255,0.75)">{`${WEEKDAY[now.getDay()]} · ${now.getDate()} ${MON[now.getMonth()]}`}</Label>
        {n && d >= n ? (
          <View style={styles.donePill}>
            <Icon name="check" size={12} color={colors.onAccent} width={3.4} />
            <Txt size={11.5} font="bold" color={colors.onAccent}>All done</Txt>
          </View>
        ) : null}
      </View>
      <View style={styles.big}>
        <Txt size={46} lh={1.05} font="display" spacing={-0.04} color={colors.white}>{`${d}/${n}`}</Txt>
        <View style={{ flex: 1, paddingBottom: 6 }}>
          <Txt size={15} font="semibold" color="rgba(255,255,255,0.9)">habits done</Txt>
          <Txt size={13} color="rgba(255,255,255,0.65)">{T.left(d, n)}</Txt>
        </View>
      </View>
      {/* one segment per habit due today */}
      {n ? (
        <View style={styles.bar}>
          {Array.from({ length: n }, (_, i) => (
            <View key={i} style={[styles.seg, i < d && styles.segOn]}>{i < d ? <Grad radius={99} stops={['#FFFFFF', '#E4DCFF']} x2={1} y2={0} /> : null}</View>
          ))}
        </View>
      ) : null}
      <View style={styles.grid}>
        {tiles.map((t) => (
          <Press key={t.label} onPress={t.onPress} to={0.97} style={styles.tile} accessibilityLabel={`${t.value} ${t.label}`}>
            <View style={styles.ic}><Icon name={t.icon} size={17} color={colors.white} width={2.2} /></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt size={18} font="display" lh={1.15} color={colors.white} numberOfLines={1}>{t.value}</Txt>
              <Txt size={11} lh={1.25} color="rgba(255,255,255,0.7)" numberOfLines={1}>{t.label}</Txt>
            </View>
            {t.plus ? <Icon name="plus" size={15} color="rgba(255,255,255,0.75)" width={2.4} /> : null}
          </Press>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 30, padding: 18, gap: 14, overflow: 'hidden',
    backgroundColor: 'rgba(28,22,52,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', borderTopColor: 'rgba(255,255,255,0.28)',
    boxShadow: '0px 24px 50px -22px rgba(106,76,240,0.75)',
  },
  frost: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.045)' },
  ringDeco: { position: 'absolute', width: 230, height: 230, borderRadius: 115, right: -95, top: -115, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  ringDeco2: { position: 'absolute', width: 320, height: 320, borderRadius: 160, right: -140, top: -160, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 22 },
  donePill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, height: 24, borderRadius: 99, backgroundColor: '#E4DCFF' },
  big: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  bar: { flexDirection: 'row', gap: 5 },
  seg: { flex: 1, height: 6, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.16)' },
  segOn: { boxShadow: '0px 0px 10px rgba(228,220,255,0.6)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: {
    width: '46%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 11, borderRadius: 18,
    backgroundColor: 'rgba(10,4,40,0.32)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)',
  },
  ic: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)' },
});
