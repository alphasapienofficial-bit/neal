// Food: a glass card for today's calories against your target, your meals (breakfast, lunch, dinner and
// any you add) each with a Log calories button, and recipes in a row underneath.
import { Activity, CalendarDays, ChevronDown, ChevronRight, Coffee, Cookie, Dumbbell, EllipsisVertical, Flame, Footprints, House, Info, Layers, Moon, Plus, Sun, Target, Trophy, Utensils } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Portal } from '../components/Portal';
import { burntOn, manualOn, roundsKcal, roundsOn, walksKcal, walksOn } from '../helpers/gym';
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
import { Button } from '../components/Button';
import { Btn, Chip, Field, ProTag, VegMark } from '../components/ui';
import { content } from '../constants/content';
import { RECIPES } from '../constants/recipes';
import { ACCENT, colors, font } from '../constants/theme';
import { Meal, Profile, Recipe } from '../constants/types';
import { fmtK, longDay, nice, today, uid, weekKeys, WEEK } from '../helpers/dates';
import { balance, bodyBurn, eatenOn, loggedOn, mealNow, entryInfo, mealKcal, mealName, mealsOn, unitTxt } from '../helpers/food';
import { useStore } from '../store';
import { Slider } from '../rounds/ui';
import { CUT_WOMEN, GREENRISE, MEN } from '../rounds/planImages';
import { PhotoTop } from '../rounds/PhotoTop';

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
    <Sheet onClose={onClose} eyebrow={`${fmtK(mealKcal(food, k, meal) + typed)} kcal`} title={mealName(food, meal)} footer={(close) => <Btn green label={C.logBtn} icon="plus" onPress={() => { close(); setTimeout(onLog, 260); }} />}>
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
// Your details and weight-loss goal, asked before the tracker. The daily deficit is the goal spread over the
// weeks (7,700 kcal a kg), capped at 1,000 kcal a day, and never below 1,200 (women) or 1,500 (men) a day to eat.
export const goalReady = (P: Profile) => !!(P.sex && P.age && P.weightKg && P.heightCm && P.loseKg && P.weeks);
const KCAL_PER_KG = 7700, MAX_DEFICIT = 1000;
const GREEN = '#4ADE80', YELLOW = '#FACC15', RED = '#F87171', BLUE = '#60A5FA';
const WARM = '#FFF4E8'; // warm white for text on the calorie card
const NEON = '#4DFF5E'; // the glowing green of the Calories screen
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

// Calories' green, for its main buttons
const CAL_GREEN = ['#86EFAC', '#34D399', '#059669'] as const;

function GoalSetup({ onDone, inSheet }: { onDone: () => void; inSheet?: boolean }) {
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
      {inSheet ? null : <Txt size={26} font="display" spacing={-0.02}>{G.title}</Txt>}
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
      <Button label={inSheet ? C.budgetSave : G.see} onPress={save} disabled={!ok} stops={CAL_GREEN} text="#000000" />
      <Txt size={inSheet ? 11.5 : 12} color={colors.faint} lh={1.5}>{G.note}</Txt>
    </View>
  );
}

// Your goal, from the goal card on home. At the top, in big: how much you'll lose this week. Below, how much
// you want to lose (a slider) and over how many weeks (− / +), the deficit a day that takes, then your
// details with Edit. Nothing is stored while you move things; Save (ember) stores it and lights up only
// once something has changed. The Calories deficit reads the same numbers.
const EMBER_STOPS = ['#FFA05C', '#FF6A2E', '#E8461E'] as const;
// Your details, read-only or as fields (Edit). Memoized: dragging the goal slider doesn't redraw it.
const DetailsCard = React.memo(function DetailsCard({ edit, onEdit, sex, age, kg, cm, setSex, setAge, setKg, setCm }: {
  edit: boolean; onEdit: () => void; sex?: 'male' | 'female'; age: string; kg: string; cm: string;
  setSex: (v: 'male' | 'female') => void; setAge: (v: string) => void; setKg: (v: string) => void; setCm: (v: string) => void;
}) {
  return (
    <View style={styles.gCard}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Txt size={16} font="head" style={{ flex: 1 }}>{G.about}</Txt>
        <Press onPress={onEdit} hitSlop={8} style={styles.gEdit} accessibilityLabel={edit ? C.goalDoneEdit : C.goalEdit}>
          <Txt size={13} font="semibold" color={ACCENT.workout}>{edit ? C.goalDoneEdit : C.goalEdit}</Txt>
        </Press>
      </View>
      {!edit ? (
        <View style={styles.gFacts}>
          {([[G.sex, sex ? G[sex] : '—'], [G.age, age || '—'], [G.weight, kg || '—'], [G.height, cm || '—']] as [string, string][]).map(([l, v]) => (
            <View key={l} style={{ width: '50%', gap: 2, paddingVertical: 6 }}>
              <Txt size={12} color={colors.muted}>{l}</Txt>
              <Txt size={16} font="semibold">{v}</Txt>
            </View>
          ))}
        </View>
      ) : (
        <View style={{ gap: 12 }}>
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
      )}
    </View>
  );
});

// This week in big, then how much (slider) and how long (− / +), then the deficit a day. Memoized, with
// stable callbacks, so a drag only redraws this part.
const GoalControls = React.memo(function GoalControls({ lose, weeks, onLose, onMinus, onPlus, line }: {
  lose: number; weeks: number; onLose: (v: number) => void; onMinus: () => void; onPlus: () => void; line: string;
}) {
  const perWeek = useMemo(() => Math.round((lose / weeks) * 10) / 10, [lose, weeks]);
  return (
    <>
      <View style={styles.gHero} accessible accessibilityLabel={C.goalWeekA11y(String(perWeek))}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
          <Txt size={60} font="display" color={ACCENT.workout} spacing={-0.04}>{String(perWeek)}</Txt>
          <Txt size={22} font="head" style={{ marginBottom: 11 }}>kg</Txt>
        </View>
        <Txt size={14.5} color={colors.muted}>{C.goalThisWeek}</Txt>
      </View>
      <View style={styles.gCard}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Txt size={14.5} style={{ flex: 1 }}>{G.lose}</Txt>
          <Txt size={17} font="head">{`${lose} kg`}</Txt>
        </View>
        <Slider min={0.5} max={30} step={0.5} value={lose} onChange={onLose} label={G.lose} />
        <Stepper label={G.inWeeks} value={String(weeks)} unit={weeks === 1 ? 'week' : 'weeks'} onMinus={onMinus} onPlus={onPlus} />
        <Txt size={13} color={colors.muted} lh={1.45}>{line}</Txt>
      </View>
    </>
  );
});

