// Food: a glass card for today's calories against your target, your meals (breakfast, lunch, dinner and
// any you add) each with a Log calories button, and recipes in a row underneath.
import { Coffee, Cookie, Moon, Sun } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect } from 'react-native-svg';
import { Portal } from '../components/Portal';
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
import { fmtK, today, uid } from '../helpers/dates';
import { balance, mealNow, entryInfo, mealKcal, mealName, mealsOn, unitTxt } from '../helpers/food';
import { useStore } from '../store';

const R = content.food, Q = content.quickFood, C = content.cal;
const ICONS: Record<string, { Ic: typeof Coffee; tint: string }> = {
  breakfast: { Ic: Coffee, tint: '#FBBF24' },
  lunch: { Ic: Sun, tint: '#FF8A4C' },
  dinner: { Ic: Moon, tint: '#FDFDFD' },
};
const OTHER = { Ic: Cookie, tint: '#7DD3FC' };

// One meal: name, calories so far and what's in it. Tap the row to see
// and change what you logged.
function MealRow({ meal, locked, onOpen }: { meal: Meal; locked?: boolean; onOpen: () => void }) {
  const { food } = useStore();
  const k = today();
  const { Ic, tint } = ICONS[meal] || OTHER;
  const items = food.log[k]?.[meal] || [];
  const kc = mealKcal(food, k, meal) + (food.quick?.[k]?.[meal] || 0);
  const names = items.map((e) => entryInfo(food, e)?.name).filter(Boolean) as string[];
  return (
    <Press onPress={onOpen} to={0.98} style={styles.meal} accessibilityLabel={mealName(food, meal)}>
      <View style={[styles.mealIc, { backgroundColor: '#050505', borderWidth: 1, borderColor: 'rgba(192,192,192,0.16)' }]}><Ic size={18} color={tint} strokeWidth={2.2} /></View>
      <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
        <Txt size={15.5} font="bold" numberOfLines={1}>{mealName(food, meal)}</Txt>
        <Txt size={12} color={colors.muted} numberOfLines={1}>{names.length ? names.join(', ') : `${fmtK(kc)} kcal`}</Txt>
      </View>
      {kc ? <Txt size={15} font="display">{fmtK(kc)}</Txt> : null}
      {locked ? <ProTag /> : <Icon name="chev" size={15} color={colors.faint} />}
    </Press>
  );
}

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
// The thick Log calories button. Its rounded border fills up with what you've eaten against your target
// (green, or amber once you're over). Tap it to open a row underneath: a meal dropdown (with Add meal at
// the end) and a Log button that opens the food picker for that meal.
function LogBar({ pct, eaten, out, meals, locked, onLog, onAddMeal }: { pct: number; eaten: number; out: number; meals: Meal[]; locked: (m: Meal) => boolean; onLog: (m: Meal) => void; onAddMeal: () => void }) {
  const { food, pro } = useStore();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [sel, setSel] = useState<Meal>(pro ? mealNow() : 'breakfast');
  const [w, setW] = useState(0);
  const H = 68, sw = 4, over = out > 0 && eaten > out;
  const rx = (H - sw) / 2, per = 2 * (w - sw - (H - sw)) + Math.PI * (H - sw);
  const { Ic, tint } = ICONS[sel] || OTHER;
  return (
    <View style={{ gap: 10 }}>
      <Press onPress={() => { setOpen(!open); setMenu(false); }} to={0.98} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[styles.lb, { height: H, borderRadius: H / 2 }]} accessibilityLabel={C.logBtn} accessibilityState={{ expanded: open }}>
        <Obsidian />
        {w ? (
          <Svg pointerEvents="none" width={w} height={H} style={StyleSheet.absoluteFill}>
            <Rect x={sw / 2} y={sw / 2} width={w - sw} height={H - sw} rx={rx} stroke="rgba(255,255,255,0.1)" strokeWidth={sw} fill="none" />
            {pct > 0 ? <Rect x={sw / 2} y={sw / 2} width={w - sw} height={H - sw} rx={rx} stroke={over ? '#FBBF24' : '#4ADE80'} strokeWidth={sw} fill="none" strokeLinecap="round" strokeDasharray={`${per * Math.min(1, pct)} ${per}`} /> : null}
          </Svg>
        ) : null}
        <View style={styles.lbIc}><Icon name="plus" size={18} color="#000000" width={3} /></View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size={16} font="head">{C.logBtn}</Txt>
          <Txt size={12} color={over ? '#FBBF24' : colors.muted}>{over ? C.logOver(fmtK(eaten), fmtK(out)) : C.logOf(fmtK(eaten), fmtK(out))}</Txt>
        </View>
        <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}><Icon name="down" size={18} color={colors.muted} /></View>
      </Press>
      {open ? (
        <View style={{ gap: 8 }}>
          <View style={styles.lbRow}>
            <Press onPress={() => setMenu(!menu)} to={0.97} style={styles.lbDrop} accessibilityLabel={C.pickMeal} accessibilityState={{ expanded: menu }}>
              <Ic size={17} color={tint} strokeWidth={2.2} />
              <Txt size={14.5} font="semibold" numberOfLines={1} style={{ flex: 1 }}>{mealName(food, sel)}</Txt>
              <View style={{ transform: [{ rotate: menu ? '180deg' : '0deg' }] }}><Icon name="down" size={16} color={colors.muted} /></View>
            </Press>
            <Press onPress={() => onLog(sel)} to={0.94} style={styles.lbGo} accessibilityLabel={`${C.logGo} ${mealName(food, sel)}`}>
              <Txt size={15} font="head" color="#000000">{C.logGo}</Txt>
            </Press>
          </View>
          {menu ? (
            <View style={styles.lbMenu}>
              {meals.map((m) => {
                const M = ICONS[m] || OTHER, on = m === sel;
                return (
                  <Press key={m} onPress={() => { setMenu(false); if (locked(m)) onLog(m); else setSel(m); }} style={[styles.lbItem, on && styles.lbItemOn]} accessibilityState={{ selected: on }} accessibilityLabel={mealName(food, m)}>
                    <M.Ic size={16} color={M.tint} strokeWidth={2.2} />
                    <Txt size={14} font={on ? 'bold' : 'medium'} style={{ flex: 1 }} numberOfLines={1}>{mealName(food, m)}</Txt>
                    {locked(m) ? <ProTag /> : on ? <Icon name="check" size={15} color={colors.fg} width={2.8} /> : null}
                  </Press>
                );
              })}
              <View style={styles.rule} />
              <Press onPress={() => { setMenu(false); onAddMeal(); }} style={styles.lbItem} accessibilityLabel={C.newMeal}>
                <Icon name="plus" size={15} color={colors.accentSoft} width={2.6} />
                <Txt size={14} font="bold" color={colors.accentSoft} style={{ flex: 1 }}>{C.newMeal}</Txt>
                {pro ? null : <ProTag />}
              </Press>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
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
  const [newMeal, setNewMeal] = useState<string | null>(null);
  const saveMeal = () => {
    const nm = (newMeal || '').trim().slice(0, 30);
    if (!nm) return;
    setFood((d) => { d.extra.push({ id: 'x' + uid(), n: nm }); });
    setNewMeal(null);
  };
  const all = useMemo(() => [...recipes.add, ...RECIPES.filter((r) => !recipes.del.includes(r.id))], [recipes]);
  const b = balance(food, gym, profile, today());
  const left = b.out - b.eaten, pct = b.out ? Math.min(1, b.eaten / b.out) : 0;
  const addRecipe = () => (pro ? setAdding(true) : openPro(R.proWhy));
  // Free: breakfast only. Every other meal, and adding meals, is Pro.
  const locked = (m: Meal) => !pro && m !== 'breakfast';
  const log = (m: Meal) => (locked(m) ? openPro(content.pro.mealLimit) : setLogging(m));
  // The nav's +: a recipe on Recipes, food for the meal of this time of day on Calories.
  useEffect(() => { if (!add) return; if (mode === 'recipes') addRecipe(); else log(pro ? mealNow() : 'breakfast'); }, [add]); // eslint-disable-line react-hooks/exhaustive-deps

  const body = (
      <>
        {mode !== 'recipes' ? <>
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

        <LogBar pct={pct} eaten={b.eaten} out={b.out} meals={mealsOn(food, today())} locked={locked} onLog={log} onAddMeal={() => (pro ? setNewMeal('') : openPro(content.pro.mealLimit))} />

        <View style={styles.card}>
          <Obsidian />
          {mealsOn(food, today()).map((m, i) => (
            <View key={m}>
              {i ? <View style={styles.rule} /> : null}
              <MealRow meal={m} locked={locked(m)} onOpen={() => (locked(m) ? openPro(content.pro.mealLimit) : setViewing(m))} />
            </View>
          ))}
        </View>
        {b.eaten > 0 ? (
          <Press to={0.97} onPress={() => confirm({ title: C.clearTitle, text: C.clearText, ok: C.clear, danger: true, onOk: () => { setFood((f) => { const d = today(); delete f.log[d]; if (f.quick) delete f.quick[d]; }); toast(C.cleared); } })} style={styles.clearBtn} accessibilityLabel={C.clearTitle}>
            <Icon name="trash" size={15} color={colors.danger} />
            <Txt size={14} font="bold" color={colors.danger}>{C.clearToday}</Txt>
          </Press>
        ) : null}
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
        <KeyboardAwareScrollView bottomOffset={30} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
          {body}
        </KeyboardAwareScrollView>
      )}
      {open ? <RecipeSheet key={open.id} r={open} onClose={() => setOpen(null)} onEdit={open.mine ? () => { const r = open; setOpen(null); setTimeout(() => setEdit(r), 260); } : undefined} /> : null}
      {edit ? <RecipeForm key={edit.id} r={edit} onClose={() => setEdit(null)} /> : null}
      {adding ? <RecipeForm r={null} onClose={() => setAdding(false)} /> : null}
      {maint ? <MaintSheet onClose={() => setMaint(false)} onCalc={() => setWizard(true)} /> : null}
      {wizard ? <MaintWizard onClose={() => setWizard(false)} /> : null}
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
  lb: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 12, paddingRight: 20, overflow: 'hidden', backgroundColor: '#0B0B0D' },
  lbIc: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', boxShadow: '0px 6px 16px -6px rgba(255,255,255,0.5)' },
  lbRow: { flexDirection: 'row', gap: 8 },
  lbDrop: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, paddingHorizontal: 16, borderRadius: 26, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.lineHi },
  lbGo: { height: 52, paddingHorizontal: 26, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', boxShadow: '0px 8px 20px -10px rgba(255,255,255,0.6)' },
  lbMenu: { paddingVertical: 6, borderRadius: 20, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.lineHi, boxShadow: '0px 16px 36px -14px rgba(0,0,0,0.9)' },
  lbItem: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 46, paddingHorizontal: 16 },
  lbItemOn: { backgroundColor: 'rgba(255,255,255,0.06)' },
  page: { zIndex: 45, elevation: 45, backgroundColor: colors.bg },
  pageHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 10 },
  pageBack: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.lineHi },
  clearBtn: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, height: 42, paddingHorizontal: 18, borderRadius: 99, backgroundColor: 'rgba(239,68,68,0.08)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)' },
  explore: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20, backgroundColor: 'rgba(74,222,128,0.07)', borderWidth: 1, borderColor: 'rgba(74,222,128,0.3)' },
  exploreIc: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  wrap: { paddingHorizontal: 20, paddingTop: 4, gap: 14 },
  card: { gap: 10, padding: 18, borderRadius: 26, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  target: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 28, paddingHorizontal: 10, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.06)' },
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
