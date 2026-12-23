// Food: a glass card for today's calories against your target, your meals (breakfast, lunch, dinner and
// any you add) each with a Log calories button, and recipes in a row underneath.
import { Coffee, Cookie, Moon, Sun } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect } from 'react-native-svg';
import { Portal } from '../components/Portal';
import { BurnSheet, burnSuggestions } from '../components/workout/BurnSheet';
import { useBack } from '../components/useBack';
import { AddFoodSheet, MaintSheet, MaintWizard } from '../components/food/CalorieSheets';
import { Dialog } from '../components/Dialog';
import { Sheet } from '../components/Sheet';
import { RecipeForm, RecipeSheet } from '../components/food/RecipeSheets';
import { Grad } from '../components/Grad';
import { Icon } from '../components/Icon';
import { Obsidian } from '../components/Obsidian';
import { Press } from '../components/Press';
import { Label, Txt } from '../components/Txt';
import { Btn, Chip, Field, ProTag, VegMark } from '../components/ui';
import { content } from '../constants/content';
import { RECIPES } from '../constants/recipes';
import { colors, font, VIOLET_SOLID } from '../constants/theme';
import { Meal, Recipe } from '../constants/types';
import { fmtK, longDay, today, uid } from '../helpers/dates';
import { balance, mealNow, entryInfo, mealKcal, mealName, mealsOn, unitTxt } from '../helpers/food';
import { useStore } from '../store';

const R = content.food, Q = content.quickFood, C = content.cal;
const ICONS: Record<string, { Ic: typeof Coffee; tint: string }> = {
  breakfast: { Ic: Coffee, tint: '#FBBF24' },
  lunch: { Ic: Sun, tint: '#FF8A4C' },
  dinner: { Ic: Moon, tint: '#FDFDFD' },
};
const OTHER = { Ic: Cookie, tint: '#7DD3FC' };