// Your goal and details, from the chip on home: your details first (with Edit), then the goal. Nothing
// is stored while you change things; Save (ember) stores it and works only once something changed.
export function GoalSheet({ onClose }: { onClose: () => void }) {
  const { profile, setProfile, toast } = useStore();
  const [lose, setLose] = useState(profile.loseKg || 2);
  const [weeks, setWeeks] = useState(profile.weeks || 6);
  const [edit, setEdit] = useState(!goalReady(profile));
  const [sex, setSex] = useState<'male' | 'female' | undefined>(profile.sex);
  const [age, setAge] = useState(profile.age ? String(profile.age) : '');
  const [kg, setKg] = useState(profile.weightKg ? String(profile.weightKg) : '');
  const [cm, setCm] = useState(profile.heightCm ? String(profile.heightCm) : '');
  const n = (v: string) => Number(v.replace(/[^0-9.]/g, ''));
  const ok = !!sex && n(age) >= 13 && n(age) <= 100 && n(kg) >= 30 && n(kg) <= 300 && n(cm) >= 100 && n(cm) <= 250;
  const g = useMemo(() => (ok ? dailyGoal({ ...profile, own: undefined, sex, age: n(age), weightKg: n(kg), heightCm: n(cm), loseKg: lose, weeks }) : null),
    [ok, profile, sex, age, kg, cm, lose, weeks]); // eslint-disable-line react-hooks/exhaustive-deps
  const line = g ? (g.capped ? C.goalCapped(fmtK(g.want), fmtK(g.deficit)) : C.goalDeficit(fmtK(g.deficit))) : C.goalNeedDetails;
  const changed = lose !== profile.loseKg || weeks !== profile.weeks || sex !== profile.sex || n(age) !== (profile.age || 0) || n(kg) !== (profile.weightKg || 0) || n(cm) !== (profile.heightCm || 0);
  const onEdit = useCallback(() => setEdit((v) => !v), []);
  const onMinus = useCallback(() => setWeeks((v) => Math.max(1, v - 1)), []);
  const onPlus = useCallback(() => setWeeks((v) => Math.min(52, v + 1)), []);
  const save = (close: () => void) => {
    if (!ok) { toast(G.fill); setEdit(true); return; }
    setProfile((p) => { p.sex = sex; p.age = Math.round(n(age)); p.weightKg = n(kg); p.heightCm = Math.round(n(cm)); p.loseKg = lose; p.weeks = weeks; delete p.own; });
    close();
  };
  return (
    <Sheet onClose={onClose} eyebrow={C.goalEyebrow} title={C.goalSheetTitle} tall
      footer={(close: () => void) => <Button label={C.budgetSave} onPress={() => save(close)} disabled={!changed || !ok} stops={EMBER_STOPS} text="#000000" />}>
      {() => (
        <View style={{ gap: 14 }}>
          <DetailsCard edit={edit} onEdit={onEdit} sex={sex} age={age} kg={kg} cm={cm} setSex={setSex} setAge={setAge} setKg={setKg} setCm={setCm} />
          <GoalControls lose={lose} weeks={weeks} onLose={setLose} onMinus={onMinus} onPlus={onPlus} line={line} />
        </View>
      )}
    </Sheet>
  );
}

// The first time the app opens: a full-screen "Before we start" page. Pick male or female (photo cards),
// then age, weight and height, then how much you want to lose and over how long, with the pace and the
// deficit it takes. Let's go saves it all; Skip for now leaves it for later (the goal card asks again).
export function Onboarding({ onDone }: { onDone: () => void }) {
  const { profile, setProfile, setPrefs } = useStore();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [sex, setSex] = useState<'male' | 'female' | undefined>(profile.sex);
  const [age, setAge] = useState(profile.age ? String(profile.age) : '');
  const [kg, setKg] = useState(profile.weightKg ? String(profile.weightKg) : '');
  const [cm, setCm] = useState(profile.heightCm ? String(profile.heightCm) : '');
  const [lose, setLose] = useState(profile.loseKg || 4);
  const [weeks, setWeeks] = useState(profile.weeks || 8);
  const n = (v: string) => Number(v.replace(/[^0-9.]/g, ''));
  const ok = !!sex && n(age) >= 13 && n(age) <= 100 && n(kg) >= 30 && n(kg) <= 300 && n(cm) >= 100 && n(cm) <= 250;
  const g = ok ? dailyGoal({ ...profile, own: undefined, sex, age: n(age), weightKg: n(kg), heightCm: n(cm), loseKg: lose, weeks }) : null;
  const perWeek = Math.round((lose / weeks) * 10) / 10;
  const finish = (save: boolean) => {
    if (save) setProfile((p) => { p.sex = sex; p.age = Math.round(n(age)); p.weightKg = n(kg); p.heightCm = Math.round(n(cm)); p.loseKg = lose; p.weeks = weeks; delete p.own; });
    setPrefs((p) => { p.onboarded = true; });
    onDone();
  };
  const card = Math.floor((Math.min(width, 560) - 40 - 12) / 2);
  return (
    <Portal>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#000000' }]}>
        <Svg width={width} height={360} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none">
          <Defs>
            <RadialGradient id="obGlow" gradientUnits="userSpaceOnUse" cx={width * 0.15} cy={-40} r={Math.max(width * 0.9, 360)}>
              <Stop offset="0" stopColor={ACCENT.workout} stopOpacity={0.32} /><Stop offset="0.5" stopColor={ACCENT.workout} stopOpacity={0.08} /><Stop offset="1" stopColor={ACCENT.workout} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={width} height={360} fill="url(#obGlow)" />
        </Svg>
        <KeyboardAwareScrollView bottomOffset={120} contentContainerStyle={{ paddingTop: insets.top + 28, paddingBottom: 150, paddingHorizontal: 20, gap: 22, width: '100%', maxWidth: 560, alignSelf: 'center' }} showsVerticalScrollIndicator={false}>
          <View style={{ gap: 8 }}>
            <Txt size={12} font="head" color={ACCENT.workout} spacing={0.24}>{C.obEyebrow}</Txt>
            <Txt size={32} font="display" lh={1.1} spacing={-0.03}>{C.obTitle}</Txt>
            <Txt size={14.5} color={colors.muted} lh={1.5}>{C.obSub}</Txt>
          </View>

          {/* male or female, as two photo cards */}
          <View style={{ flexDirection: 'row', gap: 12 }} accessibilityRole="radiogroup" accessibilityLabel={G.sex}>
            {(['male', 'female'] as const).map((x) => {
              const on = sex === x;
              return (
                <Press key={x} onPress={() => setSex(x)} to={0.97} style={[styles.obSex, { width: card }, on && styles.obSexOn]} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={G[x]}>
                  <PhotoTop source={x === 'male' ? MEN[2] : CUT_WOMEN[2]} w={card - 4} h={card - 4} style={x === 'female' ? { backgroundColor: '#140B07' } : undefined} />
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12 }}>
                    <Txt size={16} font="head" style={{ flex: 1 }}>{G[x]}</Txt>
                    <View style={[styles.obCheck, on && { backgroundColor: ACCENT.workout, borderColor: ACCENT.workout }]}>{on ? <Icon name="check" size={14} color="#000000" width={3} /> : null}</View>
                  </View>
                </Press>
              );
            })}
          </View>

          {/* age, weight, height */}
          <View style={styles.gCard}>
            <Txt size={16} font="head">{G.about}</Txt>
            <View style={styles.gRow}>
              {([[G.age, age, setAge, '30', 3, 'number-pad'], [G.weight, kg, setKg, '70', 5, 'decimal-pad'], [G.height, cm, setCm, '170', 3, 'number-pad']] as const).map(([l, v, set, ph, max, kb]) => (
                <View key={l} style={{ flex: 1, gap: 6 }}>
                  <Txt size={12} color={colors.muted} numberOfLines={1}>{l}</Txt>
                  <Field value={v} onChangeText={(t) => set(t.replace(kb === 'decimal-pad' ? /[^0-9.]/g : /[^0-9]/g, ''))} keyboardType={kb} maxLength={max} placeholder={ph} />
                </View>
              ))}
            </View>
          </View>

          {/* the goal */}
          <View style={styles.gCard}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
              <Txt size={16} font="head">{G.goal}</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
                <Txt size={30} font="display" color={ACCENT.workout} spacing={-0.03}>{String(perWeek)}</Txt>
                <Txt size={13} color={colors.muted} style={{ marginBottom: 5 }}>{C.obPerWeek}</Txt>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Txt size={14.5} style={{ flex: 1 }}>{G.lose}</Txt>
              <Txt size={17} font="head">{`${lose} kg`}</Txt>
            </View>
            <Slider min={0.5} max={30} step={0.5} value={lose} onChange={setLose} label={G.lose} />
            <Stepper label={G.inWeeks} value={String(weeks)} unit={weeks === 1 ? 'week' : 'weeks'} onMinus={() => setWeeks((v) => Math.max(1, v - 1))} onPlus={() => setWeeks((v) => Math.min(52, v + 1))} />
            <Txt size={13} color={colors.muted} lh={1.45}>{g ? (g.capped ? C.goalCapped(fmtK(g.want), fmtK(g.deficit)) : C.goalDeficit(fmtK(g.deficit))) : C.obNeed}</Txt>
          </View>
        </KeyboardAwareScrollView>

        {/* Let's go, pinned to the bottom */}
        <View style={[styles.obFoot, { paddingBottom: insets.bottom + 14 }]}>
          <Button label={C.obGo} onPress={() => finish(true)} disabled={!ok} stops={EMBER_STOPS} text="#000000" />
          <Press onPress={() => finish(false)} hitSlop={8} style={{ alignSelf: 'center', paddingVertical: 4 }} accessibilityLabel={C.obSkip}>
            <Txt size={13.5} font="semibold" color={colors.muted}>{C.obSkip}</Txt>
          </Press>
        </View>
      </View>
    </Portal>
  );
}

