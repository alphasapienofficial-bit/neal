// Habit map: a second look for Home, switched on from the menu. Revybe and the greeting at the top, then
// "Habits" in a tile in the middle of a dashed ring with six chips around it: Workout (top left) and
// Meditate (top right), and four places for your own habits. An empty place adds a habit; a filled one
// ticks it (hold to edit). Below, cards for Pomodoro, Breathe, Calories and Sleep.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { MenuButton } from '../components/Chrome';
import { Grad } from '../components/Grad';
import { GradText } from '../components/GradText';
import { FREE_ITEMS, HabitSheet } from '../components/HabitSheet';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { content } from '../constants/content';
import { colors, VIOLET } from '../constants/theme';
import { Habit, Tab } from '../constants/types';
import { greeting, today } from '../helpers/dates';
import { isTask, status, toggle } from '../helpers/habits';
import { useStore } from '../store';
import { APPS, EssId, fromSession, Glow, GOLD, handOf, HEAD_GRAD } from './Home';

const M = content.habitMap;
const GREEN = '#22C55E';
const SLOTS = 4; // places for your own habits around the ring

export function HabitMapScreen({ onOpen, onMenu, top, bottom }: { onOpen: (t: Tab) => void; onMenu: () => void; top: number; bottom: number }) {
  const { habits, setHabits, toast, celebrate, gym, calm, focus, prefs, pro, openPro } = useStore();
  const { width } = useWindowDimensions();
  const [heroH, setHeroH] = useState(0);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [adding, setAdding] = useState(false); // the add habit form, straight to typing your own
  const mineAll = habits.habits.filter((h) => !isTask(h)).length;
  const add = () => (!pro && mineAll >= FREE_ITEMS ? openPro(content.pro.habitLimit) : setAdding(true));
  const k = today();
  const greetWords = content.greet[greeting()].split(' ');
  const essDone = (id: EssId) => handOf(prefs, k)[id] ?? fromSession(id, k, gym, calm, focus);
  const mine = habits.habits.filter((h) => !isTask(h)).slice(0, SLOTS).map((h) => status(habits, h));

  const tick = (h: Habit) => {
    Vibration.vibrate(20);
    const next = JSON.parse(JSON.stringify(habits));
    const x = next.habits.find((y: Habit) => y.id === h.id);
    if (!x) return;
    const res = toggle(next, x);
    setHabits(() => next);
    if (res.msg) toast(res.msg);
    if (res.party) celebrate();
  };

  // the ring's size and the six places around it (left column, right column; top, middle, bottom rows)
  const W = width - 40, H = Math.min(W * 0.95, 380), R = Math.min(W, H) * 0.36;
  const chipW = Math.min(140, (W - 140) / 2); // never reaches the middle tile
  const rows = [H * 0.1, H * 0.5, H * 0.9];
  const place = (side: 0 | 1, row: number) => {
    const inset = row === 1 ? 0 : W * 0.05; // the middle row sits out at the edges, like a ring
    return { top: rows[row] - 22, ...(side ? { right: inset } : { left: inset }), width: chipW };
  };
  const ess: { id: EssId; tab: Tab; label: string }[] = [
    { id: 'workout', tab: 'workout', label: M.workout },
    { id: 'meditate', tab: 'meditate', label: M.meditate },
  ];
  const own = [0, 1, 2, 3].map((i) => mine[i] || null);
  const ownPlace: [0 | 1, number][] = [[0, 1], [1, 1], [0, 2], [1, 2]];
  const done = ess.filter((e) => essDone(e.id)).length + mine.filter((s) => s.done).length;
  const total = ess.length + mine.length;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom + 40 }]} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { paddingTop: top }]} onLayout={(e) => setHeroH(e.nativeEvent.layout.height)}>
          <Glow height={heroH || 300} />
          <View style={styles.heroTop}>
            <View style={styles.brand}>
              <View style={styles.brandMark}><Grad radius={3} stops={GOLD} x1={0} y1={0} x2={1} y2={1} /></View>
              <GradText size={14} font="semibold" spacing={1.2} stops={GOLD}>{content.start.eyebrow.toUpperCase()}</GradText>
            </View>
            <MenuButton onPress={onMenu} />
          </View>
          <GradText size={32} font="head" lh={1.2} lead={greetWords[0] + ' '} stops={HEAD_GRAD}>{greetWords.slice(1).join(' ')}</GradText>
        </View>

        {/* the map */}
        <View style={{ height: H }}>
          <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Circle cx={W / 2} cy={H / 2} r={R} stroke="rgba(167,139,250,0.45)" strokeWidth={1.5} strokeDasharray="4 7" strokeLinecap="round" fill="none" />
            <Circle cx={W / 2} cy={H / 2} r={R * 0.7} fill="rgba(124,58,237,0.06)" />
          </Svg>
          <View style={[styles.tile, { left: W / 2 - 64, top: H / 2 - 64 }]} accessibilityLabel={M.center}>
            <Grad radius={30} stops={VIOLET} x1={0} y1={0} x2={1} y2={1} />
            {[{ top: 12, left: 12, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 12 }, { top: 12, right: 12, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 12 }, { bottom: 12, left: 12, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 12 }, { bottom: 12, right: 12, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 12 }].map((c, i) => (
              <View key={i} pointerEvents="none" style={[styles.corner, c]} />
            ))}
            <Txt size={18} font="display" color="#FFFFFF">{M.center}</Txt>
            <Txt size={12} font="semibold" color="rgba(255,255,255,0.75)">{M.doneOf(done, total)}</Txt>
          </View>

          {ess.map((e, i) => {
            const on = essDone(e.id);
            return (
              <Press key={e.id} onPress={() => onOpen(e.tab)} to={0.95} style={[styles.chip, on && styles.chipOn, place(i ? 1 : 0, 0)]} accessibilityLabel={`${e.label}${on ? `, ${M.done}` : ''}`}>
                <Dot on={on} />
                <Txt size={14} font="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>{e.label}</Txt>
              </Press>
            );
          })}

          {own.map((s, i) => {
            const [side, row] = ownPlace[i];
            if (!s) {
              return (
                <Press key={`add${i}`} onPress={add} buzz to={0.95} style={[styles.chip, styles.chipAdd, place(side, row)]} accessibilityLabel={M.add}>
                  <Icon name="plus" size={14} color="#C4B5FD" width={2.8} />
                  <Txt size={14} font="semibold" color="#C4B5FD">{M.add}</Txt>
                </Press>
              );
            }
            const off = !s.due && !s.done;
            return (
              <Press key={s.h.id} onPress={() => tick(s.h)} onLongPress={() => setEditing(s.h)} delayLongPress={300} disabled={off} to={0.95} style={[styles.chip, s.done && styles.chipOn, off && { opacity: 0.5 }, place(side, row)]} accessibilityRole="checkbox" accessibilityState={{ checked: s.done, disabled: off }} accessibilityLabel={s.h.name}>
                <Dot on={s.done} />
                <Txt size={14} font="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>{s.h.name}</Txt>
              </Press>
            );
          })}
        </View>
        <Txt size={12} color={colors.faint} center>{M.hint}</Txt>

        {/* the other apps */}
        <View style={styles.apps}>
          {APPS.filter((a) => ['focus', 'breathe', 'food', 'sleep'].includes(a.tab)).map((a) => (
            <Press key={a.tab} onPress={() => onOpen(a.tab)} to={0.96} style={[styles.app, { borderColor: `${a.tint}38` }]} accessibilityLabel={a.name}>
              <View style={[styles.appIc, { backgroundColor: `${a.tint}22` }]}><a.Ic size={20} color={a.tint} strokeWidth={2.3} /></View>
              <Txt size={15} font="semibold" numberOfLines={1} style={{ flex: 1 }}>{a.name.replace('Track ', '')}</Txt>
              <Icon name="chev" size={13} color={colors.faint} width={2.6} />
            </Press>
          ))}
        </View>
      </ScrollView>
      {adding ? <HabitSheet habit={null} task={false} onClose={() => setAdding(false)} /> : null}
      {editing ? <HabitSheet key={editing.id} habit={editing} task={false} onClose={() => setEditing(null)} /> : null}
    </View>
  );
}

