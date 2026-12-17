// Adding habits starts with a goal: tall cards in a horizontal row. Picking one plays a short
// "building your plan" animation, then the habits appear one by one to review and save.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { askToNotify, canNotify } from '../api/notifications';
import { content } from '../constants/content';
import { Goal, GOALS as ALL_GOALS } from '../constants/goals';
import { ESS_RE } from '../helpers/essentials';
import { colors, VIOLET } from '../constants/theme';
import { clock, today, uid } from '../helpers/dates';
import { isTask, repText } from '../helpers/habits';
import { useStore } from '../store';
import { Grad, Shine } from './Grad';
import { FREE_ITEMS } from './HabitSheet';
import { Icon } from './Icon';
import { Press } from './Press';
import { Sheet } from './Sheet';
import { Label, Txt } from './Txt';
import { Btn } from './ui';

// Workout and Meditate live in Essentials, so goals don't suggest them
const clean = (g: Goal): Goal => ({ ...g, habits: g.habits.filter((h) => !ESS_RE.test(h.name)) });
const GOALS = ALL_GOALS.map(clean);

const G = content.goals;
type Stage = 'pick' | 'gen' | 'review';

// The pulsing orb and changing lines while the plan is "built".
function Building({ goal, onDone }: { goal: Goal; onDone: () => void }) {
  const pulse = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const [line, setLine] = useState(0);
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
    ]));
    loop.start();
    Animated.timing(spin, { toValue: 1, duration: 1800, easing: Easing.linear, useNativeDriver: true }).start();
    const a = setTimeout(() => setLine(1), 600), b = setTimeout(() => setLine(2), 1200), c = setTimeout(onDone, 1800);
    return () => { loop.stop(); clearTimeout(a); clearTimeout(b); clearTimeout(c); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={styles.build}>
      <View style={styles.orbWrap}>
        <Animated.View style={[styles.halo, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.7] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.25] }) }] }]} />
        <Animated.View style={[styles.orb, { transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }, { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }] }]}>
          <Grad radius={40} />
          <Shine radius={40} alpha={0.5} />
          <Icon name="spark" size={34} color={colors.onAccent} />
        </Animated.View>
      </View>
      <Txt size={19} font="display" center>{G.building(goal.short)}</Txt>
      <Txt size={13.5} color={colors.muted} center>{G.steps[line]}</Txt>
    </View>
  );
}

// One habit in the review list, sliding in after the one before it.
function Reveal({ i, children }: { i: number; children: React.ReactNode }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(t, { toValue: 1, duration: 380, delay: i * 110, easing: Easing.out(Easing.back(1.3)), useNativeDriver: true }).start(); }, [i, t]);
  return <Animated.View style={{ opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }}>{children}</Animated.View>;
}

