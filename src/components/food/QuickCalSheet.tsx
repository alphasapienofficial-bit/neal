// Home's "Log calories": pick a meal, type the calories, Save. "Healthy calories" opens the full tracker.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ArrowUpRight, Flame } from 'lucide-react-native';
import { content } from '../../constants/content';
import { colors } from '../../constants/theme';
import { fmtK, today } from '../../helpers/dates';
import { balance, mealName, mealNow, mealsOn } from '../../helpers/food';
import { useStore } from '../../store';
import { Press } from '../Press';
import { Sheet } from '../Sheet';
import { Label, Txt } from '../Txt';
import { Btn, Chip, Field } from '../ui';

const Q = content.quickCal;

export function QuickCalSheet({ onClose, onTracker }: { onClose: () => void; onTracker: () => void }) {
  const { food, setFood, gym, profile, toast } = useStore();
  const k = today();
  const meals = mealsOn(food, k);
  const [meal, setMeal] = useState(meals.includes(mealNow()) ? mealNow() : meals[0]);
  const [kcal, setKcal] = useState('');
  const b = balance(food, gym, profile, k);
  const save = (close: () => void) => {
    const n = Math.round(Number(kcal));
    if (!n || n < 1 || n > 10000) { toast(Q.enter); return; }
    setFood((d) => { d.quick = d.quick || {}; d.quick[k] = d.quick[k] || {}; d.quick[k][meal] = (d.quick[k][meal] || 0) + n; });
    toast(Q.saved(fmtK(n), mealName(food, meal)));
    close();
  };
  return (
    <Sheet onClose={onClose} eyebrow={Q.eaten(fmtK(b.eaten))} title={Q.title} footer={(close) => (
      <View style={{ gap: 10 }}>
        <Btn label={Q.save} onPress={() => save(close)} />
        <Press to={0.97} onPress={() => { close(); setTimeout(onTracker, 260); }} style={styles.link} accessibilityLabel={Q.healthy}>
          <Flame size={17} color="#FBBF24" />
          <Txt size={14.5} font="bold" style={{ flex: 1 }}>{Q.healthy}</Txt>
          <Txt size={12.5} color={colors.muted}>{Q.healthySub}</Txt>
          <ArrowUpRight size={18} color={colors.fg} />
        </Press>
      </View>
    )}>
      <View style={{ gap: 10 }}>
        <Label>{Q.meal}</Label>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }}>
          {meals.map((m) => <Chip key={m} label={mealName(food, m)} on={m === meal} onPress={() => setMeal(m)} />)}
        </ScrollView>
      </View>
      <View style={{ gap: 10 }}>
        <Label>{Q.kcal}</Label>
        <Field big value={kcal} onChangeText={(v) => setKcal(v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" maxLength={5} placeholder="0" />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  link: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, paddingHorizontal: 16, borderRadius: 16, backgroundColor: 'rgba(251,191,36,0.08)', borderWidth: 1, borderColor: 'rgba(251,191,36,0.3)' },
});