// Your details in a bottom sheet: asked when the app first opens, and from the chip above the nav after that.
export function DetailsSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet onClose={onClose} eyebrow={C.detailsEyebrow} title={G.detailsTitle} tall>
      {(close: () => void) => <GoalSetup inSheet onDone={close} />}
    </Sheet>
  );
}

// The daily tracker. Your deficit today = what your body burns + workout − food. The bar is food
// eaten against today's food budget (body burn − your daily deficit goal + workout). Tap Food eaten to
// log by meal; type workout calories, or add today's workout or walk with one tap.
// The Calories screen, top to bottom: what you've eaten today (Log calories opens the meals sheet), what
// you've burnt in activity (workout rounds count by themselves; tap to see them and add your own), and the
// day's deficit or surplus against everything you burn, with how much weight that is a week if you keep it up.
const pace = (kcalDay: number) => { const kg = (Math.abs(kcalDay) * 7) / KCAL_PER_KG; return kg >= 1 ? kg.toFixed(1) : kg.toFixed(2); };
// A number that counts up to its value, eased, each time the screen comes into view or the value changes.
function CountUp({ value, size, color, run, prefix = '', font: f = 'light' }: { value: number; size: number; color: string; run: number; prefix?: string; font?: 'light' | 'display' }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = Date.now(), a = run ? 0 : from.current, dur = 900;
    let id = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / dur), e = 1 - Math.pow(1 - t, 3);
      const v = Math.round(a + (value - a) * e);
      setShown(v); from.current = v;
      if (t < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [value, run]);
  return <Txt size={size} font={f} color={color} center spacing={f === 'display' ? -0.04 : 0}>{prefix + fmtK(Math.abs(shown))}</Txt>;
}

// A pill under the deficit: an icon and a figure, outlined in its colour.
function Badge({ text, color, icon }: { text: string; color: string; icon?: React.ReactNode }) {
  const plain = color === colors.muted;
  return (
    <View style={[styles.badge, { borderColor: plain ? 'rgba(255,255,255,0.22)' : color + 'B3', backgroundColor: plain ? 'transparent' : color + '12' }]}>
      {icon}
      <Txt size={14} font="semibold" color={plain ? colors.fg : color}>{text}</Txt>
    </View>
  );
}