export function GoalSheet({ onClose, onManual, start }: { onClose: () => void; onManual: () => void; start?: Goal }) {
  const { habits, setHabits, pro, openPro, toast, celebrate } = useStore();
  const have = habits.habits.filter((h) => !isTask(h));
  const exists = (n: string) => have.some((h) => h.name.toLowerCase() === n.toLowerCase());
  // opened from a goal idea: straight to building that goal's habits
  const [goal, setGoal] = useState<Goal | null>(start ? clean(start) : null);
  const [stage, setStage] = useState<Stage>(start ? 'gen' : 'pick');
  const [on, setOn] = useState<boolean[]>(start ? clean(start).habits.map((h) => !exists(h.name)) : []);

  const choose = (g0: Goal) => { const g = clean(g0); setGoal(g); setOn(g.habits.map((h) => !exists(h.name))); setStage('gen'); };
  const picked = goal ? goal.habits.filter((h, i) => on[i] && !exists(h.name)) : [];
  const over = !pro && have.length + picked.length > FREE_ITEMS;

  const save = async (close: () => void) => {
    if (!goal || !picked.length) return;
    if (over) { openPro(content.pro.habitLimit); return; }
    const t = today();
    setHabits((d) => {
      picked.forEach((h) => d.habits.push({ id: uid(), name: h.name, kind: 'h', time: h.time, rep: h.rep, next: t, log: {}, ...(h.goal ? { goal: h.goal } : {}) }));
    });
    toast(G.added(picked.length));
    celebrate();
    close();
    if (!(await canNotify())) askToNotify();
  };

  return (
    <Sheet
      tall={stage !== 'pick'}
      onClose={onClose}
      eyebrow={stage === 'review' ? G.preview : G.eyebrow}
      title={stage === 'pick' ? G.title : goal?.title}
      footer={stage === 'review' ? (close) => (
        <View style={styles.foot}>
          <Btn label={content.common.back} kind="ghost" onPress={() => setStage('pick')} style={{ flex: 1 }} />
          <Btn label={G.confirm(picked.length)} disabled={!picked.length} locked={over} onPress={() => save(close)} style={{ flex: 1.6 }} />
        </View>
      ) : undefined}
    >
      {(close) => stage === 'pick' ? (
        <View style={{ gap: 16 }}>
          {/* your own habit: one full-width card on top */}
          <Press onPress={() => { close(); setTimeout(onManual, 260); }} to={0.97} buzz style={styles.own} accessibilityLabel={G.manual}>
            <Grad radius={24} stops={['#8B5CF6', '#6D28D9', '#4C1D95']} x1={0} y1={0} x2={1} y2={1} />
            <Shine radius={24} alpha={0.35} />
            <View style={styles.ownIc}><Icon name="plus" size={24} color="#4C1D95" width={3} /></View>
            <View style={{ flex: 1, gap: 3 }}>
              <Txt size={16} font="head" color="#FFFFFF">{G.ownTitle}</Txt>
              <Txt size={12.5} color="rgba(255,255,255,0.8)" lh={1.35}>{G.manualSub}</Txt>
            </View>
            <Icon name="chev" size={16} color="#FFFFFF" width={2.6} />
          </Press>
          <Label>{G.orChoose}</Label>
          {/* or a goal: tall cards in a row you swipe */}
          <FlashList
            horizontal
            data={GOALS}
            keyExtractor={(g) => g.id}
            showsHorizontalScrollIndicator={false}
            style={styles.row}
            contentContainerStyle={styles.rowIn}
            ItemSeparatorComponent={() => <View style={{ width: 10 }} />}
            renderItem={({ item: g }) => (
              <Press onPress={() => choose(g)} to={0.96} style={styles.card} accessibilityLabel={g.title}>
                <View style={styles.cardIc}><Grad radius={18} /><Shine radius={18} alpha={0.45} /><Icon name={g.icon} size={22} color={colors.onAccent} width={2.4} /></View>
                <View style={{ flex: 1 }} />
                <Txt size={18} lh={1.2} font="display" spacing={-0.02}>{g.short}</Txt>
                <Txt size={12} color={colors.muted} lh={1.35} numberOfLines={3}>{g.sub}</Txt>
                <View style={styles.count}><Icon name="spark" size={11} color={colors.accentSoft} /><Txt size={11.5} font="bold" color={colors.accentSoft}>{G.count(g.habits.length)}</Txt></View>
              </Press>
            )}
          />
        </View>
      ) : stage === 'gen' && goal ? (
        <Building goal={goal} onDone={() => setStage('review')} />
      ) : goal ? (
        <View style={{ gap: 10 }}>
          <View style={styles.ready}>
            <Icon name="spark" size={16} color={colors.accentSoft} />
            <Txt size={13.5} color={colors.fg} style={{ flex: 1 }}>{G.previewText}</Txt>
          </View>
          {goal.habits.map((h, i) => {
            const dup = exists(h.name), sel = on[i] && !dup;
            return (
              <Reveal key={h.name} i={i}>
                <Press disabled={dup} onPress={() => setOn((o) => o.map((x, j) => (j === i ? !x : x)))} to={0.98} style={[styles.item, sel && styles.itemOn, dup && { opacity: 0.5 }]} accessibilityRole="checkbox" accessibilityState={{ checked: sel }}>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Txt size={15} font="semibold">{h.name}</Txt>
                    <Txt size={12} color={colors.muted}>{dup ? G.already : `${clock(h.time)} · ${h.goal ? `${h.goal} times a day` : repText(h.rep)}`}</Txt>
                    <Txt size={12} color={colors.accentSoft}>{h.why}</Txt>
                  </View>
                  <View style={[styles.box, sel && styles.boxOn]}>{sel ? <Icon name="check" size={14} color={colors.white} width={3.2} /> : null}</View>
                </Press>
              </Reveal>
            );
          })}
          {!pro ? <Label>{G.freeNote(Math.max(0, FREE_ITEMS - have.length))}</Label> : null}
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  own: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 84, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 24, overflow: 'hidden', backgroundColor: '#6D28D9', boxShadow: '0px 14px 30px -14px rgba(124,58,237,0.9)' },
  ownIc: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.94)' },
  row: { marginHorizontal: -20 },
  rowIn: { paddingHorizontal: 20, paddingBottom: 6 },
  card: { width: 150, height: 220, padding: 14, gap: 6, borderRadius: 24, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line},
  cardIc: { width: 48, height: 48, borderRadius: 18, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 8px 20px -8px rgba(229,229,229,0.41)' },
  count: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  manual: { overflow: 'hidden', borderWidth: 0, backgroundColor: 'transparent', boxShadow: '0px 0px 22px 0px rgba(124,58,237,0.5)' },
  div: { width: 1, height: 160, alignSelf: 'center', backgroundColor: 'rgba(255,255,255,0.16)' },
  manualIc: { backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', boxShadow: 'none' },
  build: { alignItems: 'center', gap: 10, paddingVertical: 40 },
  orbWrap: { width: 140, height: 140, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  halo: { position: 'absolute', width: 130, height: 130, borderRadius: 65, backgroundColor: 'rgba(247,247,247,0.16)' },
  orb: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 16px 40px -10px rgba(229,229,229,0.43)' },
  ready: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 16, backgroundColor: 'rgba(247,247,247,0.04)', borderWidth: 1, borderColor: 'rgba(247,247,247,0.11)' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  itemOn: { borderColor: 'rgba(247,247,247,0.23)', backgroundColor: 'rgba(247,247,247,0.03)' },
  box: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surf3 },
  boxOn: { backgroundColor: '#000', borderColor: colors.accent },
  foot: { flexDirection: 'row', gap: 10 },
});
