// Food: two tabs. Calories tracker (Pro): a tracker card for the day and the day's meals as cards in a
// row, with room to add your own meals. Recipes: a grid of recipes, plus your own.
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AddFoodSheet, MaintSheet, MaintWizard } from '../components/food/CalorieSheets';
import { RecipeForm, RecipeSheet } from '../components/food/RecipeSheets';
import { Dialog } from '../components/Dialog';
import { Grad, Shine } from '../components/Grad';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { Label, Txt } from '../components/Txt';
import { Btn, Chip, Field, ProTag, Seg, VegMark } from '../components/ui';
import { content } from '../constants/content';
import { RECIPES } from '../constants/recipes';
import { colors } from '../constants/theme';
import { Meal, Recipe } from '../constants/types';
import { addDays, fmtK, nice, today, uid } from '../helpers/dates';
import { balance, entryInfo, mealKcal, mealName, mealNow, mealsOn, MEALS, unitTxt } from '../helpers/food';
import { useStore } from '../store';

const R = content.food, C = content.cal;
export type FoodTab = 'tracker' | 'recipes';
const INK = '#0B0816', INK_SOFT = 'rgba(11,8,22,0.62)';
const MEAL_ICON: Record<string, string> = { breakfast: 'sunrise', lunch: 'sun', dinner: 'moon', pre: 'bolt', post: 'heart' };

/* ---------- Recipes tab ---------- */
function Recipes({ bottom, add, setAdd }: { bottom: number; add: boolean; setAdd: (b: boolean) => void }) {
  const { recipes, pro, openPro } = useStore();
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState<Recipe | null>(null);
  const [edit, setEdit] = useState<Recipe | null>(null);
  const all = useMemo(() => [...recipes.add, ...RECIPES.filter((r) => !recipes.del.includes(r.id))], [recipes]);
  const w = Math.floor((Math.min(width, 560) - 32 - 10) / 2);
  return (
    <>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        <View style={styles.secHead}>
          <Label>{R.recipes}</Label>
          <Press onPress={() => (pro ? setAdd(true) : openPro(R.proWhy))} style={styles.secAdd} accessibilityLabel={R.addRecipe}>
            <Icon name="plus" size={14} color={colors.accentSoft} width={2.6} />
            <Txt size={13} font="bold" color={colors.accentSoft}>{R.addRecipe}</Txt>
            {!pro ? <Icon name="lock" size={12} color={colors.faint} width={2.6} /> : null}
          </Press>
        </View>
        <View style={styles.grid}>
          {all.map((r, i) => (
            <Press key={r.id} to={0.96} onPress={() => setOpen(r)} style={[styles.rc, { width: w }]} accessibilityLabel={r.name}>
              <View style={styles.rcTop}>
                <Txt size={12} font="display" color={colors.accentSoft}>{(i + 1 < 10 ? '0' : '') + (i + 1)}</Txt>
                <VegMark veg={r.type === 'veg'} />
              </View>
              <Txt size={15.5} font="bold" lh={1.25} numberOfLines={3}>{r.name}</Txt>
              <View style={{ flex: 1 }} />
              <Txt size={11.5} color={colors.muted} numberOfLines={2} lh={1.35}>{r.mine ? `${R.yours} · ${r.meta || ''}` : r.meta || ''}</Txt>
            </Press>
          ))}
        </View>
      </ScrollView>
      {open ? <RecipeSheet key={open.id} r={open} onClose={() => setOpen(null)} onEdit={open.mine ? () => { const r = open; setOpen(null); setTimeout(() => setEdit(r), 260); } : undefined} /> : null}
      {edit ? <RecipeForm key={edit.id} r={edit} onClose={() => setEdit(null)} /> : null}
      {add ? <RecipeForm r={null} onClose={() => setAdd(false)} /> : null}
    </>
  );
}

