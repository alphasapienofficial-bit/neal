// Food, kept simple: a glass card for today's calories against your target, three meal boxes
// (breakfast, lunch, dinner) where you just type the calories, and recipes in a row underneath.
import { Coffee, Moon, Sun } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { MaintSheet, MaintWizard } from '../components/food/CalorieSheets';
import { RecipeForm, RecipeSheet } from '../components/food/RecipeSheets';
import { Grad } from '../components/Grad';
import { Icon } from '../components/Icon';
import { Obsidian } from '../components/Obsidian';
import { Press } from '../components/Press';
import { Label, Txt } from '../components/Txt';
import { VegMark } from '../components/ui';
import { content } from '../constants/content';
import { RECIPES } from '../constants/recipes';
import { colors, font } from '../constants/theme';
import { Recipe } from '../constants/types';
import { fmtK, today } from '../helpers/dates';
import { balance } from '../helpers/food';
import { useStore } from '../store';

const R = content.food, Q = content.quickFood;
const MEALS = [
  { id: 'breakfast', Ic: Coffee, tint: '#FBBF24' },
  { id: 'lunch', Ic: Sun, tint: '#FF8A4C' },
  { id: 'dinner', Ic: Moon, tint: '#C4A8FF' },
] as const;

function MealInput({ id, Ic, tint }: (typeof MEALS)[number]) {
  const { food, setFood } = useStore();
  const k = today();
  const v = food.quick?.[k]?.[id] || 0;
  const [txt, setTxt] = useState(v ? String(v) : '');
  useEffect(() => { setTxt(v ? String(v) : ''); }, [v, k]);
  const save = (s: string) => {
    const n = Math.min(9999, Math.max(0, Math.round(Number(s.replace(/[^0-9]/g, '')) || 0)));
    setFood((d) => {
      d.quick = d.quick || {};
      const day = (d.quick[k] = d.quick[k] || {});
      if (n) day[id] = n; else delete day[id];
    });
  };
  return (
    <View style={styles.meal}>
      <View style={[styles.mealIc, { backgroundColor: `${tint}22` }]}><Ic size={18} color={tint} strokeWidth={2.2} /></View>
      <Txt size={15.5} font="bold" style={{ flex: 1 }}>{Q.meals[id]}</Txt>
      <View style={styles.inputWrap}>
        <TextInput
          value={txt}
          onChangeText={(s) => setTxt(s.replace(/[^0-9]/g, '').slice(0, 4))}
          onEndEditing={() => save(txt)}
          onSubmitEditing={() => save(txt)}
          keyboardType="number-pad"
          returnKeyType="done"
          placeholder="0"
          placeholderTextColor={colors.faint}
          selectionColor={colors.accent}
          allowFontScaling={false}
          style={styles.input}
          accessibilityLabel={`${Q.meals[id]} calories`}
        />
        <Txt size={12} color={colors.muted}>kcal</Txt>
      </View>
    </View>
  );
}

