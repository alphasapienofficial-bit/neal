// Focus home: a second look for Home, switched on in the menu. Instead of a checklist it shows what you got
// done today as results (minutes moved, calm, focused and habits kept), then one thing to do now in a big
// card: a workout, meditation, breath work, a focus session or a habit that is due. Start it or mark it done
// and the next one slides in. "Later" moves it to the back. Below, what comes next and what is already done.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Vibration, View } from 'react-native';
import { MenuButton } from '../components/Chrome';
import { Grad } from '../components/Grad';
import { GradText } from '../components/GradText';
import { HabitSheet } from '../components/HabitSheet';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { content } from '../constants/content';
import { colors, VIOLET } from '../constants/theme';
import { Habit, Tab } from '../constants/types';
import { greeting, today } from '../helpers/dates';
import { getPlan } from '../helpers/gym';
import { isTask, status, toggle } from '../helpers/habits';
import { useStore } from '../store';
import { ESSENTIALS, EssId, fromSession, Glow, GOLD, handOf, HEAD_GRAD, IconC } from './Home';

const F = content.focusHome;
const GREEN = '#22C55E';
// daily goals for the results
const GOAL = { move: 30, calm: 10, focus: 50 };

type Item =
  | { kind: 'ess'; id: EssId; key: string; title: string; sub: string; tab: Tab; Ic: IconC; tint: string; order: number; urgent?: false }
  | { kind: 'habit'; key: string; h: Habit; title: string; sub: string; tint: string; order: number; urgent: boolean };