/* ---------- one meal: its items, with steppers ---------- */
function MealSheet({ day, meal, onAdd, onClose }: { day: string; meal: Meal; onAdd: () => void; onClose: () => void }) {
  const { food, setFood, confirm } = useStore();
  const items = food.log[day]?.[meal] || [];
  const extra = food.extra.some((x) => x.id === meal);
  const step = (i: number, by: number) => setFood((d) => {
    const l = d.log[day]?.[meal]; if (!l || !l[i]) return;
    const it = l[i];
    if (by > 0) it.q = Math.min(20, it.q + (it.q < 1 ? 0.5 : 1));
    else { it.q = it.q > 1 ? it.q - 1 : it.q - 0.5; if (it.q <= 0) l.splice(i, 1); }
  });
  return (
    <Sheet onClose={onClose} eyebrow={`${fmtK(mealKcal(food, day, meal))} kcal`} title={mealName(food, meal)} footer={(close) => (
      <Btn label={C.addFood} icon="plus" onPress={() => { close(); setTimeout(onAdd, 260); }} />
    )}>
      {(close) => (
        <>
          {!items.length ? <Txt size={14} color={colors.muted}>{C.noFood}</Txt> : (
            <View style={styles.list}>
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
                      <Press onPress={() => step(i, -1)} style={styles.stepBtn} accessibilityLabel="Less"><Txt size={18} font="medium">−</Txt></Press>
                      <Txt size={14} font="bold" style={{ minWidth: 26, textAlign: 'center' }}>{String(+e.q.toFixed(1))}</Txt>
                      <Press onPress={() => step(i, 1)} style={styles.stepBtn} accessibilityLabel="More"><Txt size={18} font="medium">+</Txt></Press>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
          {extra ? (
            <Press onPress={() => confirm({ title: C.removeMeal, text: mealName(food, meal), ok: C.remove, danger: true, onOk: () => { setFood((d) => { d.extra = d.extra.filter((x) => x.id !== meal); }); close(); } })} style={styles.rmMeal}>
              <Icon name="trash" size={14} color={colors.danger} />
              <Txt size={13} font="semibold" color={colors.danger}>{C.removeMeal}</Txt>
            </Press>
          ) : null}
        </>
      )}
    </Sheet>
  );
}

/* ---------- Calories tracker tab ---------- */
function Tracker({ bottom, adding, setAdding }: { bottom: number; adding: Meal | null; setAdding: (m: Meal | null) => void }) {
  const { food, gym, profile, setFood, pro, openPro } = useStore();
  const [day, setDay] = useState(today());
  const [maint, setMaint] = useState(false);
  const [wizard, setWizard] = useState(false);
  const [openMeal, setOpenMeal] = useState<Meal | null>(null);
  const [newMeal, setNewMeal] = useState<string | null>(null);
  const b = balance(food, gym, profile, day);
  const target = b.out, left = target - b.eaten, pct = target ? Math.min(1, b.eaten / target) : 0;
  const label = day === today() ? C.today : day === addDays(today(), -1) ? C.yesterday : nice(day);
  const gate = (fn: () => void) => (pro ? fn() : openPro(C.proWhy));
  const meals = mealsOn(food, day);
  const saveMeal = () => {
    const n = (newMeal || '').trim().slice(0, 30);
    if (!n) return;
    setFood((d) => { d.extra.push({ id: 'x' + uid(), n }); });
    setNewMeal(null);
  };

  return (
    <>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        <View style={styles.track}>
          <Grad radius={28} />
          <Shine radius={28} alpha={0.55} />
          <View pointerEvents="none" style={styles.deco} />
          <View style={styles.trackHead}>
            <Press onPress={() => setDay(addDays(day, -1))} style={styles.dayBtn} accessibilityLabel="Previous day"><Icon name="back" size={15} color={colors.fg} /></Press>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Label color={INK_SOFT}>{C.tracker}</Label>
              <Txt size={15} font="display" color={INK}>{label}</Txt>
            </View>
            <Press disabled={day >= today()} onPress={() => setDay(addDays(day, 1))} style={[styles.dayBtn, day >= today() && { opacity: 0.35 }]} accessibilityLabel="Next day"><Icon name="chev" size={15} color={colors.fg} /></Press>
          </View>
          <View style={{ gap: 4 }}>
            <View style={styles.bigRow}>
              <Txt size={42} lh={1.05} font="display" spacing={-0.04} color={INK}>{fmtK(b.eaten)}</Txt>
              <Txt size={14} font="semibold" color={INK_SOFT} style={{ marginBottom: 6 }}>{C.of(fmtK(target))}</Txt>
            </View>
            <View style={styles.bar}><View style={[styles.barFill, { width: `${Math.round(pct * 100)}%` }]} /></View>
            <View style={styles.verdictRow}>
              <View style={[styles.vDot, { backgroundColor: left >= 0 ? '#0E8F57' : '#B26A00' }]} />
              <Txt size={12.5} font="bold" color={INK}>{left >= 0 ? C.left(fmtK(left)) : C.over(fmtK(-left))}</Txt>
              <View style={{ flex: 1 }} />
              {!pro ? <ProTag dark /> : null}
            </View>
          </View>
          <View style={styles.minis}>
            <Press onPress={() => gate(() => setMaint(true))} style={styles.mini} accessibilityLabel={C.target}>
              <Txt size={11} font="semibold" color={INK_SOFT}>{C.target}</Txt>
              <View style={styles.miniVal}><Txt size={15} font="display" color={INK}>{fmtK(b.body)}</Txt><Icon name="edit" size={11} color={INK} /></View>
            </Press>
            <View style={styles.mini}>
              <Txt size={11} font="semibold" color={INK_SOFT}>{C.eaten}</Txt>
              <Txt size={15} font="display" color={INK}>{fmtK(b.eaten)}</Txt>
            </View>
            <View style={styles.mini}>
              <Txt size={11} font="semibold" color={INK_SOFT}>{C.burnt}</Txt>
              <Txt size={15} font="display" color={INK}>{fmtK(b.burned)}</Txt>
            </View>
          </View>
        </View>

        <Label>{day === today() ? C.mealsTitle : label}</Label>
        <FlatList
          horizontal
          data={[...meals, '+']}
          keyExtractor={(m) => m}
          showsHorizontalScrollIndicator={false}
          style={styles.rowList}
          contentContainerStyle={styles.rowInner}
          renderItem={({ item: m }) => m === '+' ? (
            <Press onPress={() => gate(() => setNewMeal(''))} to={0.96} style={[styles.meal, styles.mealAdd]} accessibilityLabel={C.addMeal}>
              <View style={[styles.mealIc, styles.mealAddIc]}><Icon name="plus" size={18} color={colors.accentSoft} width={2.6} /></View>
              <View style={{ flex: 1 }} />
              <Txt size={15} font="bold">{C.addMeal}</Txt>
              <Txt size={11.5} color={colors.muted}>{C.addMealSub}</Txt>
            </Press>
          ) : (() => {
            const items = food.log[day]?.[m] || [], kc = mealKcal(food, day, m);
            const names = items.map((e) => entryInfo(food, e)?.name).filter(Boolean) as string[];
            return (
              <Press onPress={() => gate(() => setOpenMeal(m))} to={0.96} style={[styles.meal, items.length > 0 && styles.mealOn]} accessibilityLabel={mealName(food, m)}>
                <View style={styles.mealTop}>
                  <View style={styles.mealIc}><Icon name={MEAL_ICON[m] || 'bowl'} size={17} color={colors.accentSoft} /></View>
                  <Press onPress={() => gate(() => setAdding(m))} hitSlop={8} style={styles.mealPlus} accessibilityLabel={`${C.addFood}: ${mealName(food, m)}`}>
                    <Grad radius={15} />
                    <Icon name="plus" size={15} color={colors.onAccent} width={2.8} />
                  </Press>
                </View>
                <Txt size={15} font="bold" numberOfLines={1}>{mealName(food, m)}</Txt>
                <Txt size={20} font="display" color={kc ? colors.fg : colors.faint}>{`${fmtK(kc)}`}<Txt size={11.5} font="semibold" color={colors.muted}> kcal</Txt></Txt>
                <View style={{ flex: 1, gap: 2 }}>
                  {names.length ? names.slice(0, 2).map((n, i) => <Txt key={i} size={11.5} color={colors.muted} numberOfLines={1}>{n}</Txt>) : <Txt size={11.5} color={colors.faint}>{C.noFood}</Txt>}
                  {names.length > 2 ? <Txt size={11.5} font="semibold" color={colors.accentSoft}>{C.itemsMore(names.length - 2)}</Txt> : null}
                </View>
              </Press>
            );
          })()}
        />
      </ScrollView>
      {openMeal ? <MealSheet key={openMeal} day={day} meal={openMeal} onClose={() => setOpenMeal(null)} onAdd={() => setAdding(openMeal)} /> : null}
      {adding ? <AddFoodSheet day={day} meal={adding} onClose={() => setAdding(null)} /> : null}
      {maint ? <MaintSheet onClose={() => setMaint(false)} onCalc={() => setWizard(true)} /> : null}
      {wizard ? <MaintWizard onClose={() => setWizard(false)} /> : null}
      {newMeal !== null ? (
        <Dialog onClose={() => setNewMeal(null)} eyebrow={C.tracker} title={C.addMeal}>
          <Field value={newMeal} onChangeText={setNewMeal} placeholder={C.mealNamePh} autoFocus maxLength={30} returnKeyType="done" onSubmitEditing={saveMeal} />
          <View style={styles.ideas}>
            {C.mealIdeas.map((n) => <Chip key={n} small label={n} on={newMeal === n} onPress={() => setNewMeal(n)} />)}
          </View>
          <Btn label={C.addMeal} onPress={saveMeal} disabled={!newMeal.trim()} />
        </Dialog>
      ) : null}
    </>
  );
}

export function FoodScreen({ add, tab, setTab, bottom }: { add: number; tab: FoodTab; setTab: (t: FoodTab) => void; bottom: number }) {
  const { pro, openPro } = useStore();
  const [addRecipe, setAddRecipe] = useState(false);
  const [adding, setAdding] = useState<Meal | null>(null);
  // The + button: on Recipes it adds a recipe; on the tracker it adds food to the meal for this time of day.
  useEffect(() => {
    if (!add) return;
    if (tab === 'recipes') { if (pro) setAddRecipe(true); else openPro(R.proWhy); return; }
    if (!pro) { openPro(C.proWhy); return; }
    setAdding(MEALS.includes(mealNow()) ? mealNow() : 'breakfast');
  }, [add]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={{ flex: 1 }}>
      <View style={styles.tabs}>
        <Seg<FoodTab> value={tab} onChange={setTab} items={[{ id: 'tracker', label: C.tabTracker }, { id: 'recipes', label: C.tabRecipes }]} />
      </View>
      <View style={{ flex: 1, display: tab === 'tracker' ? 'flex' : 'none' }}><Tracker bottom={bottom} adding={adding} setAdding={setAdding} /></View>
      <View style={{ flex: 1, display: tab === 'recipes' ? 'flex' : 'none' }}><Recipes bottom={bottom} add={addRecipe} setAdd={setAddRecipe} /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { paddingHorizontal: 16, paddingBottom: 12 },
  wrap: { paddingHorizontal: 16, paddingTop: 2, gap: 14 },
  // tracker card
  track: { borderRadius: 28, padding: 16, gap: 14, overflow: 'hidden', boxShadow: '0px 22px 46px -18px rgba(106,76,240,0.95)' },
  deco: { position: 'absolute', width: 260, height: 260, borderRadius: 130, right: -110, top: -130, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  trackHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dayBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: INK },
  bigRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  bar: { height: 8, borderRadius: 99, backgroundColor: 'rgba(11,8,22,0.18)', overflow: 'hidden', marginTop: 4 },
  barFill: { height: '100%', borderRadius: 99, backgroundColor: INK },
  verdictRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 4 },
  vDot: { width: 8, height: 8, borderRadius: 4 },
  minis: { flexDirection: 'row', gap: 8 },
  mini: { flex: 1, gap: 2, paddingVertical: 9, paddingHorizontal: 11, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.28)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)' },
  miniVal: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  // meals row
  rowList: { marginHorizontal: -16 },
  rowInner: { gap: 10, paddingHorizontal: 16 },
  meal: { width: 150, height: 186, padding: 13, gap: 5, borderRadius: 22, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  mealOn: { borderColor: 'rgba(165,139,255,0.4)', borderTopColor: 'rgba(165,139,255,0.55)' },
  mealAdd: { borderStyle: 'dashed', borderColor: 'rgba(165,139,255,0.45)', backgroundColor: 'transparent' },
  mealTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  mealIc: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(165,139,255,0.12)' },
  mealAddIc: { backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  mealPlus: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  ideas: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  // meal sheet
  list: { borderRadius: 18, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  step: { flexDirection: 'row', alignItems: 'center', gap: 2, borderRadius: 12, backgroundColor: colors.surf2 },
  stepBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  rmMeal: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 34, paddingHorizontal: 12, borderRadius: 99, backgroundColor: 'rgba(255,90,90,0.08)' },
  // recipes
  secHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  secAdd: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 32, paddingHorizontal: 12, borderRadius: 99, backgroundColor: 'rgba(165,139,255,0.1)', borderWidth: 1, borderColor: 'rgba(165,139,255,0.25)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  rc: { minHeight: 170, padding: 14, gap: 8, borderRadius: 22, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  rcTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
