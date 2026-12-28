// Food: a glass card for today's calories against your target, your meals (breakfast, lunch, dinner and
// any you add) each with a Log calories button, and recipes in a row underneath.
import { Coffee, Cookie, Moon, Sun, CalendarDays } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect } from 'react-native-svg';
import { Portal } from '../components/Portal';
import { manualOn } from '../helpers/gym';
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
import { colors, font } from '../constants/theme';
import { Meal, Profile, Recipe } from '../constants/types';
import { fmtK, longDay, nice, today, uid, weekKeys, WEEK } from '../helpers/dates';
import { balance, bodyBurn, eatenOn, loggedOn, mealNow, entryInfo, mealKcal, mealName, mealsOn, unitTxt } from '../helpers/food';
import { useStore } from '../store';

const R = content.food, Q = content.quickFood, C = content.cal, G = content.goalSetup;
const ICONS: Record<string, { Ic: typeof Coffee; tint: string }> = {
  breakfast: { Ic: Coffee, tint: '#FBBF24' },
  lunch: { Ic: Sun, tint: '#FF8A4C' },
  dinner: { Ic: Moon, tint: '#FDFDFD' },
};
const OTHER = { Ic: Cookie, tint: '#7DD3FC' };

// What's in a meal, with steppers; extra meals can be removed here.
function MealSheet({ meal, day, onLog, onClose }: { meal: Meal; day: string; onLog: () => void; onClose: () => void }) {
  const { food, setFood, confirm } = useStore();
  const k = day;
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
// Today's finished workout rounds not yet added to calories burnt, as one suggestion: the rounds since the
// last one you added. Added rounds leave a marker (src 'r' + the last round's time), so they aren't offered again.
function burnSuggestions(gym: ReturnType<typeof useStore>['gym'], k = today()) {
  const marks = (gym.burn[k] || []).map((e) => e.src || '').filter((x) => x.startsWith('r')).map((x) => Number(x.slice(1)) || 0);
  const after = marks.length ? Math.max(...marks) : 0;
  const pending = (gym.rounds?.days[k] || []).filter((r) => r.at > after);
  const kcal = Math.round(pending.reduce((a, r) => a + r.kcal, 0));
  if (!pending.length || kcal < 1) return [];
  return [{ src: 'r' + Math.max(...pending.map((r) => r.at)), n: C.roundsSugg(pending.length), k: kcal }];
}

// Your details and weight-loss goal, asked before the tracker. The daily deficit is the goal spread over the
// weeks (7,700 kcal a kg), capped at 1,000 kcal a day, and never below 1,200 (women) or 1,500 (men) a day to eat.
export const goalReady = (P: Profile) => !!(P.sex && P.age && P.weightKg && P.heightCm && P.loseKg && P.weeks);
const KCAL_PER_KG = 7700, MAX_DEFICIT = 1000;
const GREEN = '#4ADE80', YELLOW = '#FACC15', RED = '#F87171', BLUE = '#60A5FA';
export function dailyGoal(P: Profile) {
  const maint = bodyBurn(P).kcal, floor = P.sex === 'female' ? 1200 : 1500;
  const want = P.loseKg && P.weeks ? Math.round((P.loseKg * KCAL_PER_KG) / (P.weeks * 7)) : 0;
  const deficit = Math.max(0, Math.min(want, MAX_DEFICIT, maint - floor));
  return { maint, want, deficit, capped: deficit < want };
}

function Stepper({ label, value, unit, onMinus, onPlus }: { label: string; value: string; unit: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <View style={styles.gStep}>
      <Txt size={14.5} style={{ flex: 1 }}>{label}</Txt>
      <Press onPress={onMinus} hitSlop={6} style={styles.gStepBtn} accessibilityLabel={`Less ${label}`}><Icon name="minus" size={16} width={2.6} /></Press>
      <View style={{ minWidth: 86, alignItems: 'center' }}><Txt size={17} font="head">{`${value} ${unit}`}</Txt></View>
      <Press onPress={onPlus} hitSlop={6} style={styles.gStepBtn} accessibilityLabel={`More ${label}`}><Icon name="plus" size={16} width={2.6} /></Press>
    </View>
  );
}

function GoalSetup({ onDone }: { onDone: () => void }) {
  const { profile, setProfile, toast } = useStore();
  const [sex, setSex] = useState<'male' | 'female' | undefined>(profile.sex);
  const [age, setAge] = useState(profile.age ? String(profile.age) : '');
  const [kg, setKg] = useState(profile.weightKg ? String(profile.weightKg) : '');
  const [cm, setCm] = useState(profile.heightCm ? String(profile.heightCm) : '');
  const [lose, setLose] = useState(profile.loseKg || 2);
  const [weeks, setWeeks] = useState(profile.weeks || 6);
  const n = (v: string) => Number(v.replace(/[^0-9.]/g, ''));
  const ok = !!sex && n(age) >= 13 && n(age) <= 100 && n(kg) >= 30 && n(kg) <= 300 && n(cm) >= 100 && n(cm) <= 250;
  const preview = ok ? dailyGoal({ ...profile, own: undefined, sex, age: n(age), weightKg: n(kg), heightCm: n(cm), loseKg: lose, weeks }) : null;
  const save = () => {
    if (!ok) { toast(G.fill); return; }
    setProfile((p) => { p.sex = sex; p.age = Math.round(n(age)); p.weightKg = n(kg); p.heightCm = Math.round(n(cm)); p.loseKg = lose; p.weeks = weeks; delete p.own; });
    onDone();
  };
  return (
    <View style={{ gap: 14 }}>
      <Txt size={26} font="display" spacing={-0.02}>{G.title}</Txt>
      <View style={styles.gCard}>
        <Obsidian />
        <Txt size={16} font="head">{G.about}</Txt>
        <View style={styles.gRow}>
          <View style={{ flex: 1, gap: 6 }}>
            <Txt size={12.5} color={colors.muted}>{G.sex}</Txt>
            <View style={styles.seg}>
              {(['male', 'female'] as const).map((x) => (
                <Press key={x} onPress={() => setSex(x)} style={[styles.segBtn, sex === x && styles.segOn]} accessibilityState={{ selected: sex === x }} accessibilityLabel={G[x]}>
                  <Txt size={13.5} font="semibold" color={sex === x ? '#000000' : colors.fg}>{G[x]}</Txt>
                </Press>
              ))}
            </View>
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Txt size={12.5} color={colors.muted}>{G.age}</Txt>
            <Field value={age} onChangeText={(t) => setAge(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" maxLength={3} placeholder="30" />
          </View>
        </View>
        <View style={styles.gRow}>
          <View style={{ flex: 1, gap: 6 }}>
            <Txt size={12.5} color={colors.muted}>{G.weight}</Txt>
            <Field value={kg} onChangeText={(t) => setKg(t.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" maxLength={5} placeholder="70" />
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Txt size={12.5} color={colors.muted}>{G.height}</Txt>
            <Field value={cm} onChangeText={(t) => setCm(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" maxLength={3} placeholder="170" />
          </View>
        </View>
      </View>
      <View style={styles.gCard}>
        <Obsidian />
        <Txt size={16} font="head">{G.goal}</Txt>
        <Stepper label={G.lose} value={String(lose)} unit="kg" onMinus={() => setLose((v) => Math.max(0.5, Math.round((v - 0.5) * 2) / 2))} onPlus={() => setLose((v) => Math.min(30, Math.round((v + 0.5) * 2) / 2))} />
        <Stepper label={G.inWeeks} value={String(weeks)} unit={weeks === 1 ? 'week' : 'weeks'} onMinus={() => setWeeks((v) => Math.max(2, v - 1))} onPlus={() => setWeeks((v) => Math.min(52, v + 1))} />
        {preview ? (
          <Txt size={12.5} color={preview.capped ? '#FBBF24' : colors.muted} lh={1.45}>{preview.capped ? G.capped(fmtK(preview.deficit)) : G.preview(fmtK(preview.deficit))}</Txt>
        ) : null}
      </View>
      <Btn label={G.see} onPress={save} disabled={!ok} />
      <Txt size={12} color={colors.muted} lh={1.5}>{G.note}</Txt>
    </View>
  );
}

// The daily tracker. Your deficit today = what your body burns + workout − food. The bar is food
// eaten against today's food budget (body burn − your daily deficit goal + workout). Tap Food eaten to
// log by meal; type workout calories, or add today's workout or walk with one tap.
function Tracker({ eaten, onFood, onEdit, onWorkout, onWeek }: { eaten: number; onFood: () => void; onEdit: () => void; onWorkout?: () => void; onWeek: () => void }) {
  const { profile, gym, setGym, food } = useStore();
  const k = today();
  const { maint, deficit: goal } = dailyGoal(profile);
  const burnt = manualOn(gym, k);
  const [wk, setWk] = useState(burnt ? String(burnt) : '');
  useEffect(() => { setWk(burnt ? String(burnt) : ''); }, [burnt]);
  // Workout calories live as one entry with the total; workouts or walks you've added from the
  // suggestions leave a zero marker (src) so they aren't offered again.
  const marks = (g: typeof gym) => (g.burn[k] || []).filter((e) => e.src).map((e) => ({ ...e, k: 0 }));
  const setBurnt = (t: string) => {
    const v = t.replace(/[^0-9]/g, '').slice(0, 4);
    setWk(v);
    const n = Math.min(3000, Number(v) || 0);
    setGym((g) => { g.burn[k] = [...(n ? [{ n: C.workoutField, k: n, t: Date.now() }] : []), ...marks(g)]; });
  };
  const sugg = burnSuggestions(gym, k);
  const addSugg = (x: { n: string; k: number; src: string }) => setGym((g) => {
    const prev = (g.burn[k] || []).reduce((a, e) => a + (e.k || 0), 0);
    g.burn[k] = [{ n: C.workoutField, k: Math.min(3000, prev + x.k), t: Date.now() }, ...marks(g), { n: x.n, k: 0, t: Date.now(), src: x.src }];
  });
  const balanceNow = maint + burnt - eaten; // positive: deficit, negative: surplus
  const budget = maint - goal + burnt, left = budget - eaten;
  // Which message to show:
  //  empty – nothing logged yet today
  //  over  – surplus (red)
  //  close – a deficit, but smaller than your goal (yellow)
  //  great – at or up to 20% past your goal (green)
  //  low   – far past your goal: more than 20% beyond it, or under the safe minimum, judged from 6 pm (blue)
  //  on    – far past your goal earlier in the day, with room left to eat (green)
  const floor = profile.sex === 'female' ? 1200 : 1500, evening = new Date().getHours() >= 18;
  const logged = loggedOn(food, k);
  const status = !logged ? 'empty'
    : balanceNow < 0 ? 'over'
    : balanceNow < goal ? 'close'
    : evening && (balanceNow > goal * 1.2 || eaten < floor) ? 'low'
    : balanceNow <= goal * 1.2 ? 'great' : 'on';
  // The bar runs from nothing eaten to everything you burn today (body + workout); the line marks your food
  // budget, i.e. where your target deficit starts. Green: deficit at or beyond target. Yellow: still a deficit,
  // but short of target. Red: surplus.
  const burnTotal = maint + burnt;
  const pct = burnTotal > 0 ? Math.min(1, eaten / burnTotal) : 1;
  const mark = burnTotal > 0 ? Math.max(0, Math.min(1, budget / burnTotal)) : 1;
  const walk30 = Math.round(3.5 * (profile.weightKg || 70) * 0.5);
  const wkTotal = weekTotal(food, gym, maint);
  const tone = status === 'over' ? RED : status === 'close' ? YELLOW : status === 'low' ? BLUE : status === 'empty' ? colors.fg : GREEN;
  const M = C.st[status];
  return (
    <View style={styles.tCard}>
      <Obsidian />
      <Press onPress={onEdit} hitSlop={8} style={styles.editIc} accessibilityLabel={C.editDetails}>
        <Icon name="edit" size={15} color={colors.fg} />
      </Press>
      <View style={{ alignItems: 'center', gap: 2 }}>
        <Txt size={28} font="display" color={tone} center>{M.title}</Txt>
        <Txt size={14.5} color={colors.muted} center lh={1.4} style={{ paddingHorizontal: 8 }}>{M.sub}</Txt>
        <Txt size={46} font="head" color={tone} center lh={1.2}>{`${fmtK(status === 'empty' ? budget : Math.abs(balanceNow))} kcal`}</Txt>
        {M.unit ? <Txt size={12.5} color={colors.muted} center>{M.unit}</Txt> : null}
      </View>
      <View style={{ gap: 6 }}>
        <View style={styles.tBarWrap}>
          <View style={styles.tBar}><View style={[styles.tFill, { width: `${pct * 100}%`, backgroundColor: tone }]} /></View>
          {goal ? <View pointerEvents="none" style={[styles.tMark, { left: `${mark * 100}%` }]} /> : null}
        </View>
        {goal ? (
          <View style={{ height: 16 }}>
            <View style={mark > 0.72 ? styles.tMarkR : mark < 0.28 ? styles.tMarkL : [styles.tMarkLbl, { left: `${mark * 100}%` }]}><Txt size={11} font="semibold" color={colors.muted} numberOfLines={1}>{C.goalMark(fmtK(goal))}</Txt></View>
          </View>
        ) : null}
      </View>
      {status !== 'empty' ? <Txt size={16} font="semibold" center color={left >= 0 ? colors.fg : tone}>{left >= 0 ? C.canEat(fmtK(left)) : C.overBudget(fmtK(-left))}</Txt> : null}
      {left < 0 ? (
        <View style={styles.tip}>
          <Txt size={13.5} color="#FDE68A" center lh={1.45}>{C.tip(fmtK(walk30))}</Txt>
          {onWorkout ? <Btn label={C.startWorkout} onPress={onWorkout} /> : null}
        </View>
      ) : null}
      <View style={styles.gRow}>
        <View style={{ flex: 1, gap: 6 }}>
          <Txt size={12.5} color={colors.muted}>{C.foodField}</Txt>
          {/* not typed into: tapping opens today's meals */}
          <Press onPress={onFood} to={0.97} style={styles.fakeField} accessibilityLabel={C.foodField}>
            <Txt size={16} color={eaten ? colors.fg : colors.faint} style={{ flex: 1 }}>{eaten ? fmtK(eaten) : '0'}</Txt>
            <Icon name="chev" size={14} color={colors.muted} />
          </Press>
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <Txt size={12.5} color={colors.muted}>{C.workoutField}</Txt>
          <Field value={wk} onChangeText={setBurnt} keyboardType="number-pad" maxLength={4} placeholder="0" />
        </View>
      </View>
      {sugg.length ? (
        <View style={{ gap: 6 }}>
          {sugg.map((x) => (
            <Press key={x.src} onPress={() => addSugg(x)} to={0.97} style={styles.sugg} accessibilityLabel={C.addSugg(x.n, fmtK(x.k))}>
              <Icon name="plus" size={13} color={colors.fg} width={2.8} />
              <Txt size={12.5} style={{ flex: 1 }} numberOfLines={1}>{C.addSugg(x.n, fmtK(x.k))}</Txt>
            </Press>
          ))}
        </View>
      ) : null}
      {/* this week's running total; opens the week */}
      <Press onPress={onWeek} to={0.96} style={styles.weekChip} accessibilityLabel={C.weekTitle}>
        <CalendarDays size={15} color={colors.fg} strokeWidth={2.2} />
        <Txt size={13.5} font="semibold">{C.weekTitle}</Txt>
        {wkTotal !== null ? <Txt size={13} font="bold" color={wkTotal >= 0 ? GREEN : RED}>{`${wkTotal >= 0 ? '−' : '+'}${fmtK(Math.abs(wkTotal))} kcal`}</Txt> : null}
        <Icon name="chev" size={13} color={colors.muted} />
      </Press>
    </View>
  );
}

// This week, Monday to Sunday: each day's deficit (green, "−420") or surplus (red, "+180") against what you
// burnt, from the days you logged food. Tap a day to log it. Below: the week's total and roughly how much fat
// that is (7,700 kcal a kg), plus a nudge to log the days left blank.
// The week's total deficit from logged days (null if none logged yet).
function weekTotal(food: ReturnType<typeof useStore>['food'], gym: ReturnType<typeof useStore>['gym'], maint: number) {
  const t = today();
  const ks = weekKeys().filter((k) => k <= t && loggedOn(food, k));
  return ks.length ? ks.reduce((a, k) => a + maint + manualOn(gym, k) - eatenOn(food, k), 0) : null;
}

function ThisWeek({ onDay, onClose }: { onDay: (k: string) => void; onClose: () => void }) {
  const { food, gym, profile } = useStore();
  const t = today();
  const { maint } = dailyGoal(profile);
  const days = weekKeys().map((k) => {
    const future = k > t, has = !future && loggedOn(food, k);
    const d = has ? maint + manualOn(gym, k) - eatenOn(food, k) : 0;
    return { k, future, has, d };
  });
  const tracked = days.filter((x) => x.has), blank = days.filter((x) => !x.future && !x.has && x.k !== t).length;
  const total = tracked.reduce((a, x) => a + x.d, 0);
  const fat = Math.abs(total) / KCAL_PER_KG;
  const done = t >= days[6].k; // Sunday: the week is complete
  return (
    <Sheet onClose={onClose} eyebrow={C.weekUnit} title={C.weekTitle}>
      <View style={styles.wkRow}>
        {days.map((x, i) => {
          const now = x.k === t;
          return (
            <Press key={x.k} disabled={x.future} onPress={() => { onClose(); setTimeout(() => onDay(x.k), 280); }} to={0.94} style={[styles.wkDay, now && styles.wkNow, x.future && { opacity: 0.4 }]} accessibilityLabel={nice(x.k)}>
              <Txt size={11} font="bold" color={now ? colors.fg : colors.muted}>{WEEK[(i + 1) % 7].slice(0, 1)}</Txt>
              {x.has ? (
                <Txt size={12} font="bold" color={x.d >= 0 ? GREEN : RED} numberOfLines={1} adjustsFontSizeToFit>{`${x.d >= 0 ? '−' : '+'}${fmtK(Math.abs(x.d))}`}</Txt>
              ) : (
                <Txt size={12} color={colors.faint}>{x.future ? '' : '–'}</Txt>
              )}
            </Press>
          );
        })}
      </View>
      {tracked.length ? (
        <View style={{ gap: 4 }}>
          <Txt size={15} font="semibold" color={total >= 0 ? GREEN : RED}>
            {total >= 0 ? (done ? C.weekLost(fmtK(total), fat.toFixed(2)) : C.weekSoFar(fmtK(total), fat.toFixed(2))) : C.weekGain(fmtK(-total), fat.toFixed(2))}
          </Txt>
          <Txt size={12} color={colors.muted} lh={1.45}>{C.weekNote}</Txt>
        </View>
      ) : (
        <Txt size={13} color={colors.muted}>{C.weekEmpty}</Txt>
      )}
      {blank ? (
        <View style={styles.wkNudge}>
          <Txt size={12.5} style={{ flex: 1 }} lh={1.4}>{C.weekBlank(blank)}</Txt>
        </View>
      ) : null}
    </Sheet>
  );
}

// Today's meals in a sheet: Breakfast, Lunch, Dinner (and any you added), each with its calories,
// a Log button and a clear button; tap a meal to see what's in it. Add meal and Clear today below.
function MealsSheet({ day, onClose, locked, onLog, onView, onAddMeal }: { day: string; onClose: () => void; locked: (m: Meal) => boolean; onLog: (m: Meal) => void; onView: (m: Meal) => void; onAddMeal: () => void }) {
  const { food, setFood, confirm, toast, pro } = useStore();
  const k = day;
  const meals = mealsOn(food, k);
  const kcal = (m: Meal) => mealKcal(food, k, m) + (food.quick?.[k]?.[m] || 0);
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
    <Sheet onClose={onClose} eyebrow={k === today() ? longDay() : nice(k)} title={k === today() ? C.mealsTitle : C.mealsOn(nice(k))} footer={(close) => <Btn label={C.saveTotal(fmtK(total))} onPress={close} />}>
      <View style={styles.mList}>
        {meals.map((m, i) => {
          const { Ic, tint } = ICONS[m] || OTHER, n = kcal(m);
          return (
            <View key={m} style={[styles.mRow, i > 0 && styles.mRowLine]}>
              <Press onPress={() => (locked(m) ? onLog(m) : onView(m))} to={0.98} style={styles.mMain} accessibilityLabel={mealName(food, m)}>
                <View style={[styles.mIc, { backgroundColor: `${tint}1F` }]}><Ic size={18} color={tint} strokeWidth={2.2} /></View>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Txt size={15} font="semibold" numberOfLines={1}>{mealName(food, m)}</Txt>
                    {locked(m) ? <ProTag /> : null}
                  </View>
                </View>
                <View style={[styles.kBadge, !n && { opacity: 0.5 }]}><Txt size={12} font="bold">{`${fmtK(n)} kcal`}</Txt></View>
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

export function FoodScreen({ mode, add, bottom, embedded, onRecipes, onWorkout }: { mode: 'calories' | 'recipes' | 'both'; add: number; bottom: number; embedded?: boolean; onRecipes?: () => void; onWorkout?: () => void }) {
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
  const [meals, setMeals] = useState(false); // the meals sheet
  const [day, setDay] = useState(today()); // the day being logged (today, or an earlier day this week)
  const openMeals = (k: string) => { setDay(k); setMeals(true); };
  const [setupOpen, setSetupOpen] = useState(false); // editing your details and goal
  const [week, setWeek] = useState(false); // this week's sheet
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
        {setupOpen || !goalReady(profile) ? (
          <GoalSetup onDone={() => setSetupOpen(false)} />
        ) : (
          <Tracker eaten={b.eaten} onFood={() => openMeals(today())} onEdit={() => setSetupOpen(true)} onWorkout={onWorkout} onWeek={() => setWeek(true)} />
        )}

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
      {week ? <ThisWeek onDay={openMeals} onClose={() => setWeek(false)} /> : null}
      {meals ? <MealsSheet day={day} onClose={() => setMeals(false)} locked={locked} onLog={log} onView={(m) => setViewing(m)} onAddMeal={() => (pro ? setNewMeal('') : openPro(content.pro.mealLimit))} /> : null}
      {logging ? <AddFoodSheet day={day} meal={logging} onClose={() => setLogging(null)} /> : null}
      {viewing ? <MealSheet key={viewing} day={day} meal={viewing} onClose={() => setViewing(null)} onLog={() => setLogging(viewing)} /> : null}
      {newMeal !== null ? (
        <Dialog onClose={() => setNewMeal(null)} eyebrow={Q.today} title={C.newMeal}>
          <Field accent="#34D399" value={newMeal} onChangeText={setNewMeal} placeholder={C.mealNamePh} autoFocus maxLength={30} returnKeyType="done" onSubmitEditing={saveMeal} />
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
  gCard: { gap: 12, padding: 16, borderRadius: 22, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: colors.line },
  gRow: { flexDirection: 'row', gap: 12 },
  seg: { flexDirection: 'row', height: 52, padding: 4, gap: 4, borderRadius: 16, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  segBtn: { flex: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: '#FFFFFF' },
  gStep: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  gStepBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.lineHi },
  tCard: { gap: 14, padding: 18, borderRadius: 26, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: colors.line },
  tBarWrap: { height: 22, justifyContent: 'center' },
  tBar: { height: 12, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  tMark: { position: 'absolute', top: 0, bottom: 0, width: 3, marginLeft: -1.5, borderRadius: 2, backgroundColor: '#FFFFFF', boxShadow: '0px 0px 6px rgba(0,0,0,0.9)' },
  tMarkR: { position: 'absolute', top: 0, right: 0 },
  tMarkL: { position: 'absolute', top: 0, left: 0 },
  tMarkLbl: { position: 'absolute', top: 0, width: 140, marginLeft: -70, alignItems: 'center' },
  tFill: { height: '100%', borderRadius: 99, backgroundColor: '#FFFFFF' },
  tip: { gap: 12, padding: 14, borderRadius: 18, backgroundColor: 'rgba(251,191,36,0.1)', borderWidth: 1, borderColor: 'rgba(251,191,36,0.3)' },
  fakeField: { flexDirection: 'row', alignItems: 'center', height: 52, paddingHorizontal: 16, borderRadius: 16, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.lineHi },
  sugg: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 36, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  editIc: { position: 'absolute', top: 14, right: 14, zIndex: 2, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.lineHi },
  weekChip: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: 8, height: 42, paddingHorizontal: 16, borderRadius: 21, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.lineHi },
  wkRow: { flexDirection: 'row', gap: 5 },
  wkDay: { flex: 1, alignItems: 'center', gap: 5, paddingVertical: 9, paddingHorizontal: 2, borderRadius: 12, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  wkNow: { borderColor: '#FFFFFF' },
  wkNudge: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: colors.line },
  kBadge: { paddingHorizontal: 9, height: 26, borderRadius: 99, justifyContent: 'center', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.lineHi },
  mList: { borderRadius: 20, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  mRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 64, paddingHorizontal: 12 },
  mRowLine: { borderTopWidth: 1, borderTopColor: colors.line },
  mMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  mIc: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  mClear: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2 },
  mLog: { height: 34, paddingHorizontal: 16, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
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
