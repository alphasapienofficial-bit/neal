// Food: Recipes (a grid, three to a row, with veg marks) and Track your calories (Pro).
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { AddFoodSheet, MaintSheet, MaintWizard } from '../components/food/CalorieSheets';
import { RecipeForm, RecipeSheet } from '../components/food/RecipeSheets';
import { BurnSheet } from '../components/workout/BurnSheet';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Label, Txt } from '../components/Txt';
import { Card, ProTag, VegMark } from '../components/ui';
import { Grad, Shine } from '../components/Grad';
import { content } from '../constants/content';
import { RECIPES } from '../constants/recipes';
import { colors } from '../constants/theme';
import { Meal, Recipe } from '../constants/types';
import { addDays, fmtK, nice, today } from '../helpers/dates';
import { balance, bodyBurn, entryInfo, mealKcal, MEALS, mealNow, unitTxt } from '../helpers/food';
import { useStore } from '../store';

const R = content.food, C = content.cal;

function RecipesRow({ add, setAdd }: { add: boolean; setAdd: (b: boolean) => void }) {
  const { recipes, pro, openPro } = useStore();
  const [open, setOpen] = useState<Recipe | null>(null);
  const [edit, setEdit] = useState<Recipe | null>(null);
  const all = useMemo(() => [...recipes.add, ...RECIPES.filter((r) => !recipes.del.includes(r.id))], [recipes]);
  return (
    <>
      <View style={styles.secHead}>
        <Label>{R.recipes}</Label>
        <Press onPress={() => (pro ? setAdd(true) : openPro(R.proWhy))} style={styles.secAdd} accessibilityLabel={R.addRecipe}>
          <Icon name="plus" size={14} color={colors.accentSoft} width={2.6} />
          <Txt size={13} font="bold" color={colors.accentSoft}>{R.addRecipe}</Txt>
          {!pro ? <Icon name="lock" size={12} color={colors.faint} width={2.6} /> : null}
        </Press>
      </View>
      <FlatList
        horizontal
        data={all}
        keyExtractor={(r) => r.id}
        showsHorizontalScrollIndicator={false}
        style={styles.rowList}
        contentContainerStyle={styles.rowInner}
        renderItem={({ item: r, index: i }) => (
          <Press to={0.96} onPress={() => setOpen(r)} style={styles.rc} accessibilityLabel={r.name}>
            <View style={styles.rcTop}>
              <Txt size={12} font="display" color={colors.accentSoft}>{(i + 1 < 10 ? '0' : '') + (i + 1)}</Txt>
              <VegMark veg={r.type === 'veg'} />
            </View>
            <Txt size={16} font="bold" lh={1.25} numberOfLines={3}>{r.name}</Txt>
            <View style={{ flex: 1 }} />
            <Txt size={11.5} color={colors.muted} numberOfLines={3} lh={1.35}>{r.mine ? `${R.yours} · ${r.meta || ''}` : r.meta || ''}</Txt>
          </Press>
        )}
      />
      {open ? <RecipeSheet key={open.id} r={open} onClose={() => setOpen(null)} onEdit={open.mine ? () => { const r = open; setOpen(null); setTimeout(() => setEdit(r), 260); } : undefined} /> : null}
      {edit ? <RecipeForm key={edit.id} r={edit} onClose={() => setEdit(null)} /> : null}
      {add ? <RecipeForm r={null} onClose={() => setAdd(false)} /> : null}
    </>
  );
}

