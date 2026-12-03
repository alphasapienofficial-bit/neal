// Food: Recipes (a grid, three to a row, with veg marks) and Track your calories (Pro).
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AddFoodSheet, MaintSheet, MaintWizard } from '../components/food/CalorieSheets';
import { RecipeForm, RecipeSheet } from '../components/food/RecipeSheets';
import { Glow, Grad } from '../components/Grad';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Label, Txt } from '../components/Txt';
import { Btn, Card, Chip, Field, Seg, VegMark } from '../components/ui';
import { content } from '../constants/content';
import { RECIPES } from '../constants/recipes';
import { colors } from '../constants/theme';
import { Meal, Recipe } from '../constants/types';
import { addDays, fmtK, nice, today } from '../helpers/dates';
import { balance, bodyBurn, entryInfo, mealKcal, MEALS, mealNow, unitTxt } from '../helpers/food';
import { useStore } from '../store';

const R = content.food, C = content.cal;
export type FoodTab = 'recipes' | 'calories';

function Recipes({ add, setAdd, bottom }: { add: boolean; setAdd: (b: boolean) => void; bottom: number }) {
  const { recipes } = useStore();
  const { width } = useWindowDimensions();
  const [q, setQ] = useState('');
  const [type, setType] = useState<'all' | 'veg' | 'nonveg'>('all');
  const [open, setOpen] = useState<Recipe | null>(null);
  const [edit, setEdit] = useState<Recipe | null>(null);
  const all = useMemo(() => [...recipes.add, ...RECIPES.filter((r) => !recipes.del.includes(r.id))], [recipes]);
  const list = all.filter((r) => (type === 'all' || r.type === type) && (!q.trim() || (r.name + ' ' + r.ingredients.map((i) => i[0]).join(' ')).toLowerCase().includes(q.trim().toLowerCase())));
  const cw = (Math.min(width, 560) - 32 - 16) / 3;
  return (
    <>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Field placeholder={R.search} value={q} onChangeText={setQ} returnKeyType="search" right={<Icon name="search" size={18} color={colors.faint} />} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip small label={R.all} on={type === 'all'} onPress={() => setType('all')} />
          <Chip small label={R.veg} on={type === 'veg'} onPress={() => setType('veg')} />
          <Chip small label={R.nonveg} on={type === 'nonveg'} onPress={() => setType('nonveg')} />
        </View>
        <View style={styles.grid}>
          {list.map((r, i) => (
            <Press key={r.id} to={0.96} onPress={() => setOpen(r)} style={[styles.rc, { width: cw }]} accessibilityLabel={r.name}>
              <View style={styles.rcTop}>
                <Txt size={11} font="display" color={colors.accentSoft}>{(i + 1 < 10 ? '0' : '') + (i + 1)}</Txt>
                <VegMark veg={r.type === 'veg'} />
              </View>
              <Txt size={13.5} font="bold" lh={1.25} numberOfLines={3}>{r.name}</Txt>
              <View style={{ flex: 1 }} />
              <Txt size={10.5} color={colors.muted} numberOfLines={3} lh={1.35}>{r.mine ? `${R.yours} · ${r.meta || ''}` : r.meta || ''}</Txt>
            </Press>
          ))}
        </View>
        {!list.length ? <Txt size={14} color={colors.muted} center>{R.noMatch}</Txt> : null}
      </ScrollView>
      {open ? <RecipeSheet key={open.id} r={open} onClose={() => setOpen(null)} onEdit={open.mine ? () => { const r = open; setOpen(null); setTimeout(() => setEdit(r), 260); } : undefined} /> : null}
      {edit ? <RecipeForm key={edit.id} r={edit} onClose={() => setEdit(null)} /> : null}
      {add ? <RecipeForm r={null} onClose={() => setAdd(false)} /> : null}
    </>
  );
}