export function FoodScreen({ add, bottom }: { add: number; bottom: number }) {
  const { food, gym, profile, recipes, pro, openPro } = useStore();
  const [open, setOpen] = useState<Recipe | null>(null);
  const [edit, setEdit] = useState<Recipe | null>(null);
  const [adding, setAdding] = useState(false);
  const [maint, setMaint] = useState(false);
  const [wizard, setWizard] = useState(false);
  const all = useMemo(() => [...recipes.add, ...RECIPES.filter((r) => !recipes.del.includes(r.id))], [recipes]);
  const b = balance(food, gym, profile, today());
  const left = b.out - b.eaten, pct = b.out ? Math.min(1, b.eaten / b.out) : 0;
  const addRecipe = () => (pro ? setAdding(true) : openPro(R.proWhy));
  useEffect(() => { if (add) addRecipe(); }, [add]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <KeyboardAwareScrollView bottomOffset={30} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Obsidian />
          <View style={styles.head}>
            <Label>{Q.today}</Label>
            <Press onPress={() => setMaint(true)} style={styles.target} accessibilityLabel={Q.target}>
              <Txt size={12} color={colors.muted}>{Q.targetOf(fmtK(b.out))}</Txt>
              <Icon name="edit" size={11} color={colors.muted} />
            </Press>
          </View>
          <View style={styles.big}>
            <Txt size={44} font="display" spacing={-0.03} lh={1.05}>{fmtK(b.eaten)}</Txt>
            <Txt size={14} color={colors.muted} style={{ marginBottom: 6 }}>kcal</Txt>
          </View>
          <View style={styles.bar}><View style={[styles.barFill, { width: `${Math.round(pct * 100)}%` }]}><Grad radius={99} /></View></View>
          <Txt size={13} font="semibold" color={left >= 0 ? '#4ADE80' : '#FBBF24'}>{left >= 0 ? Q.left(fmtK(left)) : Q.over(fmtK(-left))}</Txt>
        </View>

        <View style={styles.card}>
          <Obsidian />
          {MEALS.map((m, i) => (
            <View key={m.id}>
              {i ? <View style={styles.rule} /> : null}
              <MealInput {...m} />
            </View>
          ))}
        </View>

        <View style={styles.head}>
          <Label>{R.recipes}</Label>
          <Press onPress={addRecipe} style={styles.addChip} accessibilityLabel={R.addRecipe}>
            <Icon name="plus" size={13} color={colors.accentSoft} width={2.6} />
            <Txt size={12.5} font="bold" color={colors.accentSoft}>{R.addRecipe}</Txt>
          </Press>
        </View>
        <FlatList
          horizontal
          data={all}
          keyExtractor={(r) => r.id}
          showsHorizontalScrollIndicator={false}
          style={styles.row}
          contentContainerStyle={styles.rowIn}
          renderItem={({ item: r }) => (
            <Press to={0.96} onPress={() => setOpen(r)} style={styles.rc} accessibilityLabel={r.name}>
              <Obsidian />
              <VegMark veg={r.type === 'veg'} />
              <View style={{ flex: 1 }} />
              <Txt size={15} font="bold" lh={1.25} numberOfLines={3}>{r.name}</Txt>
              <Txt size={11.5} color={colors.muted} numberOfLines={1}>{r.mine ? R.yours : r.meta || ''}</Txt>
            </Press>
          )}
        />
      </KeyboardAwareScrollView>
      {open ? <RecipeSheet key={open.id} r={open} onClose={() => setOpen(null)} onEdit={open.mine ? () => { const r = open; setOpen(null); setTimeout(() => setEdit(r), 260); } : undefined} /> : null}
      {edit ? <RecipeForm key={edit.id} r={edit} onClose={() => setEdit(null)} /> : null}
      {adding ? <RecipeForm r={null} onClose={() => setAdding(false)} /> : null}
      {maint ? <MaintSheet onClose={() => setMaint(false)} onCalc={() => setWizard(true)} /> : null}
      {wizard ? <MaintWizard onClose={() => setWizard(false)} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 4, gap: 14 },
  card: { gap: 10, padding: 18, borderRadius: 26, overflow: 'hidden', backgroundColor: 'rgba(18,16,28,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)', borderTopColor: 'rgba(255,255,255,0.22)' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  target: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 28, paddingHorizontal: 10, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.06)' },
  big: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  bar: { height: 8, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 99, overflow: 'hidden' },
  meal: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  mealIc: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  inputWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 46, paddingHorizontal: 12, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  input: { minWidth: 56, textAlign: 'right', color: colors.fg, fontFamily: font.display, fontSize: 18, padding: 0 },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: 4 },
  addChip: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 30, paddingHorizontal: 11, borderRadius: 99, backgroundColor: 'rgba(165,139,255,0.1)', borderWidth: 1, borderColor: 'rgba(165,139,255,0.25)' },
  row: { marginHorizontal: -20 },
  rowIn: { gap: 10, paddingHorizontal: 20 },
  rc: { width: 150, height: 170, padding: 14, gap: 6, borderRadius: 22, overflow: 'hidden', backgroundColor: 'rgba(18,16,28,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)', borderTopColor: 'rgba(255,255,255,0.22)' },
});