// The glowing horizon under the deficit: a bright curved line with a soft glow beneath it.
function Horizon({ w, color }: { w: number; color: string }) {
  const h = 70, d = `M0 ${h - 8} Q ${w / 2} 4 ${w} ${h - 8}`;
  return (
    <Svg width={w} height={h} style={{ marginTop: -8 }} pointerEvents="none">
      <Defs>
        <LinearGradient id="hzLine" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={color} stopOpacity="0" />
          <Stop offset="0.5" stopColor={color} stopOpacity="1" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </LinearGradient>
        <RadialGradient id="hzGlow" cx="50%" cy="0%" rx="50%" ry="100%">
          <Stop offset="0" stopColor={color} stopOpacity="0.32" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={w / 2} cy={34} rx={w * 0.46} ry={30} fill="url(#hzGlow)" />
      <Path d={d} stroke="url(#hzLine)" strokeWidth={10} strokeOpacity={0.18} fill="none" strokeLinecap="round" />
      <Path d={d} stroke="url(#hzLine)" strokeWidth={5} strokeOpacity={0.35} fill="none" strokeLinecap="round" />
      <Path d={d} stroke="url(#hzLine)" strokeWidth={2} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

// a glowing green wave across the bottom of a card
function Wave({ w, h, id, top }: { w: number; h: number; id: string; top: number }) {
  return (
    <Svg width={w} height={h} style={{ position: 'absolute', left: 0, bottom: 0 }} pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={NEON} stopOpacity="0.55" /><Stop offset="1" stopColor="#0C4A17" stopOpacity="0.9" /></LinearGradient>
      </Defs>
      <Path d={`M0 ${top} C ${w * 0.25} ${h * 0.95}, ${w * 0.6} ${h * 1.05}, ${w} ${top * 0.55} L ${w} ${h} L 0 ${h} Z`} fill={`url(#${id})`} />
      <Path d={`M0 ${top} C ${w * 0.25} ${h * 0.95}, ${w * 0.6} ${h * 1.05}, ${w} ${top * 0.55}`} stroke={NEON} strokeOpacity={0.8} strokeWidth={1.5} fill="none" />
    </Svg>
  );
}

// The Calories screen, top to bottom: Eaten today and Burnt today side by side, the day's deficit in big
// numbers over a glowing horizon with the weekly pace and your goal, how it's calculated (opens and closes),
// then This week.
function Tracker({ eaten, onFood, onBurn, onHow, onWeek, run }: { eaten: number; onFood: () => void; onWorkout?: () => void; onDay: (k: string) => void; onBurn: () => void; onHow: () => void; onWeek: () => void; run: number }) {
  const { profile, gym, food } = useStore();
  const { width } = useWindowDimensions();
  const k = today();
  const { maint, deficit: goal } = dailyGoal(profile);
  const auto = roundsKcal(gym, k) + walksKcal(gym, k), mine = manualOn(gym, k), burnt = auto + mine;
  const budget = maint - goal + burnt, left = budget - eaten;
  const logged = loggedOn(food, k);
  const balanceNow = maint + burnt - eaten; // positive: deficit, negative: surplus
  const floor = profile.sex === 'female' ? 1200 : 1500, evening = new Date().getHours() >= 18;
  // green: at or past your goal; yellow: a deficit short of it; red: surplus; blue: eaten under the safe minimum by evening
  const low = logged && evening && eaten < floor;
  const tone = !logged ? colors.fg : balanceNow < 0 ? RED : low ? BLUE : balanceNow < goal ? YELLOW : GREEN;
  const pct = budget > 0 ? Math.min(1, eaten / budget) : 1;
  const W = Math.min(width, 560);
  const big = `−${fmtK(Math.abs(balanceNow))}`;
  const bigSize = Math.max(44, Math.min(88, Math.floor((W - 110) / (big.length * 0.78))));
  const sign = (v: number) => (v > 0 ? '−' : v < 0 ? '+' : '') + fmtK(Math.abs(v)); // deficit reads as minus
  const Head = ({ icon, bg, title }: { icon: React.ReactNode; bg: string; title: string }) => (
    <View style={styles.cHead}>
      <View style={[styles.cIc, { backgroundColor: bg }]}>{icon}</View>
      <Txt size={13} font="bold" style={{ flex: 1 }} numberOfLines={1}>{title}</Txt>
    </View>
  );
  const shown = logged ? balanceNow : goal; // before anything is logged, the card shows the deficit you're aiming for
  const showTone = logged ? tone : NEON;
  const num = `${shown >= 0 ? '−' : '+'}${fmtK(Math.abs(shown))}`;
  const numSize = Math.max(44, Math.min(72, Math.floor((W - 170) / (num.length * 0.7))));
  const CW = W - 40, HH = 230; // the deficit card
  const half = (CW - 14) / 2;
  const Card = ({ icon, title, v, sub, onPress, id, a11y }: { icon: React.ReactNode; title: string; v: number; sub: string; onPress: () => void; id: string; a11y: string }) => (
    <Press onPress={onPress} to={0.97} style={[styles.nCard, { width: half }]} accessibilityLabel={a11y}>
      <Svg width={half} height={130} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs><RadialGradient id={id + 'g'} cx="10%" cy="0%" rx="80%" ry="70%"><Stop offset="0" stopColor={NEON} stopOpacity="0.18" /><Stop offset="1" stopColor={NEON} stopOpacity="0" /></RadialGradient></Defs>
        <Rect x={0} y={0} width={half} height={130} fill={`url(#${id}g)`} />
      </Svg>
      <Wave w={half} h={34} id={id + 'w'} top={22} />
      <View style={styles.nHead}>
        {icon}
        <Txt size={15} font="sansBold" lh={1.15} style={{ flex: 1 }} numberOfLines={2}>{title}</Txt>
        <View style={styles.nGo}><ChevronRight size={15} color={colors.fg} strokeWidth={2.6} /></View>
      </View>
      <View style={styles.nLine} />
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginTop: 10 }}>
        <Txt size={28} font="head" lh={1.05}>{fmtK(v)}</Txt>
        <Txt size={17} font="semibold" style={{ marginBottom: 2 }}>kcal</Txt>
      </View>
      <Txt size={12} color={colors.muted} numberOfLines={2} style={{ marginTop: 4, marginBottom: 18 }}>{sub}</Txt>
    </Press>
  );
  const LH = 96; // the arrows between the cards and the deficit
  const lx = half / 2, rx = CW - half / 2, mx = CW / 2;
  return (
    <View style={{ alignItems: 'center', paddingTop: 6 }}>
      {/* the deficit, glowing: tap the card for this week, the goal for how it's worked out */}
      <Press onPress={onWeek} to={0.98} style={[styles.nHero, { width: CW, height: HH }]} accessibilityLabel={`${!logged || balanceNow >= 0 ? C.bhDef : C.bhSur}: ${num} kcal`}>
        <Svg width={CW} height={HH} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <RadialGradient id="nhA" cx="0%" cy="0%" rx="60%" ry="60%"><Stop offset="0" stopColor={NEON} stopOpacity="0.55" /><Stop offset="1" stopColor={NEON} stopOpacity="0" /></RadialGradient>
            <RadialGradient id="nhB" cx="100%" cy="0%" rx="40%" ry="45%"><Stop offset="0" stopColor={NEON} stopOpacity="0.3" /><Stop offset="1" stopColor={NEON} stopOpacity="0" /></RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={CW} height={HH} fill="url(#nhA)" />
          <Rect x={0} y={0} width={CW} height={HH} fill="url(#nhB)" />
        </Svg>
        <Wave w={CW} h={74} id="nhW" top={8} />
        <Layers size={30} color="#FFFFFF" strokeWidth={2} />
        <Txt size={24} font="sansBold" style={{ marginTop: 10 }}>{!logged || balanceNow >= 0 ? C.bhDef : C.bhSur}</Txt>
        {logged ? (
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
            <CountUp value={shown} size={numSize} color={showTone} run={run} prefix={shown >= 0 ? '−' : '+'} font="display" />
            <Txt size={Math.round(numSize * 0.42)} font="semibold" color={showTone} style={{ marginBottom: numSize * 0.14 }}>kcal</Txt>
          </View>
        ) : <Txt size={numSize} font="display" color="rgba(255,255,255,0.28)" accessibilityLabel={C.defNone}>—</Txt>}
        {goal ? (
          <Press onPress={onHow} to={0.96} style={styles.nGoal} accessibilityLabel={`${C.bhGoal(fmtK(goal))}. ${C.howTitle}`}>
            <Target size={18} color="#FFFFFF" strokeWidth={2.2} />
            <Txt size={14} font="semibold">{C.bhGoal(fmtK(goal))}</Txt>
          </Press>
        ) : null}
      </Press>

      {/* what moves it: food adds to what you take in, activity adds to your deficit */}
      <View style={{ width: CW, height: LH }} pointerEvents="none">
        <Svg width={CW} height={LH} style={StyleSheet.absoluteFill}>
          {[7, 3].map((sw, k) => (
            <React.Fragment key={k}>
              <Path d={`M ${lx} ${LH} L ${lx + 24} ${LH * 0.5} C ${lx + 34} ${LH * 0.3}, ${mx - 40} ${LH * 0.34}, ${mx - 12} ${LH * 0.3} C ${mx - 4} ${LH * 0.26}, ${mx} ${LH * 0.16}, ${mx} 10`} stroke={NEON} strokeOpacity={k ? 1 : 0.25} strokeWidth={sw} fill="none" strokeLinecap="round" />
              <Path d={`M ${rx} ${LH} L ${rx - 24} ${LH * 0.5} C ${rx - 34} ${LH * 0.3}, ${mx + 40} ${LH * 0.34}, ${mx + 12} ${LH * 0.3} C ${mx + 4} ${LH * 0.26}, ${mx} ${LH * 0.16}, ${mx} 10`} stroke={NEON} strokeOpacity={k ? 1 : 0.25} strokeWidth={sw} fill="none" strokeLinecap="round" />
            </React.Fragment>
          ))}
          <Path d={`M ${mx - 9} 14 L ${mx} 2 L ${mx + 9} 14 Z`} fill={NEON} />
        </Svg>
        <View style={[styles.nTag, { left: lx + 24 - 46, top: LH * 0.5 - 20 }]}><Txt size={11} font="semibold" center lh={1.2}>{C.bhTagFood}</Txt></View>
        <View style={[styles.nTag, { left: rx - 24 - 46, top: LH * 0.5 - 20 }]}><Txt size={11} font="semibold" center lh={1.2}>{C.bhTagBurn}</Txt></View>
      </View>

      <View style={{ flexDirection: 'row', gap: 14, width: CW }}>
        <Card id="nfood" icon={<Icon name="bowl" size={24} color={NEON} />} title={C.bhLog} v={eaten} sub={C.bhFoodSub} onPress={onFood} a11y={`${C.bhLog}: ${fmtK(eaten)} kcal`} />
        <Card id="nburn" icon={<Flame size={24} color={NEON} strokeWidth={2.2} />} title={C.bhBurnT} v={burnt} sub={C.bhBurnS} onPress={onBurn} a11y={`${C.bhBurnT}: ${fmtK(burnt)} kcal`} />
      </View>
      <Press onPress={onHow} hitSlop={10} style={{ marginTop: 24, paddingVertical: 6 }} accessibilityLabel={C.howTitle}>
        <Txt size={14} font="semibold" color={colors.muted} style={{ textDecorationLine: 'underline' }}>{C.howChipShort}</Txt>
      </Press>
    </View>
  );
}

