// "Before we start": the first time you open Start workout, this asks what equipment you have and what
// you're training for, so Choose a plan can show the plans that fit. You can change it later from there.
import { BicepsFlexed, Building2, Dumbbell, Flame, HeartPulse, PersonStanding, Weight } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { content } from '../../constants/content';
import { colors } from '../../constants/theme';
import { Equip, Goal } from '../../constants/types';
import { useStore } from '../../store';
import { Icon } from '../Icon';
import { Press } from '../Press';
import { Sheet } from '../Sheet';
import { Txt } from '../Txt';
import { Btn } from '../ui';

const T = content.trainSetup;
export const EQUIP: { id: Equip; Ic: typeof Dumbbell }[] = [
  { id: 'none', Ic: PersonStanding }, { id: 'db', Ic: Dumbbell }, { id: 'bb', Ic: Weight }, { id: 'gym', Ic: Building2 },
];
export const GOALS: { id: Goal; Ic: typeof Dumbbell }[] = [{ id: 'muscle', Ic: BicepsFlexed }, { id: 'fat', Ic: Flame }, { id: 'fit', Ic: HeartPulse }];

export function TrainSetup({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { prefs, setPrefs } = useStore();
  const [eq, setEq] = useState<Equip | null>(prefs.train?.eq || null);
  const [goals, setGoals] = useState<Goal[]>(prefs.train?.goals || []);
  const ok = !!eq && goals.length > 0;
  const flip = (g: Goal) => setGoals((x) => (x.includes(g) ? x.filter((y) => y !== g) : [...x, g]));
  const save = (close: () => void) => {
    if (!eq || !goals.length) return;
    setPrefs((p) => { p.train = { eq, goals: GOALS.map((g) => g.id).filter((g) => goals.includes(g)) }; });
    close();
    setTimeout(onSaved, 280);
  };
  return (
    <Sheet tall onClose={onClose} eyebrow={T.eyebrow} title={T.title} footer={(close) => <Btn label={T.save} disabled={!ok} onPress={() => save(close)} />}>
      <Txt size={14} font="semibold">{T.equipQ}</Txt>
      <View style={{ gap: 8 }}>
        {EQUIP.map(({ id, Ic }) => {
          const on = eq === id;
          return (
            <Press key={id} onPress={() => setEq(id)} to={0.98} style={[styles.opt, on && styles.optOn]} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={T.equip[id]}>
              <View style={[styles.ic, on && styles.icOn]}><Ic size={20} color={on ? '#000000' : colors.fg} strokeWidth={2.1} /></View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt size={15} font="semibold">{T.equip[id]}</Txt>
                <Txt size={12} color={colors.muted} numberOfLines={1}>{T.equipSub[id]}</Txt>
              </View>
              <View style={[styles.radio, on && styles.radioOn]}>{on ? <View style={styles.radioDot} /> : null}</View>
            </Press>
          );
        })}
      </View>
      <View style={{ gap: 4 }}>
        <Txt size={14} font="semibold">{T.goalQ}</Txt>
        <Txt size={12} color={colors.muted}>{T.goalHint}</Txt>
      </View>
      <View style={styles.goals}>
        {GOALS.map(({ id, Ic }) => {
          const on = goals.includes(id);
          return (
            <Press key={id} onPress={() => flip(id)} to={0.96} style={[styles.goal, on && styles.goalOn]} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={T.goal[id]}>
              <Ic size={22} color={on ? '#000000' : colors.fg} strokeWidth={2.1} />
              <Txt size={13} font="semibold" color={on ? '#000000' : colors.fg} center>{T.goal[id]}</Txt>
              {on ? <View style={styles.tick}><Icon name="check" size={10} color="#FFFFFF" width={3.4} /></View> : null}
            </Press>
          );
        })}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  opt: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  optOn: { borderColor: '#FFFFFF', backgroundColor: 'rgba(255,255,255,0.06)' },
  ic: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  icOn: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.lineHi, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: '#FFFFFF' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FFFFFF' },
  goals: { flexDirection: 'row', gap: 8 },
  goal: { flex: 1, alignItems: 'center', gap: 8, paddingVertical: 16, paddingHorizontal: 6, borderRadius: 18, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  goalOn: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
  tick: { position: 'absolute', top: 8, right: 8, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000' },
});