function Calories({ adding, setAdding, bottom }: { adding: Meal | null; setAdding: (m: Meal | null) => void; bottom: number }) {
  const { food, gym, profile, setFood, confirm, openPro, pro } = useStore();
  const [day, setDay] = useState(today());
  const [maint, setMaint] = useState(false);
  const [wizard, setWizard] = useState(false);
  const b = balance(food, gym, profile, day);
  const good = b.net <= 0, g = Math.round(Math.abs(b.net) / 7.7);
  const bb = bodyBurn(profile);
  const label = day === today() ? C.today : day === addDays(today(), -1) ? C.yesterday : nice(day);
  const step = (meal: Meal, i: number, by: number) => setFood((d) => {
    const l = d.log[day]?.[meal]; if (!l || !l[i]) return;
    const it = l[i];
    if (by > 0) it.q = Math.min(20, it.q + (it.q < 1 ? 0.5 : 1));
    else { it.q = it.q > 1 ? it.q - 1 : it.q - 0.5; if (it.q <= 0) l.splice(i, 1); }
  });
  const cards: [string, string, number, string][] = [['flame', C.maint, b.body, '−'], ['bowl', C.eaten, b.eaten, '+'], ['bolt', C.workout, b.burned, '−']];

  return (
    <>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        <View style={styles.dayRow}>
          <Press onPress={() => setDay(addDays(day, -1))} style={styles.arrow} accessibilityLabel="Previous day"><Icon name="back" size={18} /></Press>
          <Txt size={17} font="display">{label}</Txt>
          <Press disabled={day >= today()} onPress={() => setDay(addDays(day, 1))} style={[styles.arrow, day >= today() && { opacity: 0.3 }]} accessibilityLabel="Next day"><Icon name="chev" size={18} /></Press>
        </View>
        <Card style={{ gap: 14 }}>
          <View style={styles.cards}>
            {cards.map(([ic, l, v, sign], i) => (
              <Press key={l} to={0.97} disabled={i !== 0} onPress={() => setMaint(true)} style={styles.bc}>
                <View style={styles.bcIc}><Icon name={ic} size={16} color={colors.accentSoft} /></View>
                <Txt size={17} font="display">{v ? sign + fmtK(v) : '0'}</Txt>
                <Txt size={11} color={colors.muted}>{l}</Txt>
              </Press>
            ))}
          </View>
          <View style={[styles.res, b.logged && { borderColor: good ? 'rgba(61,214,140,0.4)' : 'rgba(255,180,84,0.4)' }]}>
            {b.logged ? (
              <>
                <Txt size={12.5} font="bold" color={good ? colors.good : colors.warn}>{good ? C.good : C.warn}</Txt>
                <Txt size={30} font="display">{`${good ? '−' : '+'}${fmtK(Math.abs(b.net))}`}<Txt size={14} color={colors.muted}> kcal</Txt></Txt>
                <Txt size={12.5} color={colors.muted}>{good ? C.fatLost(g) : C.fatGain(g)}</Txt>
              </>
            ) : <Txt size={13.5} color={colors.muted} center>{C.startLog}</Txt>}
          </View>
          <Txt size={12} color={colors.muted} center>{C.bodyNote(fmtK(bb.kcal)) + (bb.personal ? '' : ' ' + C.noProfile)}</Txt>
        </Card>
        {MEALS.map((m) => {
          const items = food.log[day]?.[m] || [], kc = mealKcal(food, day, m);
          return (
            <Card key={m} pad={0}>
              <View style={styles.mealHead}>
                <View style={styles.mealIc}><Icon name={{ breakfast: 'sunrise', lunch: 'sun', dinner: 'moon', pre: 'bolt', post: 'heart' }[m]} size={17} color={colors.accentSoft} /></View>
                <View style={{ flex: 1 }}>
                  <Txt size={15.5} font="bold">{C.meals[m]}</Txt>
                  {items.length ? <Txt size={12} color={colors.muted}>{`${fmtK(kc)} kcal`}</Txt> : null}
                </View>
                <Press onPress={() => (pro ? setAdding(m) : openPro(C.proWhy))} style={styles.addBtn}>
                  <Icon name="plus" size={14} color={colors.onAccent} width={2.6} />
                  <Txt size={13} font="bold" color={colors.onAccent}>{C.add}</Txt>
                </Press>
              </View>
              {items.map((e, i) => {
                const inf = entryInfo(food, e);
                if (!inf) return null;
                return (
                  <View key={(e.f || e.m) + String(i)} style={styles.item}>
                    <View style={{ flex: 1 }}>
                      <Txt size={14.5} font="semibold">{inf.name}</Txt>
                      <Txt size={12} color={colors.muted}>{`${unitTxt(inf.u, e.q)} · ${fmtK(inf.k * e.q)} kcal`}</Txt>
                    </View>
                    <View style={styles.step}>
                      <Press onPress={() => step(m, i, -1)} style={styles.stepBtn}><Txt size={18} font="medium">−</Txt></Press>
                      <Txt size={14} font="bold" style={{ minWidth: 26, textAlign: 'center' }}>{String(+e.q.toFixed(1))}</Txt>
                      <Press onPress={() => step(m, i, 1)} style={styles.stepBtn}><Txt size={18} font="medium">+</Txt></Press>
                    </View>
                    <Press onPress={() => confirm({ title: C.removeTitle(inf.name), text: C.removeText(C.meals[m]), ok: C.remove, danger: true, onOk: () => setFood((d) => { const l = d.log[day]?.[m]; if (l) l.splice(i, 1); }) })} style={styles.rm}>
                      <Icon name="close" size={13} color={colors.muted} />
                    </Press>
                  </View>
                );
              })}
            </Card>
          );
        })}
      </ScrollView>
      {adding ? <AddFoodSheet day={day} meal={adding} onClose={() => setAdding(null)} /> : null}
      {maint ? <MaintSheet onClose={() => setMaint(false)} onCalc={() => setWizard(true)} /> : null}
      {wizard ? <MaintWizard onClose={() => setWizard(false)} /> : null}
    </>
  );
}