// Today's food budget: what your body burns, plus activity, minus your daily deficit goal.
export function budgetToday(P: Profile, g: ReturnType<typeof useStore>['gym']) {
  const { maint, deficit } = dailyGoal(P);
  return Math.max(0, maint - deficit + burntOn(g, today()));
}

// "How your deficit is calculated?", from the chip above the nav: a short explanation, your details and
// goal (read only; they're changed from the Your details chip), then today's sum in plain steps: what you burn, minus what you ate, is your deficit.
function BudgetSheet({ onClose }: { onClose: () => void }) {
  const { profile, gym, food } = useStore();
  const k = today();
  const { maint, deficit: goal } = dailyGoal(profile);
  const act = burntOn(gym, k), ate = eatenOn(food, k), def = maint + act - ate;
  const Step = ({ sign, label, sub, value, color }: { sign: string; label: string; sub?: string; value: string; color?: string }) => (
    <View style={styles.hStep}>
      <View style={styles.hSign}><Txt size={16} font="headMed" color={color || colors.fg}>{sign}</Txt></View>
      <View style={{ flex: 1 }}>
        <Txt size={14.5} font="medium">{label}</Txt>
        {sub ? <Txt size={12} color={colors.muted}>{sub}</Txt> : null}
      </View>
      <Txt size={16} font="semibold" color={color || colors.fg}>{value}</Txt>
    </View>
  );
  return (
    <Sheet onClose={onClose} title={C.howTitle} tall>
      <View style={{ gap: 18 }}>
        <Txt size={15} color={colors.muted} lh={1.5}>{C.howIntro}</Txt>

        <View style={{ gap: 10 }}>
          <Label>{C.howDetails}</Label>
          <View style={styles.gCard}>
            <Obsidian />
            {([[G.sex, profile.sex ? G[profile.sex] : '—'], [G.age, profile.age ? String(profile.age) : '—'], [G.weight, profile.weightKg ? String(profile.weightKg) : '—'], [G.height, profile.heightCm ? String(profile.heightCm) : '—'],
              [G.goal, profile.loseKg && profile.weeks ? C.goalRead(String(profile.loseKg), profile.weeks) : '—'], [C.howDeficit, `${fmtK(goal)} kcal`]] as [string, string][]).map(([l, v]) => (
              <View key={l} style={styles.roRow} accessible accessibilityLabel={`${l}: ${v}`}>
                <Txt size={14} color={colors.muted} style={{ flex: 1 }}>{l}</Txt>
                <Txt size={15} font="semibold">{v}</Txt>
              </View>
            ))}
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Label>{C.howToday}</Label>
          <View style={styles.gCard}>
            <Obsidian />
            <Step sign="+" label={C.howBody} sub={C.howBodySub} value={fmtK(maint)} />
            <Step sign="+" label={C.howAct} sub={C.howActSub} value={fmtK(act)} color={ACCENT.workout} />
            <Step sign="−" label={C.howAte} sub={C.howAteSub} value={fmtK(ate)} />
            <View style={[styles.hStep, styles.bTotal]}>
              <View style={styles.hSign}><Txt size={16} font="headMed" color={def >= 0 ? GREEN : RED}>=</Txt></View>
              <Txt size={15} font="semibold" style={{ flex: 1 }}>{def >= 0 ? C.defTitle : C.surTitle}</Txt>
              <Txt size={20} font="light" color={def >= 0 ? GREEN : RED}>{`${fmtK(Math.abs(def))} kcal`}</Txt>
            </View>
          </View>
          <View style={styles.badges}>
            {loggedOn(food, k) ? <Badge color={def >= 0 ? GREEN : RED} text={def >= 0 ? C.badgeLose(pace(def)) : C.badgeGain(pace(def))} /> : null}
            {goal ? <Badge color={colors.muted} text={C.badgeGoal(fmtK(goal))} /> : null}
          </View>
          <Txt size={13} color={colors.muted} lh={1.5}>{C.howGoal(fmtK(goal), fmtK(budgetToday(profile, gym)))}</Txt>
          <Txt size={12} color={colors.faint} lh={1.5}>{C.howKg}</Txt>
        </View>
      </View>
    </Sheet>
  );
}