export function FocusHomeScreen({ onOpen, onMenu, onAddHabit, top, bottom }: { onOpen: (t: Tab) => void; onMenu: () => void; onAddHabit: () => void; top: number; bottom: number }) {
  const { habits, setHabits, toast, celebrate, gym, calm, focus, prefs, pro } = useStore();
  const [heroH, setHeroH] = useState(0);
  const [later, setLater] = useState<string[]>([]); // keys moved to the back today
  const [pick, setPick] = useState<string | null>(null); // a row tapped to bring it to Now
  const [editing, setEditing] = useState<Habit | null>(null);
  const k = today();
  const greetWords = content.greet[greeting()].split(' ');
  const essDone = (id: EssId) => handOf(prefs, k)[id] ?? fromSession(id, k, gym, calm, focus);

  // today's results
  const moved = Math.round(gym.hist.filter((h) => h.d === k).reduce((a, h) => a + (h.dur || 0), 0) / 60);
  const calmMin = Math.round(calm[k]?.min || 0);
  const focused = Math.round(focus.hist?.[k]?.min ?? (focus.day?.d === k ? focus.day.min : 0) ?? 0);
  const mine = habits.habits.filter((h) => !isTask(h)).map((h) => status(habits, h)).filter((s) => s.due || s.done);
  const kept = mine.filter((s) => s.done).length;

  // what to do, in order: habits due by now, then the sessions, then later and untimed habits
  const now = Date.now();
  const plan = pro && gym.active ? getPlan(gym, gym.active) : undefined;
  const essSub: Record<EssId, string> = {
    workout: plan ? F.workoutPlan(plan.days[plan.next || 0]?.name || plan.name) : F.workoutSub,
    meditate: F.meditateSub,
    breathe: F.breatheSub,
    focus: F.focusSub,
  };
  const all: Item[] = [
    ...ESSENTIALS.map((e, i): Item => ({ kind: 'ess', id: e.id, key: `e:${e.id}`, title: F.ess[e.id], sub: essSub[e.id], tab: e.tab, Ic: e.Ic, tint: e.tint, order: 100 + i })),
    ...mine.map((s): Item => ({
      kind: 'habit', key: `h:${s.h.id}`, h: s.h, title: s.h.name, sub: s.tag || s.when || F.anyTime, tint: '#C4B5FD', urgent: !!s.tag,
      order: s.at && s.at <= now + 3600_000 ? s.at / 1e13 : s.at ? 200 + s.at / 1e13 : 300,
    })),
  ];
  const isDone = (it: Item) => (it.kind === 'ess' ? essDone(it.id) : mine.find((s) => s.h.id === it.h.id)?.done);
  const todo = all.filter((it) => !isDone(it)).sort((a, b) => (later.indexOf(a.key) - later.indexOf(b.key)) || a.order - b.order);
  const done = all.filter((it) => isDone(it));
  const current = (pick && todo.find((x) => x.key === pick)) || todo[0];
  const rest = todo.filter((x) => x !== current);

  // the Now card springs in whenever it changes
  const pop = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, speed: 14, bounciness: 7, useNativeDriver: true }).start();
  }, [current?.key, pop]);

  const tickHabit = (h: Habit) => {
    Vibration.vibrate(20);
    const next = JSON.parse(JSON.stringify(habits));
    const x = next.habits.find((y: Habit) => y.id === h.id);
    if (!x) return;
    const res = toggle(next, x);
    setHabits(() => next);
    if (res.msg) toast(res.msg);
    if (res.party) celebrate();
  };
  const act = (it: Item) => {
    setPick(null);
    if (it.kind === 'ess') onOpen(it.tab);
    else tickHabit(it.h);
  };
  const skip = (it: Item) => { setPick(null); setLater((l) => [...l.filter((x) => x !== it.key), it.key]); };

  const results = useMemo(() => [
    { key: 'move', label: F.moved, value: moved, goal: GOAL.move, unit: F.min, tint: '#FB923C', Ic: ESSENTIALS[0].Ic },
    { key: 'calm', label: F.calm, value: calmMin, goal: GOAL.calm, unit: F.min, tint: '#A5B4FC', Ic: ESSENTIALS[1].Ic },
    { key: 'focus', label: F.focused, value: focused, goal: GOAL.focus, unit: F.min, tint: '#F87171', Ic: ESSENTIALS[3].Ic },
    { key: 'habits', label: F.kept, value: kept, goal: Math.max(1, mine.length), unit: F.of(mine.length), tint: GREEN, Ic: null },
  ], [moved, calmMin, focused, kept, mine.length]);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom + 40 }]} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { paddingTop: top }]} onLayout={(e) => setHeroH(e.nativeEvent.layout.height)}>
          <Glow height={heroH || 400} />
          <View style={styles.heroTop}>
            <View style={styles.brand}>
              <View style={styles.brandMark}><Grad radius={3} stops={GOLD} x1={0} y1={0} x2={1} y2={1} /></View>
              <GradText size={14} font="semibold" spacing={1.2} stops={GOLD}>{content.start.eyebrow.toUpperCase()}</GradText>
            </View>
            <MenuButton onPress={onMenu} />
          </View>
          <GradText size={32} font="head" lh={1.2} lead={greetWords[0] + ' '} stops={HEAD_GRAD}>{greetWords.slice(1).join(' ')}</GradText>

          {/* today's results */}
          <View style={styles.results}>
            {results.map((r) => {
              const p = Math.min(1, r.value / r.goal);
              return (
                <View key={r.key} style={styles.result} accessibilityLabel={`${r.label}: ${r.value} ${r.unit}`}>
                  <View style={styles.resultTop}>
                    <Txt size={11.5} font="semibold" color={colors.muted}>{r.label.toUpperCase()}</Txt>
                    {p >= 1 ? <Icon name="check" size={12} color={r.tint} width={3.2} /> : null}
                  </View>
                  <View style={styles.resultNum}>
                    <Txt size={26} font="display" color={r.value ? colors.fg : colors.faint}>{String(r.value)}</Txt>
                    <Txt size={12} color={colors.muted}>{r.unit}</Txt>
                  </View>
                  <View style={styles.bar}><View style={[styles.barFill, { width: `${p * 100}%`, backgroundColor: r.tint }]} /></View>
                </View>
              );
            })}
          </View>
        </View>

        {/* the one thing to do now */}
        {current ? (
          <Animated.View style={[styles.now, { transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }, { translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>
            <Grad radius={30} stops={['#1B1030', '#0B0A10']} x1={0} y1={0} x2={1} y2={1} />
            <View style={styles.nowHead}>
              <View style={[styles.nowIc, { backgroundColor: `${current.tint}22` }]}>
                {current.kind === 'ess' ? <current.Ic size={22} color={current.tint} strokeWidth={2.3} /> : <Icon name="check" size={20} color={current.tint} width={2.8} />}
              </View>
              <Txt size={12} font="bold" color="#C4B5FD" style={{ letterSpacing: 1 }}>{current.urgent ? F.now : F.upNext}</Txt>
              <View style={{ flex: 1 }} />
              <Txt size={12} color={colors.faint}>{F.left(todo.length)}</Txt>
            </View>
            <View style={{ gap: 4 }}>
              <Txt size={26} font="display" lh={1.2} numberOfLines={2}>{current.title}</Txt>
              <Txt size={14} color={colors.muted}>{current.sub}</Txt>
            </View>
            <View style={styles.nowBtns}>
              <Press onPress={() => act(current)} buzz to={0.96} style={styles.go} accessibilityLabel={current.kind === 'ess' ? F.start(current.title) : F.markDone(current.title)}>
                <Grad radius={20} stops={VIOLET} />
                <Txt size={16} font="semibold" color="#FFFFFF">{current.kind === 'ess' ? F.startBtn : F.doneBtn}</Txt>
                <Icon name={current.kind === 'ess' ? 'play' : 'check'} size={15} color="#FFFFFF" width={2.8} />
              </Press>
              {todo.length > 1 ? (
                <Press onPress={() => skip(current)} to={0.96} style={styles.later} accessibilityLabel={F.later}>
                  <Txt size={15} font="semibold" color={colors.muted}>{F.later}</Txt>
                </Press>
              ) : null}
            </View>
          </Animated.View>
        ) : (
          <View style={[styles.now, styles.allDone]}>
            <View style={styles.allTick}><Icon name="check" size={28} color="#FFFFFF" width={3.4} /></View>
            <Txt size={22} font="display" center>{F.allDone}</Txt>
            <Txt size={14} color={colors.muted} center>{F.allDoneSub}</Txt>
          </View>
        )}

        {/* what comes next */}
        {rest.length ? (
          <View style={{ gap: 8 }}>
            <Txt size={12} font="semibold" color={colors.muted} style={{ letterSpacing: 0.8 }}>{F.then.toUpperCase()}</Txt>
            {rest.map((it) => (
              <Press key={it.key} onPress={() => setPick(it.key)} onLongPress={it.kind === 'habit' ? () => setEditing(it.h) : undefined} to={0.98} style={styles.row} accessibilityLabel={F.bringUp(it.title)}>
                <View style={[styles.rowIc, { backgroundColor: `${it.tint}1C` }]}>
                  {it.kind === 'ess' ? <it.Ic size={16} color={it.tint} strokeWidth={2.3} /> : <View style={[styles.rowDot, { borderColor: it.tint }]} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Txt size={15} font="semibold" numberOfLines={1}>{it.title}</Txt>
                  <Txt size={12} color={colors.muted} numberOfLines={1}>{it.sub}</Txt>
                </View>
                <Icon name="up" size={14} color={colors.faint} width={2.4} />
              </Press>
            ))}
          </View>
        ) : null}

        {/* already done */}
        {done.length ? (
          <View style={{ gap: 8 }}>
            <Txt size={12} font="semibold" color={colors.muted} style={{ letterSpacing: 0.8 }}>{F.doneToday(done.length).toUpperCase()}</Txt>
            <View style={styles.doneWrap}>
              {done.map((it) => (
                <Press key={it.key} onPress={it.kind === 'habit' ? () => tickHabit(it.h) : () => onOpen(it.tab)} to={0.96} style={styles.doneChip} accessibilityLabel={it.title}>
                  <View style={styles.doneTick}><Icon name="check" size={10} color="#FFFFFF" width={3.6} /></View>
                  <Txt size={13} font="semibold" color="rgba(245,245,247,0.8)" numberOfLines={1}>{it.title}</Txt>
                </Press>
              ))}
            </View>
          </View>
        ) : null}

        <Press onPress={onAddHabit} buzz to={0.97} style={styles.add} accessibilityLabel={F.addHabit}>
          <Icon name="plus" size={16} color="#C4B5FD" width={2.6} />
          <Txt size={15} font="semibold" color="#C4B5FD">{F.addHabit}</Txt>
        </Press>
      </ScrollView>
      {editing ? <HabitSheet key={editing.id} habit={editing} task={false} onClose={() => setEditing(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, gap: 22, paddingHorizontal: 20 },
  hero: { marginHorizontal: -20, paddingHorizontal: 20, paddingBottom: 22, gap: 4, overflow: 'hidden', borderBottomLeftRadius: 40, borderBottomRightRadius: 40, borderWidth: 1, borderTopWidth: 0, borderColor: 'rgba(167,139,250,0.14)' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40, marginBottom: 14 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandMark: { width: 11, height: 11, borderRadius: 3, overflow: 'hidden', transform: [{ rotate: '45deg' }] },
  results: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 },
  result: { width: '48%', flexGrow: 1, gap: 6, padding: 12, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  resultTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  resultNum: { flexDirection: 'row', alignItems: 'baseline', gap: 5 },
  bar: { height: 4, borderRadius: 2, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.08)' },
  barFill: { height: 4, borderRadius: 2 },
  now: { gap: 16, padding: 20, borderRadius: 30, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(167,139,250,0.3)', boxShadow: '0px 18px 40px -16px rgba(124,58,237,0.55)' },
  nowHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nowIc: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  nowBtns: { flexDirection: 'row', gap: 10 },
  go: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 54, borderRadius: 20, overflow: 'hidden' },
  later: { height: 54, paddingHorizontal: 20, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  allDone: { alignItems: 'center', backgroundColor: 'rgba(34,197,94,0.06)', borderColor: 'rgba(34,197,94,0.35)', boxShadow: 'none' },
  allTick: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: GREEN },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, backgroundColor: '#0D0D10', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  rowIc: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2 },
  doneWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  doneChip: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 36, paddingLeft: 8, paddingRight: 12, borderRadius: 99, backgroundColor: 'rgba(34,197,94,0.1)', borderWidth: 1, borderColor: 'rgba(34,197,94,0.3)', maxWidth: '100%' },
  doneTick: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: GREEN },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(196,181,253,0.45)', backgroundColor: 'rgba(124,58,237,0.06)' },
});