// What's in a meal, with steppers; extra meals can be removed here.
function MealSheet({ meal, onLog, onClose }: { meal: Meal; onLog: () => void; onClose: () => void }) {
  const { food, setFood, confirm } = useStore();
  const k = today();
  const items = food.log[k]?.[meal] || [];
  const typed = food.quick?.[k]?.[meal] || 0;
  const extra = food.extra.some((x) => x.id === meal);
  const step = (i: number, by: number) => setFood((d) => {
    const l = d.log[k]?.[meal]; if (!l || !l[i]) return;
    const it = l[i];
    if (by > 0) it.q = Math.min(20, it.q + (it.q < 1 ? 0.5 : 1));
    else { it.q = it.q > 1 ? it.q - 1 : it.q - 0.5; if (it.q <= 0) l.splice(i, 1); }
  });
  return (
    <Sheet onClose={onClose} eyebrow={`${fmtK(mealKcal(food, k, meal) + typed)} kcal`} title={mealName(food, meal)} footer={(close) => <Btn label={C.logBtn} icon="plus" onPress={() => { close(); setTimeout(onLog, 260); }} />}>
      {(close) => (
        <>
          {!items.length && !typed ? <Txt size={14} color={colors.muted}>{C.noFood}</Txt> : (
            <View style={styles.list}>
              {typed ? (
                <View style={styles.item}>
                  <Txt size={14.5} font="semibold" style={{ flex: 1 }}>{Q.typed}</Txt>
                  <Txt size={13} color={colors.muted}>{`${fmtK(typed)} kcal`}</Txt>
                  <Press onPress={() => setFood((d) => { if (d.quick?.[k]) delete d.quick[k][meal]; })} hitSlop={8}><Icon name="close" size={14} color={colors.muted} /></Press>
                </View>
              ) : null}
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
                      <Press onPress={() => step(i, -1)} style={styles.stepBtn} accessibilityLabel="Less"><Txt size={18}>−</Txt></Press>
                      <Txt size={14} font="bold" style={{ minWidth: 24, textAlign: 'center' }}>{String(+e.q.toFixed(1))}</Txt>
                      <Press onPress={() => step(i, 1)} style={styles.stepBtn} accessibilityLabel="More"><Txt size={18}>+</Txt></Press>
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

// mode 'calories': the tracker and meals. mode 'recipes': all recipes in a grid.
// embedded: drawn inside Home's Log calories sheet (no scroll view of its own), with a link to Recipes.
// The thick Log calories button; it opens today's meals.
function LogButton({ onPress }: { onPress: () => void }) {
  return (
    <Press onPress={onPress} to={0.98} style={styles.lb} accessibilityLabel={C.logBtn}>
      <Obsidian />
      <View style={styles.lbIc}><Icon name="plus" size={18} color="#000000" width={3} /></View>
      <Txt size={17} font="head" style={{ flex: 1 }}>{C.logBtn}</Txt>
      <Icon name="chev" size={18} color={colors.muted} />
    </Press>
  );
}

// Today in one card, read top to bottom: what's left (or over), a bar of eaten against today's budget,
// then where the budget comes from: Target + Burnt = budget. Target and Burnt open their editors;
// a dot on Burnt means a workout or walk is waiting to be added.
function Summary({ eaten, body, burned, waiting, onTarget, onBurnt }: { eaten: number; body: number; burned: number; waiting: number; onTarget: () => void; onBurnt: () => void }) {
  const budget = body + burned, left = budget - eaten, over = left < 0, pct = budget ? Math.min(1, eaten / budget) : 0;
  return (
    <View style={styles.sum}>
      <Obsidian />
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
        <Txt size={30} font="head" color={over ? '#FBBF24' : colors.fg}>{fmtK(Math.abs(left))}</Txt>
        <Txt size={14} font="semibold" color={over ? '#FBBF24' : colors.muted}>{over ? C.sumOver : C.sumLeft}</Txt>
      </View>
      <View style={styles.sumBar}><View style={[styles.sumBarFill, { width: `${pct * 100}%` }, over && { backgroundColor: '#FBBF24' }]} /></View>
      <Txt size={12.5} color={colors.muted}>{C.sumEaten(fmtK(eaten), fmtK(budget))}</Txt>
      <View style={styles.sumRule} />
      <View style={styles.eq}>
        <Press onPress={onTarget} to={0.95} style={styles.eqItem} accessibilityLabel={C.targetLabel}>
          <Txt size={10.5} font="bold" color={colors.muted} style={{ letterSpacing: 0.8 }}>{C.targetLabel.toUpperCase()}</Txt>
          <View style={styles.eqVal}><Txt size={16} font="head">{fmtK(body)}</Txt><Icon name="edit" size={11} color={colors.muted} /></View>
        </Press>
        <Txt size={16} font="head" color={colors.faint}>+</Txt>
        <Press onPress={onBurnt} to={0.95} style={styles.eqItem} accessibilityLabel={C.burntLabel}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Txt size={10.5} font="bold" color={colors.muted} style={{ letterSpacing: 0.8 }}>{C.burntLabel.toUpperCase()}</Txt>
            {waiting ? <View style={styles.waitDot} /> : null}
          </View>
          <View style={styles.eqVal}><Txt size={16} font="head">{fmtK(burned)}</Txt><View style={styles.eqPlus}><Icon name="plus" size={10} color="#000000" width={3.2} /></View></View>
        </Press>
        <Txt size={16} font="head" color={colors.faint}>=</Txt>
        <View style={[styles.eqItem, { alignItems: 'flex-end' }]}>
          <Txt size={10.5} font="bold" color={colors.muted} style={{ letterSpacing: 0.8 }}>{C.budgetLabel.toUpperCase()}</Txt>
          <Txt size={16} font="head">{fmtK(budget)}</Txt>
        </View>
      </View>
      {waiting ? (
        <Press onPress={onBurnt} to={0.97} style={styles.waitRow} accessibilityLabel={C.waiting(waiting)}>
          <View style={styles.waitDot} />
          <Txt size={12.5} font="semibold" style={{ flex: 1 }}>{C.waiting(waiting)}</Txt>
          <Icon name="chev" size={14} color={colors.muted} />
        </Press>
      ) : null}
    </View>
  );
}

// Today's meals in a sheet: Breakfast, Lunch, Dinner (and any you added), each with its calories,
// a Log button and a clear button; tap a meal to see what's in it. Add meal and Clear today below.
function MealsSheet({ onClose, locked, onLog, onView, onAddMeal }: { onClose: () => void; locked: (m: Meal) => boolean; onLog: (m: Meal) => void; onView: (m: Meal) => void; onAddMeal: () => void }) {
  const { food, setFood, confirm, toast, pro } = useStore();
  const k = today();
  const meals = mealsOn(food, k);
  const kcal = (m: Meal) => mealKcal(food, k, m) + (food.quick?.[k]?.[m] || 0);
  const what = (m: Meal) => (food.log[k]?.[m] || []).map((e) => entryInfo(food, e)?.name).filter(Boolean).join(', ');
  const total = meals.reduce((a, m) => a + kcal(m), 0);
  const clearMeal = (m: Meal) => confirm({
    title: C.clearMealTitle(mealName(food, m)), text: C.clearMealText, ok: C.clear, danger: true,
    onOk: () => { setFood((d) => { if (d.log[k]) delete d.log[k][m]; if (d.quick?.[k]) delete d.quick[k][m]; }); toast(C.clearedMeal(mealName(food, m))); },
  });
  const clearDay = () => confirm({
    title: C.clearTitle, text: C.clearText, ok: C.clear, danger: true,
    onOk: () => { setFood((d) => { delete d.log[k]; if (d.quick) delete d.quick[k]; }); toast(C.cleared); },
  });
  return (
    <Sheet onClose={onClose} eyebrow={longDay()} title={C.mealsTitle}>
      <View style={styles.mList}>
        {meals.map((m, i) => {
          const { Ic, tint } = ICONS[m] || OTHER, n = kcal(m), w = what(m);
          return (
            <View key={m} style={[styles.mRow, i > 0 && styles.mRowLine]}>
              <Press onPress={() => (locked(m) ? onLog(m) : onView(m))} to={0.98} style={styles.mMain} accessibilityLabel={mealName(food, m)}>
                <View style={[styles.mIc, { backgroundColor: `${tint}1F` }]}><Ic size={18} color={tint} strokeWidth={2.2} /></View>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Txt size={15} font="semibold" numberOfLines={1}>{mealName(food, m)}</Txt>
                    {locked(m) ? <ProTag /> : null}
                  </View>
                  <Txt size={12} color={colors.muted} numberOfLines={1}>{n ? `${fmtK(n)} kcal${w ? ' · ' + w : ''}` : C.nothingYet}</Txt>
                </View>
              </Press>
              {n && !locked(m) ? (
                <Press onPress={() => clearMeal(m)} hitSlop={6} style={styles.mClear} accessibilityLabel={C.clearMealTitle(mealName(food, m))}>
                  <Icon name="trash" size={15} color={colors.muted} />
                </Press>
              ) : null}
              <Press onPress={() => onLog(m)} to={0.92} style={styles.mLog} accessibilityLabel={`${C.logGo} ${mealName(food, m)}`}>
                <Txt size={13} font="head" color="#000000">{C.logGo}</Txt>
              </Press>
            </View>
          );
        })}
        <Press onPress={onAddMeal} style={[styles.mRow, styles.mRowLine]} accessibilityLabel={C.newMeal}>
          <View style={[styles.mIc, { backgroundColor: 'rgba(255,255,255,0.06)' }]}><Icon name="plus" size={16} color={colors.fg} width={2.6} /></View>
          <Txt size={15} font="semibold" style={{ flex: 1 }}>{C.newMeal}</Txt>
          {pro ? null : <ProTag />}
        </Press>
      </View>
      {total ? (
        <Press onPress={clearDay} to={0.96} style={styles.clearBtn} accessibilityLabel={C.clearToday}>
          <Icon name="trash" size={14} color={colors.danger} />
          <Txt size={13.5} font="bold" color={colors.danger}>{C.clearToday}</Txt>
        </Press>
      ) : null}
    </Sheet>
  );
}

// Recipes on a page of their own, opened from the Explore recipes chip on Calories.
export function RecipesPage({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  useBack(onClose);
  return (
    <Portal>
      <View style={[StyleSheet.absoluteFill, styles.page, { paddingTop: insets.top + 8 }]}>
        <View style={styles.pageHead}>
          <Press onPress={onClose} style={styles.pageBack} accessibilityLabel={C.back}><Icon name="back" size={20} width={2.4} /></Press>
          <Txt size={20} font="head" style={{ flex: 1 }}>{C.recipesTitle}</Txt>
        </View>
        <FoodScreen mode="recipes" add={0} bottom={insets.bottom + 30} />
      </View>
    </Portal>
  );
}

export function FoodScreen({ mode, add, bottom, embedded, onRecipes }: { mode: 'calories' | 'recipes' | 'both'; add: number; bottom: number; embedded?: boolean; onRecipes?: () => void }) {
  const { width } = useWindowDimensions();
  const rw = Math.floor((Math.min(width, 560) - 40 - 12) / 2);
  const { food, setFood, gym, profile, recipes, pro, openPro, confirm, toast } = useStore();
  const [open, setOpen] = useState<Recipe | null>(null);
  const [edit, setEdit] = useState<Recipe | null>(null);
  const [adding, setAdding] = useState(false);
  const [maint, setMaint] = useState(false);
  const [wizard, setWizard] = useState(false);
  const [logging, setLogging] = useState<Meal | null>(null);
  const [viewing, setViewing] = useState<Meal | null>(null);
  const [meals, setMeals] = useState(false); // today's meals sheet
  const [burnOpen, setBurnOpen] = useState(false); // calories burnt sheet
  const [newMeal, setNewMeal] = useState<string | null>(null);
  const saveMeal = () => {
    const nm = (newMeal || '').trim().slice(0, 30);
    if (!nm) return;
    setFood((d) => { d.extra.push({ id: 'x' + uid(), n: nm }); });
    setNewMeal(null);
  };
  const all = useMemo(() => [...recipes.add, ...RECIPES.filter((r) => !recipes.del.includes(r.id))], [recipes]);
  const b = balance(food, gym, profile, today());
  const addRecipe = () => (pro ? setAdding(true) : openPro(R.proWhy));
  // Free: breakfast only. Every other meal, and adding meals, is Pro.
  const locked = (m: Meal) => !pro && m !== 'breakfast';
  const log = (m: Meal) => (locked(m) ? openPro(content.pro.mealLimit) : setLogging(m));
  // The nav's +: a recipe on Recipes, food for the meal of this time of day on Calories.
  useEffect(() => { if (!add) return; if (mode === 'recipes') addRecipe(); else log(pro ? mealNow() : 'breakfast'); }, [add]); // eslint-disable-line react-hooks/exhaustive-deps

  const body = (
      <>
        {mode !== 'recipes' ? <>
        <LogButton onPress={() => setMeals(true)} />
        <Summary eaten={b.eaten} body={b.body} burned={b.burned} waiting={burnSuggestions(gym).length} onTarget={() => setMaint(true)} onBurnt={() => setBurnOpen(true)} />

        {onRecipes ? (
          <Press to={0.97} onPress={onRecipes} style={styles.explore} accessibilityLabel={C.explore}>
            <View style={styles.exploreIc}><Icon name="bowl" size={18} color="#4ADE80" /></View>
            <View style={{ flex: 1 }}>
              <Txt size={15} font="bold">{C.explore}</Txt>
              <Txt size={12} color={colors.muted}>{C.exploreSub}</Txt>
            </View>
            <Icon name="arrow" size={18} color={colors.fg} width={2.4} />
          </Press>
        ) : null}
        </> : null}
        {mode !== 'calories' ? <>

        <View style={[styles.head, mode === 'both' && { marginTop: 10 }]}>
          <Label>{R.recipes}</Label>
          <Press onPress={addRecipe} style={styles.addChip} accessibilityLabel={R.addRecipe}>
            <Icon name="plus" size={13} color={colors.accentSoft} width={2.6} />
            <Txt size={12.5} font="bold" color={colors.accentSoft}>{R.addRecipe}</Txt>
          </Press>
        </View>
        <View style={styles.grid}>
          {all.map((r) => (
            <Press key={r.id} to={0.96} onPress={() => setOpen(r)} style={[styles.rc, { width: rw }]} accessibilityLabel={r.name}>
              <Obsidian />
              <VegMark veg={r.type === 'veg'} />
              <View style={{ flex: 1 }} />
              <Txt size={15} font="bold" lh={1.25} numberOfLines={3}>{r.name}</Txt>
              <Txt size={11.5} color={colors.muted} numberOfLines={1}>{r.mine ? R.yours : r.meta || ''}</Txt>
            </Press>
          ))}
        </View>
        </> : null}
      </>
  );
  return (
    <>
      {embedded ? <View style={styles.embed}>{body}</View> : (
        <KeyboardAwareScrollView bottomOffset={30} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.wrap, mode === 'calories' && styles.center, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
          {body}
        </KeyboardAwareScrollView>
      )}
      {open ? <RecipeSheet key={open.id} r={open} onClose={() => setOpen(null)} onEdit={open.mine ? () => { const r = open; setOpen(null); setTimeout(() => setEdit(r), 260); } : undefined} /> : null}
      {edit ? <RecipeForm key={edit.id} r={edit} onClose={() => setEdit(null)} /> : null}
      {adding ? <RecipeForm r={null} onClose={() => setAdding(false)} /> : null}
      {maint ? <MaintSheet onClose={() => setMaint(false)} onCalc={() => setWizard(true)} /> : null}
      {wizard ? <MaintWizard onClose={() => setWizard(false)} /> : null}
      {meals ? <MealsSheet onClose={() => setMeals(false)} locked={locked} onLog={log} onView={(m) => setViewing(m)} onAddMeal={() => (pro ? setNewMeal('') : openPro(content.pro.mealLimit))} /> : null}
      {burnOpen ? <BurnSheet onClose={() => setBurnOpen(false)} /> : null}
      {logging ? <AddFoodSheet day={today()} meal={logging} onClose={() => setLogging(null)} /> : null}
      {viewing ? <MealSheet key={viewing} meal={viewing} onClose={() => setViewing(null)} onLog={() => setLogging(viewing)} /> : null}
      {newMeal !== null ? (
        <Dialog onClose={() => setNewMeal(null)} eyebrow={Q.today} title={C.newMeal}>
          <Field accent="#FBBF24" value={newMeal} onChangeText={setNewMeal} placeholder={C.mealNamePh} autoFocus maxLength={30} returnKeyType="done" onSubmitEditing={saveMeal} />
          <View style={styles.ideas}>
            {C.mealIdeas.map((nm) => <Chip key={nm} small label={nm} on={newMeal === nm} onPress={() => setNewMeal(nm)} />)}
          </View>
          <Btn label={C.newMeal} onPress={saveMeal} disabled={!newMeal.trim()} />
        </Dialog>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  embed: { gap: 14 },
  center: { flexGrow: 1, justifyContent: 'center' },
  lb: { flexDirection: 'row', alignItems: 'center', gap: 14, height: 68, paddingLeft: 12, paddingRight: 20, borderRadius: 34, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  sum: { gap: 10, padding: 18, borderRadius: 24, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: colors.line },
  sumBar: { height: 10, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  sumBarFill: { height: '100%', borderRadius: 99, backgroundColor: '#FFFFFF' },
  sumRule: { height: 1, backgroundColor: colors.line, marginVertical: 2 },
  eq: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eqItem: { flex: 1, gap: 3 },
  eqVal: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  eqPlus: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  waitDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#FB923C' },
  waitRow: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 38, paddingHorizontal: 12, borderRadius: 12, backgroundColor: 'rgba(251,146,60,0.1)', borderWidth: 1, borderColor: 'rgba(251,146,60,0.3)' },
  mList: { borderRadius: 20, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  mRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 64, paddingHorizontal: 12 },
  mRowLine: { borderTopWidth: 1, borderTopColor: colors.line },
  mMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  mIc: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  mClear: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2 },
  mLog: { height: 34, paddingHorizontal: 16, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  lbIc: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', boxShadow: '0px 6px 16px -6px rgba(255,255,255,0.5)' },
  page: { zIndex: 45, elevation: 45, backgroundColor: colors.bg },
  pageHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 10 },
  pageBack: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.lineHi },
  clearBtn: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, height: 42, paddingHorizontal: 18, borderRadius: 99, backgroundColor: 'rgba(239,68,68,0.08)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)' },
  explore: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20, backgroundColor: 'rgba(74,222,128,0.07)', borderWidth: 1, borderColor: 'rgba(74,222,128,0.3)' },
  exploreIc: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  wrap: { paddingHorizontal: 20, paddingTop: 4, gap: 14 },
  card: { gap: 10, padding: 18, borderRadius: 26, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  big: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  bar: { height: 8, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 99, overflow: 'hidden' },
  meal: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  mealIc: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  ideas: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  list: { borderRadius: 18, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  step: { flexDirection: 'row', alignItems: 'center', gap: 2, borderRadius: 12, backgroundColor: colors.surf2 },
  stepBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  rmMeal: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 34, paddingHorizontal: 12, borderRadius: 99, backgroundColor: 'rgba(255,90,90,0.08)' },
  inputWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 46, paddingHorizontal: 12, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  input: { minWidth: 56, textAlign: 'right', color: colors.fg, fontFamily: font.display, fontSize: 16, padding: 0 },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: 4 },
  addChip: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 30, paddingHorizontal: 11, borderRadius: 99, backgroundColor: 'rgba(247,247,247,0.05)', borderWidth: 1, borderColor: 'rgba(247,247,247,0.11)' },
  row: { marginHorizontal: -20 },
  rowIn: { gap: 10, paddingHorizontal: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  rc: { height: 170, padding: 14, gap: 6, borderRadius: 22, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
});