// Burnt today: workout rounds from the app, added by themselves, and your own entries (a walk, a game) with
// a name and calories. Your own entries can be removed.
const hm = (t: number) => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
// Burnt today, kept simple: today's workout from the app on one line, then add your own by picking a tag
// (calories fill in for 30 minutes at your weight; change them if you like), and the total at the bottom.
const ACTS: [string, number][] = [['Walking', 3.5], ['Running', 9.8], ['Cycling', 7.5], ['Chores', 3.3], ['Work', 2.3], ['Gym', 5], ['Sports', 7], ['Dance', 5], ['Yoga', 2.5], ['Other', 4]];
function BurnSheet({ onClose, onWorkout }: { onClose: () => void; onWorkout?: () => void }) {
  const { gym, setGym } = useStore();
  const { width } = useWindowDimensions();
  const k = today();
  const rounds = roundsOn(gym, k);
  const walks = walksOn(gym, k);
  const rk = roundsKcal(gym, k), wk = walksKcal(gym, k);
  const mine = (gym.burn[k] || []).filter((e) => !e.src && e.k > 0);
  // new entries are typed straight into rows here and saved together when the sheet closes
  const [rows, setRows] = useState<{ id: number; n: string; k: string }[]>(() => (mine.length ? [] : [{ id: 1, n: '', k: '' }, { id: 2, n: '', k: '' }]));
  const rowsRef = useRef(rows); rowsRef.current = rows;
  const [menu, setMenu] = useState<string | null>(null); // the row whose ⋮ is open
  const typed = rows.reduce((a, r) => a + (r.n.trim() && Number(r.k) > 0 ? Math.min(3000, Number(r.k)) : 0), 0);
  const total = burntOn(gym, k) + typed;
  const save = useCallback(() => {
    const add = rowsRef.current.filter((r) => r.n.trim() && Number(r.k) > 0);
    if (!add.length) return;
    const t0 = Date.now();
    setGym((g) => { g.burn[k] = [...(g.burn[k] || []), ...add.map((r, i) => ({ n: r.n.trim().slice(0, 30), k: Math.min(3000, Number(r.k)), t: t0 + i }))]; });
  }, [k, setGym]);
  const close = useCallback(() => { save(); onClose(); }, [save, onClose]);
  const del = (t: number) => { setGym((g) => { g.burn[k] = (g.burn[k] || []).filter((e) => e.src || e.t !== t); }); setMenu(null); };
  const setRow = (id: number, f: Partial<{ n: string; k: string }>) => setRows((l) => l.map((r) => (r.id === id ? { ...r, ...f } : r)));
  const W = Math.min(width, 560) - 40;
  const mins = (s: number) => Math.max(1, Math.round(s / 60));
  const dots = (id: string, onRemove: () => void, label: string) => (
    menu === id ? (
      <Press onPress={onRemove} hitSlop={6} style={styles.eRemove} accessibilityLabel={C.burnDel(label)}><Txt size={12.5} font="semibold" color={RED}>{C.burnRemove}</Txt></Press>
    ) : (
      <Press onPress={() => setMenu(id)} hitSlop={10} style={styles.eDots} accessibilityLabel={C.burnMore(label)}><EllipsisVertical size={20} color={colors.fg} strokeWidth={2.4} /></Press>
    )
  );
  const fixed = (key: string, icon: React.ReactNode, title: string, sub: string, kc: number, onRemove?: () => void) => (
    <View key={key} style={styles.eRow}>
      <View style={styles.eIc}>{icon}</View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Txt size={15.5} font="sansBold" numberOfLines={1}>{title}</Txt>
        <Txt size={13} color={colors.muted} numberOfLines={1}>{sub}</Txt>
      </View>
      <View style={styles.eSep} />
      <Txt size={17} font="sansBold" color={NEON}>{`${fmtK(kc)} kcal`}</Txt>
      {onRemove ? dots(key, onRemove, title) : <View style={{ width: 28 }} />}
    </View>
  );
  const list: React.ReactNode[] = [];
  if (rounds.length) list.push(fixed('w', <Dumbbell size={22} color={NEON} strokeWidth={2.2} />, C.burnFromWorkout, C.burnWorkoutSub(rounds.length, mins(rounds.reduce((a, r) => a + r.secs, 0))), rk));
  if (walks.length) list.push(fixed('k', <Footprints size={22} color={NEON} strokeWidth={2.2} />, C.burnFromWalk, C.burnWalkSub(walks.reduce((a, x) => a + x.km, 0).toFixed(1), mins(walks.reduce((a, x) => a + x.sec, 0))), wk));
  mine.forEach((e) => list.push(fixed('m' + e.t, <Activity size={22} color={NEON} strokeWidth={2.2} />, e.n, C.burnAdded, e.k, () => del(e.t))));
  rows.forEach((r, i) => {
    const chores = i === 0 && !mine.length;
    list.push(
      <View key={'r' + r.id} style={styles.eRow}>
        <View style={styles.eIc}>{chores ? <House size={22} color={NEON} strokeWidth={2.2} /> : <Activity size={22} color={NEON} strokeWidth={2.2} />}</View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Field value={r.n} onChangeText={(t) => setRow(r.id, { n: t.slice(0, 30) })} placeholder={chores ? C.burnPhChores : C.burnPhAct} returnKeyType="next" accessibilityLabel={chores ? C.burnPhChores : C.burnPhAct} />
        </View>
        <View style={{ width: 84 }}>
          <Field value={r.k} onChangeText={(t) => setRow(r.id, { k: t.replace(/[^0-9]/g, '').slice(0, 4) })} placeholder="kcal" keyboardType="number-pad" returnKeyType="done" accessibilityLabel={C.burnKcal} />
        </View>
        {dots('r' + r.id, () => { setRows((l) => l.filter((x) => x.id !== r.id)); setMenu(null); }, r.n || C.burnPhAct)}
      </View>,
    );
  });
  return (
    <Sheet onClose={close} title={C.bhBurnT} sub={C.burnSheetSub} icon={<Flame size={24} color={NEON} strokeWidth={2.2} />} tall>
      <View style={{ gap: 22 }}>
        {/* what you've burnt today, glowing */}
        <View style={[styles.nSmall, { width: W }]} accessible accessibilityLabel={`${C.burnToday}: ${fmtK(total)} kcal`}>
          <Wave w={W} h={62} id="bsW" top={8} />
          <Flame size={28} color={NEON} strokeWidth={2.2} />
          <Txt size={20} font="sansBold" style={{ marginTop: 8 }}>{C.burnToday}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
            <Txt size={56} font="display" color={NEON} lh={1.1}>{fmtK(total)}</Txt>
            <Txt size={24} font="semibold" color={NEON} style={{ marginBottom: 9 }}>kcal</Txt>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt size={20} font="sansBold">{C.burnEntries}</Txt>
          <View style={styles.eTotal}><Txt size={13.5} font="sansBold" color={NEON}>{C.burnTotalK(fmtK(total))}</Txt></View>
        </View>
        <View style={styles.eList}>
          {list.map((x, i) => <View key={i} style={i > 0 ? styles.eLine : undefined}>{x}</View>)}
          {!list.length ? <Txt size={13.5} color={colors.muted} style={{ padding: 16 }}>{C.burnNoRounds}</Txt> : null}
        </View>
        {!rounds.length && onWorkout ? (
          <Press onPress={() => { close(); onWorkout(); }} hitSlop={8} style={{ alignSelf: 'center' }} accessibilityLabel={C.startWorkout}>
            <Txt size={13.5} font="semibold" color={colors.muted} style={{ textDecorationLine: 'underline' }}>{C.startWorkout}</Txt>
          </Press>
        ) : null}
        <Press onPress={() => setRows((l) => [...l, { id: Date.now(), n: '', k: '' }])} to={0.97} style={styles.eMore} accessibilityLabel={C.burnMoreEntries}>
          <View style={styles.eMorePlus}><Plus size={18} color="#FFFFFF" strokeWidth={3} /></View>
          <Txt size={16} font="sansBold" color="#000000">{C.burnMoreEntries}</Txt>
        </Press>
      </View>
    </Sheet>
  );
}