// What free mode sees on Track your calories.
function ProWall() {
  const { openPro } = useStore();
  return (
    <View style={styles.wall}>
      <View style={[StyleSheet.absoluteFill, { top: -80 }]}><Glow spots={[{ x: 50, y: 35, r: 45, color: '#A58BFF', a: 0.28 }]} /></View>
      <View style={styles.wallIc}><Grad radius={22} /><Icon name="lock" size={26} color={colors.onAccent} width={2.4} /></View>
      <Label color={colors.accentSoft}>{content.pro.eyebrow}</Label>
      <Txt size={24} font="display" center>{C.proTitle}</Txt>
      <Txt size={15} color={colors.muted} center style={{ maxWidth: 300 }}>{C.proText}</Txt>
      <Btn label={C.unlock} icon="star" onPress={() => openPro(C.proWhy)} style={{ alignSelf: 'stretch', marginTop: 8 }} />
    </View>
  );
}

export function FoodScreen({ sub, setSub, add, bottom }: { sub: FoodTab; setSub: (t: FoodTab) => void; add: number; bottom: number }) {
  const { pro, openPro } = useStore();
  const [addRecipe, setAddRecipe] = useState(false);
  const [addMeal, setAddMeal] = useState<Meal | null>(null);
  // The centre nav button: a recipe on Recipes, food on Calories. Both need Pro.
  useEffect(() => {
    if (!add) return;
    if (!pro) { openPro(sub === 'recipes' ? R.proWhy : C.proWhy); return; }
    if (sub === 'recipes') setAddRecipe(true); else setAddMeal(mealNow());
  }, [add]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={{ flex: 1 }}>
      <Seg<FoodTab> style={styles.seg} value={sub} onChange={setSub} items={[{ id: 'recipes', label: R.recipes }, { id: 'calories', label: R.calories, locked: !pro }]} />
      {sub === 'recipes' ? <Recipes add={addRecipe} setAdd={setAddRecipe} bottom={bottom} /> : pro ? <Calories adding={addMeal} setAdding={setAddMeal} bottom={bottom} /> : <ProWall />}
    </View>
  );
}

const styles = StyleSheet.create({
  seg: { marginHorizontal: 16, marginBottom: 12 },
  wrap: { paddingHorizontal: 16, paddingTop: 2, gap: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rc: { minHeight: 150, padding: 11, gap: 6, borderRadius: 18, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  rcTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dayRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  cards: { flexDirection: 'row', gap: 8 },
  bc: { flex: 1, gap: 2, padding: 11, borderRadius: 16, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  bcIc: { width: 28, height: 28, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(165,139,255,0.12)', marginBottom: 4 },
  res: { alignItems: 'center', gap: 2, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surf2 },
  mealHead: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  mealIc: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(165,139,255,0.12)' },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.accent },
  item: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.line },
  step: { flexDirection: 'row', alignItems: 'center', gap: 2, borderRadius: 12, backgroundColor: colors.surf2 },
  stepBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  rm: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  wall: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 28, paddingBottom: 120 },
  wallIc: { width: 64, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 6, boxShadow: '0px 14px 34px -10px rgba(106,76,240,0.95)' },
});
