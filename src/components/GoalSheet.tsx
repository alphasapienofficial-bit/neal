// Adding habits starts with a goal. Pick one to see the habits it adds, untick any you don't
// want, then confirm. Or add your own habit by hand.
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { askToNotify, canNotify } from '../api/notifications';
import { content } from '../constants/content';
import { Goal, GOALS } from '../constants/goals';
import { colors } from '../constants/theme';
import { clock, today, uid } from '../helpers/dates';
import { isTask, repText } from '../helpers/habits';
import { useStore } from '../store';
import { Grad } from './Grad';
import { FREE_ITEMS } from './HabitSheet';
import { Icon } from './Icon';
import { Press } from './Press';
import { Sheet } from './Sheet';
import { Txt } from './Txt';
import { Btn } from './ui';

const G = content.goals;

export function GoalSheet({ onClose, onManual }: { onClose: () => void; onManual: () => void }) {
  const { habits, setHabits, pro, openPro, toast, celebrate } = useStore();
  const [goal, setGoal] = useState<Goal | null>(null);
  const [on, setOn] = useState<boolean[]>([]);
  const have = habits.habits.filter((h) => !isTask(h));
  const exists = (n: string) => have.some((h) => h.name.toLowerCase() === n.toLowerCase());

  const choose = (g: Goal) => { setGoal(g); setOn(g.habits.map((h) => !exists(h.name))); };
  const picked = goal ? goal.habits.filter((h, i) => on[i] && !exists(h.name)) : [];

  const confirm = async (close: () => void) => {
    if (!goal || !picked.length) return;
    if (!pro && have.length + picked.length > FREE_ITEMS) { openPro(content.pro.habitLimit); return; }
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
    <Sheet tall={!!goal} onClose={onClose} eyebrow={goal ? G.preview : G.eyebrow} title={goal ? goal.title : G.title}
      footer={(close) => goal ? (
        <View style={styles.foot}>
          <Btn label={content.common.back} kind="ghost" onPress={() => setGoal(null)} style={{ flex: 1 }} />
          <Btn label={G.confirm(picked.length)} disabled={!picked.length} locked={!pro && have.length + picked.length > FREE_ITEMS} onPress={() => confirm(close)} style={{ flex: 1.6 }} />
        </View>
      ) : (
        <Btn label={G.manual} kind="ghost" icon="edit" onPress={() => { close(); setTimeout(onManual, 260); }} />
      )}
    >
      {!goal ? (
        <View style={{ gap: 10 }}>
          {GOALS.map((g) => (
            <Press key={g.id} onPress={() => choose(g)} to={0.98} style={styles.goal} accessibilityLabel={g.title}>
              <View style={styles.goalIc}><Grad radius={16} /><Icon name={g.icon} size={20} color={colors.onAccent} width={2.4} /></View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt size={16} font="bold">{g.title}</Txt>
                <Txt size={12.5} color={colors.muted}>{g.sub}</Txt>
              </View>
              <Icon name="chev" size={18} color={colors.muted} />
            </Press>
          ))}
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          <Txt size={13.5} color={colors.muted}>{G.previewText}</Txt>
          {goal.habits.map((h, i) => {
            const dup = exists(h.name), sel = on[i] && !dup;
            return (
              <Press key={h.name} disabled={dup} onPress={() => setOn((o) => o.map((x, j) => (j === i ? !x : x)))} to={0.98} style={[styles.item, sel && styles.itemOn, dup && { opacity: 0.5 }]} accessibilityRole="checkbox" accessibilityState={{ checked: sel }}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Txt size={15} font="semibold">{h.name}</Txt>
                  <Txt size={12} color={colors.muted}>{dup ? G.already : `${clock(h.time)} · ${h.goal ? `${h.goal} times a day` : repText(h.rep)}`}</Txt>
                  <Txt size={12} color={colors.accentSoft}>{h.why}</Txt>
                </View>
                <View style={[styles.box, sel && styles.boxOn]}>{sel ? <Icon name="check" size={14} color={colors.white} width={3.2} /> : null}</View>
              </Press>
            );
          })}
          {!pro ? <Txt size={12.5} color={colors.muted}>{G.freeNote(Math.max(0, FREE_ITEMS - have.length))}</Txt> : null}
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  goal: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 22, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  goalIc: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 8px 20px -8px rgba(106,76,240,0.9)' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  itemOn: { borderColor: 'rgba(165,139,255,0.5)', backgroundColor: 'rgba(165,139,255,0.06)' },
  box: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surf3 },
  boxOn: { backgroundColor: '#000', borderColor: colors.accent },
  foot: { flexDirection: 'row', gap: 10 },
});