// This week, Monday to Sunday: each day's deficit (green, "−420") or surplus (red, "+180") against what you
// burnt, from the days you logged food. Tap a day to log it. Below: the week's total and roughly how much fat
// that is (7,700 kcal a kg), plus a nudge to log the days left blank.
// The week's total deficit from logged days (null if none logged yet).
function weekTotal(food: ReturnType<typeof useStore>['food'], gym: ReturnType<typeof useStore>['gym'], maint: number) {
  const t = today();
  const ks = weekKeys().filter((k) => k <= t && loggedOn(food, k));
  return ks.length ? ks.reduce((a, k) => a + maint + burntOn(gym, k) - eatenOn(food, k), 0) : null;
}

function ThisWeek({ onDay, onClose, inline }: { onDay: (k: string) => void; onClose: () => void; inline?: boolean }) {
  const { food, gym, profile } = useStore();
  const t = today();
  const { maint } = dailyGoal(profile);
  const days = weekKeys().map((k) => {
    const future = k > t, has = !future && loggedOn(food, k);
    const d = has ? maint + burntOn(gym, k) - eatenOn(food, k) : 0;
    return { k, future, has, d };
  });
  const tracked = days.filter((x) => x.has), blank = days.filter((x) => !x.future && !x.has && x.k !== t).length;
  const total = tracked.reduce((a, x) => a + x.d, 0);
  const fat = Math.abs(total) / KCAL_PER_KG;
  const done = t >= days[6].k; // Sunday: the week is complete
  const body = (
    <>
      <View style={styles.wkRow}>
        {days.map((x, i) => {
          const now = x.k === t;
          return (
            <Press key={x.k} disabled={x.future} onPress={() => { if (inline) { onDay(x.k); return; } onClose(); setTimeout(() => onDay(x.k), 280); }} to={0.94} style={[styles.wkDay, now && styles.wkNow, x.future && { opacity: 0.4 }]} accessibilityLabel={nice(x.k)}>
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
      {/* one line: the week's deficit (or surplus) and roughly what it means on the scale */}
      <Txt size={15} font="semibold" color={!tracked.length ? colors.muted : total >= 0 ? GREEN : RED}>
        {total >= 0 ? C.weekDefLine(fmtK(total), fat.toFixed(2)) : C.weekSurLine(fmtK(-total), fat.toFixed(2))}
      </Txt>
    </>
  );
  // on the Calories screen it sits in a card; elsewhere in a sheet
  if (inline) return (
    <View style={styles.wkCard}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <CalendarDays size={20} color={GREEN} strokeWidth={2.2} />
        <Txt size={16} font="head">{C.weekCalTitle}</Txt>
      </View>
      {body}
    </View>
  );
  return <Sheet onClose={onClose} eyebrow={C.weekUnit} title={C.weekTitle}>{body}</Sheet>;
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
    <Sheet onClose={onClose} eyebrow={k === today() ? longDay() : nice(k)} title={k === today() ? C.mealsTitle : C.mealsOn(nice(k))} footer={(close) => <Btn green label={C.saveTotal(fmtK(total))} onPress={close} />}>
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
export function FoodScreen({ mode, add, bottom, embedded, onRecipes, onWorkout, budget = 0, visible }: { mode: 'calories' | 'recipes' | 'both'; add: number; bottom: number; embedded?: boolean; onRecipes?: () => void; onWorkout?: () => void; budget?: number; visible?: boolean }) {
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
  const [week, setWeek] = useState(false); // this week's sheet
  const [burnOpen, setBurnOpen] = useState(false); // burnt today
  const [budgetSheet, setBudgetSheet] = useState(false); // the Daily budget sheet
  useEffect(() => { if (budget) setBudgetSheet(true); }, [budget]);
  const [run, setRun] = useState(0); // replays the deficit count each time Calories comes into view
  useEffect(() => { if (visible) setRun((n) => n + 1); }, [visible]);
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
        {!goalReady(profile) ? (
          <GoalSetup onDone={() => undefined} />
        ) : (
          <Tracker eaten={b.eaten} onFood={() => openMeals(today())} onWorkout={onWorkout} onDay={openMeals} onBurn={() => setBurnOpen(true)} onHow={() => setBudgetSheet(true)} onWeek={() => setWeek(true)} run={run} />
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
      {budgetSheet ? <BudgetSheet onClose={() => setBudgetSheet(false)} /> : null}
      {burnOpen ? <BurnSheet onClose={() => setBurnOpen(false)} onWorkout={onWorkout} /> : null}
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
          <Btn green label={C.newMeal} onPress={saveMeal} disabled={!newMeal.trim()} />
        </Dialog>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  nSmall: { borderRadius: 30, borderWidth: 2.5, borderColor: '#8DFF8F', backgroundColor: '#031005', alignItems: 'center', paddingTop: 18, paddingBottom: 22, overflow: 'hidden', boxShadow: '0px 0px 22px 1px rgba(77,255,94,0.5), inset 0px 0px 18px rgba(77,255,94,0.3)' },
  eTotal: { height: 34, paddingHorizontal: 14, borderRadius: 17, borderWidth: 1.2, borderColor: 'rgba(77,255,94,0.6)', alignItems: 'center', justifyContent: 'center' },
  eList: { borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: '#0A0B0B', paddingHorizontal: 14 },
  eLine: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' },
  eRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  eIc: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(61,220,107,0.14)' },
  eSep: { width: 1, height: 34, backgroundColor: 'rgba(255,255,255,0.12)' },
  eDots: { width: 28, height: 36, alignItems: 'center', justifyContent: 'center' },
  eRemove: { paddingHorizontal: 8, height: 30, borderRadius: 15, justifyContent: 'center', backgroundColor: 'rgba(248,113,113,0.12)' },
  eMore: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, height: 56, borderRadius: 28, backgroundColor: '#8CF870' },
  eMorePlus: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#050505', alignItems: 'center', justifyContent: 'center' },
  nHero: { borderRadius: 42, borderWidth: 2.5, borderColor: '#8DFF8F', backgroundColor: '#031005', alignItems: 'center', paddingTop: 26, overflow: 'hidden', boxShadow: '0px 0px 26px 2px rgba(77,255,94,0.55), inset 0px 0px 20px rgba(77,255,94,0.35)' },
  nGoal: { position: 'absolute', bottom: 22, flexDirection: 'row', alignItems: 'center', gap: 10, height: 40, paddingHorizontal: 20, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(160,255,160,0.45)', backgroundColor: 'rgba(3,16,5,0.75)' },
  nTag: { position: 'absolute', width: 92, paddingVertical: 5, borderRadius: 16, borderWidth: 1.5, borderColor: '#4DFF5E', backgroundColor: '#020803' },
  nCard: { borderRadius: 24, borderWidth: 2, borderColor: '#5CFF6A', backgroundColor: '#031005', padding: 14, paddingBottom: 0, overflow: 'hidden', boxShadow: '0px 0px 18px rgba(77,255,94,0.45)' },
  nHead: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 },
  nGo: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.8)', alignItems: 'center', justifyContent: 'center' },
  nLine: { height: 1, backgroundColor: 'rgba(255,255,255,0.14)', marginTop: 12 },
  bHero: { padding: 20, borderRadius: 26, backgroundColor: '#030604', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', boxShadow: '0px 24px 50px -28px rgba(0,0,0,0.9)' },
  bPill: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start', height: 34, paddingHorizontal: 14, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', backgroundColor: 'rgba(20,22,21,0.7)' },
  bGoal: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', height: 34, paddingHorizontal: 14, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', backgroundColor: 'rgba(8,10,9,0.6)' },
  bBar: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  bFill: { height: '100%', borderRadius: 4 },
  bStats: { flexDirection: 'row', alignItems: 'center', marginTop: 18 },
  bStat: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  bSep: { width: 1, height: 36, backgroundColor: 'rgba(255,255,255,0.12)' },
  bLog: { marginTop: 22, height: 64, borderRadius: 32, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, overflow: 'hidden', borderWidth: 1.5, borderColor: '#8CFF8E', boxShadow: '0px 10px 36px -6px rgba(61,220,107,0.55)' },
  bPlus: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#050505', alignItems: 'center', justifyContent: 'center' },
  bBurn: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 24, backgroundColor: '#0A0B0B', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  bBurnIc: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(61,220,107,0.14)' },
  bBurnSep: { width: 1, height: 36, backgroundColor: 'rgba(255,255,255,0.1)' },
  gHero: { alignItems: 'center', paddingVertical: 10, gap: 0 },
  gEdit: { height: 32, paddingHorizontal: 14, borderRadius: 16, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,91,46,0.45)' },
  gFacts: { flexDirection: 'row', flexWrap: 'wrap' },
  obSex: { borderRadius: 24, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: '#0B0B0D' },
  obSexOn: { borderColor: ACCENT.workout },
  obCheck: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center' },
  obFoot: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 14, gap: 10, backgroundColor: 'rgba(0,0,0,0.92)', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
  roRow: { flexDirection: 'row', alignItems: 'center', minHeight: 30 },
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
  tBar: { height: 7, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  tMark: { position: 'absolute', top: 0, bottom: 0, width: 3, marginLeft: -1.5, borderRadius: 2, backgroundColor: '#FFFFFF', boxShadow: '0px 0px 6px rgba(0,0,0,0.9)' },
  tMarkR: { position: 'absolute', top: 0, right: 0 },
  tMarkL: { position: 'absolute', top: 0, left: 0 },
  tMarkLbl: { position: 'absolute', top: 0, width: 140, marginLeft: -70, alignItems: 'center' },
  tFill: { height: '100%', borderRadius: 99, backgroundColor: '#FFFFFF' },
  tip: { gap: 12, padding: 14, borderRadius: 18, backgroundColor: 'rgba(251,191,36,0.1)', borderWidth: 1, borderColor: 'rgba(251,191,36,0.3)' },
  fakeField: { flexDirection: 'row', alignItems: 'center', height: 52, paddingHorizontal: 16, borderRadius: 16, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.lineHi },
  sugg: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 36, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  editIc: { position: 'absolute', top: 14, right: 14, zIndex: 2, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.lineHi },
  badges: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 6 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1.2 },
  cHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 2 },
  cIc: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  weekBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, alignSelf: 'center', height: 54, paddingHorizontal: 34, borderRadius: 27, borderWidth: 1.2, borderColor: 'rgba(74,222,128,0.55)', backgroundColor: 'rgba(74,222,128,0.06)', marginTop: 8 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { height: 38, paddingHorizontal: 14, borderRadius: 19, justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  tagOn: { backgroundColor: ACCENT.workout, borderColor: ACCENT.workout },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 52, paddingHorizontal: 20, borderRadius: 26, backgroundColor: ACCENT.workout, alignSelf: 'flex-end' },
  bTot: { flexDirection: 'row', alignItems: 'center', paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.line },
  pair: { flexDirection: 'row', gap: 10, alignItems: 'stretch' },
  half: { flex: 1, gap: 7, padding: 12, borderRadius: 20, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: colors.line },
  howLink: { alignSelf: 'center', marginTop: 12, paddingVertical: 4 },
  wkCard: { gap: 14, padding: 18, borderRadius: 24, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: colors.line, marginTop: 6 },
  howChip: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'center', height: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', marginTop: 10 },
  def: { gap: 8, paddingTop: 18, paddingBottom: 6, alignItems: 'stretch' },
  hStep: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  hSign: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2 },
  bLine: { flexDirection: 'row', alignItems: 'center', minHeight: 36 },
  bTotal: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10, marginTop: 4 },
  bigRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  logBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, height: 36, borderRadius: 18, backgroundColor: '#34D399', marginTop: 2 },
  burnHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  burnAdd: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 44, borderRadius: 22, marginTop: 4, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.lineHi },
  bRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 14, borderRadius: 16, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  bDot: { width: 8, height: 8, borderRadius: 4 },
  bDel: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2 },
  bAdd: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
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