// a small round status: an empty ring, or a green tick when done today
function Dot({ on }: { on: boolean }) {
  return (
    <View style={[styles.dot, on && styles.dotOn]}>
      {on ? <Icon name="check" size={10} color="#FFFFFF" width={3.6} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, gap: 22, paddingHorizontal: 20 },
  hero: { marginHorizontal: -20, paddingHorizontal: 20, paddingBottom: 24, gap: 4, overflow: 'hidden', borderBottomLeftRadius: 40, borderBottomRightRadius: 40, borderWidth: 1, borderTopWidth: 0, borderColor: 'rgba(167,139,250,0.14)' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40, marginBottom: 14 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandMark: { width: 11, height: 11, borderRadius: 3, overflow: 'hidden', transform: [{ rotate: '45deg' }] },
  tile: { position: 'absolute', width: 128, height: 128, borderRadius: 30, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', gap: 2, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', boxShadow: '0px 14px 40px -10px rgba(124,58,237,0.7)' },
  corner: { position: 'absolute', width: 22, height: 22, borderColor: 'rgba(255,255,255,0.55)' },
  chip: { position: 'absolute', height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 10, borderRadius: 14, backgroundColor: '#0E0E12', borderWidth: 1.5, borderColor: 'rgba(167,139,250,0.55)' },
  chipOn: { borderColor: GREEN, backgroundColor: 'rgba(34,197,94,0.1)' },
  chipAdd: { borderStyle: 'dashed', borderColor: 'rgba(196,181,253,0.5)', backgroundColor: 'rgba(124,58,237,0.06)' },
  dot: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)' },
  dotOn: { backgroundColor: GREEN, borderColor: GREEN },
  apps: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  app: { width: '48%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10, height: 60, paddingHorizontal: 12, borderRadius: 20, backgroundColor: '#0D0D10', borderWidth: 1 },
  appIc: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