function FoodBody({ adding, setAdding, open, setOpen, addRecipe, setAddRecipe, bottom }: { adding: Meal | null; setAdding: (m: Meal | null) => void; open: boolean; setOpen: (b: boolean) => void; addRecipe: boolean; setAddRecipe: (b: boolean) => void; bottom: number }) {
  const { food, gym, profile, setFood, confirm, openPro, pro } = useStore();
  const [day, setDay] = useState(today());
  const [maint, setMaint] = useState(false);
  const [wizard, setWizard] = useState(false);
  const [burn, setBurn] = useState(false);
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
        <Press to={0.985} onPress={() => (pro ? setOpen(!open) : openPro(C.proWhy))} style={styles.track} accessibilityLabel={C.tracker}>
          <Grad radius={30} />
          <Shine radius={30} alpha={0.55} />
          <View pointerEvents="none" style={styles.deco1} />
          <View pointerEvents="none" style={styles.deco2} />
          <View style={styles.trackHead}>
            <View style={{ flex: 1 }}>
              <Label color={'rgba(11,8,22,0.62)'}>{C.tracker}</Label>
              <Txt size={17} font="display" color={colors.onAccent}>{label}</Txt>
            </View>
            {pro ? (
              <View style={styles.toggle}>
                <Txt size={12.5} font="bold" color={colors.accentSoft}>{open ? C.hideMeals : C.logFood}</Txt>
                <Icon name={open ? 'up' : 'down'} size={15} color={colors.accentSoft} />
              </View>
            ) : <ProTag dark />}
          </View>
          <View style={styles.netBox}>
            {b.logged ? (
              <>
                <Txt size={44} lh={1.05} font="display" spacing={-0.04} color={colors.onAccent}>{`${good ? '−' : '+'}${fmtK(Math.abs(b.net))}`}<Txt size={16} font="semibold" color={'rgba(11,8,22,0.62)'}> kcal</Txt></Txt>
                <View style={styles.verdict}>
                  <View style={[styles.vDot, { backgroundColor: good ? '#0E8F57' : '#B26A00' }]} />
                  <Txt size={12.5} font="bold" color={colors.onAccent}>{`${good ? C.good : C.warn} · ${good ? C.fatLost(g) : C.fatGain(g)}`}</Txt>
                </View>
              </>
            ) : (
              <>
                <Txt size={44} lh={1.05} font="display" spacing={-0.04} color={colors.onAccent}>{fmtK(b.out)}<Txt size={16} font="semibold" color={'rgba(11,8,22,0.62)'}> kcal budget</Txt></Txt>
                <Txt size={12.5} font="semibold" color={'rgba(11,8,22,0.62)'}>{C.startLog}</Txt>
              </>
            )}
          </View>
          <View style={styles.cards}>
            {cards.map(([ic, l, v, sign], i) => {
              const act = [
                { label: C.actMaint, go: () => setMaint(true) },
                { label: C.actFood, go: () => { setOpen(true); setAdding(mealNow()); } },
                { label: C.actBurn, go: () => setBurn(true) },
              ][i];
              return (
                <View key={l} style={styles.bc}>
                  <View style={styles.bcIc}><Icon name={ic} size={15} color={colors.accentSoft} /></View>
                  <Txt size={16} font="display" color={colors.onAccent}>{v ? sign + fmtK(v) : '0'}</Txt>
                  <Txt size={11} font="semibold" color="rgba(11,8,22,0.62)">{l}</Txt>
                  <Press onPress={() => (pro ? act.go() : openPro(C.proWhy))} style={styles.bcBtn} accessibilityLabel={act.label}>
                    <Txt size={11.5} font="bold" color={colors.accentSoft} numberOfLines={1}>{act.label}</Txt>
                  </Press>
                </View>
              );
            })}
          </View>
          <Txt size={11.5} color={'rgba(11,8,22,0.62)'} center>{C.bodyNote(fmtK(bb.kcal)) + (bb.personal ? '' : ' ' + C.noProfile)}</Txt>
        </Press>
        {pro && open ? (
          <View style={styles.dayRow}>
            <Press onPress={() => setDay(addDays(day, -1))} style={styles.arrow} accessibilityLabel="Previous day"><Icon name="back" size={18} /></Press>
            <Txt size={15} font="semibold" color={colors.muted}>{label}</Txt>
            <Press disabled={day >= today()} onPress={() => setDay(addDays(day, 1))} style={[styles.arrow, day >= today() && { opacity: 0.3 }]} accessibilityLabel="Next day"><Icon name="chev" size={18} /></Press>
          </View>
        ) : null}
        {pro && open ? MEALS.map((m) => {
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
        }) : null}
        <RecipesRow add={addRecipe} setAdd={setAddRecipe} />
      </ScrollView>
      {adding ? <AddFoodSheet day={day} meal={adding} onClose={() => setAdding(null)} /> : null}
      {maint ? <MaintSheet onClose={() => setMaint(false)} onCalc={() => setWizard(true)} /> : null}
      {wizard ? <MaintWizard onClose={() => setWizard(false)} /> : null}
      {burn ? <BurnSheet onClose={() => setBurn(false)} /> : null}
    </>
  );
}

export function FoodScreen({ add, bottom }: { add: number; bottom: number }) {
  const { pro, openPro } = useStore();
  const [addRecipe, setAddRecipe] = useState(false);
  const [addMeal, setAddMeal] = useState<Meal | null>(null);
  const [open, setOpen] = useState(false);
  // The + button adds food to the meal for this time of day. Tracking needs Pro.
  useEffect(() => {
    if (!add) return;
    if (!pro) { openPro(C.proWhy); return; }
    setOpen(true);
    setAddMeal(mealNow());
  }, [add]); // eslint-disable-line react-hooks/exhaustive-deps
  return <FoodBody adding={addMeal} setAdding={setAddMeal} open={open} setOpen={setOpen} addRecipe={addRecipe} setAddRecipe={setAddRecipe} bottom={bottom} />;
}

const styles = StyleSheet.create({
  vDot: { width: 8, height: 8, borderRadius: 4 },
  verdict: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', paddingHorizontal: 10, height: 28, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.4)' },
  netBox: { gap: 6 },
  deco2: { position: 'absolute', width: 320, height: 320, borderRadius: 160, right: -130, top: -160, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  deco1: { position: 'absolute', width: 220, height: 220, borderRadius: 110, right: -80, top: -110, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  track: { borderRadius: 30, padding: 18, gap: 16, overflow: 'hidden', boxShadow: '0px 22px 46px -18px rgba(106,76,240,0.95)' },
  seg: { marginHorizontal: 16, marginBottom: 12 },
  wrap: { paddingHorizontal: 16, paddingTop: 2, gap: 14 },
  secHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  secAdd: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 32, paddingHorizontal: 12, borderRadius: 99, backgroundColor: 'rgba(165,139,255,0.1)', borderWidth: 1, borderColor: 'rgba(165,139,255,0.25)' },
  rowList: { marginHorizontal: -16 },
  rowInner: { gap: 10, paddingHorizontal: 16 },
  rc: { width: 168, minHeight: 190, padding: 14, gap: 8, borderRadius: 22, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  rcTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  trackHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingHorizontal: 13, borderRadius: 99, backgroundColor: '#0B0816' },
  dayRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  cards: { flexDirection: 'row', gap: 8 },
  bc: { flex: 1, gap: 2, padding: 10, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.28)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)' },
  bcBtn: { marginTop: 8, height: 30, borderRadius: 99, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, backgroundColor: '#0B0816' },
  bcIc: { width: 28, height: 28, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B0816', marginBottom: 4 },
  res: { alignItems: 'center', gap: 2, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surf2 },
  mealHead: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  mealIc: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(165,139,255,0.12)' },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.accent },
  item: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.line },
  step: { flexDirection: 'row', alignItems: 'center', gap: 2, borderRadius: 12, backgroundColor: colors.surf2 },
  stepBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  rm: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
