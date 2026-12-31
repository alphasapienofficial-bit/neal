// Adding food to a meal, and setting your maintenance (type it, or a 4-step calculator).
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { ScrollView, StyleSheet, View } from 'react-native';
import { content } from '../../constants/content';
import { Diet, DIET_CATS, DIET_NAMES, DIETS, FOOD_NAMES, FOODDB, inDiet } from '../../constants/foods';
import { colors } from '../../constants/theme';
import { FoodEntry, Meal, Profile } from '../../constants/types';
import { fmtK, uid } from '../../helpers/dates';
import { bodyBurn, maintFor, mealName, unitTxt } from '../../helpers/food';
import { useStore } from '../../store';
import { Grad } from '../Grad';
import { Icon } from '../Icon';
import { Press } from '../Press';
import { Sheet } from '../Sheet';
import { Label, Txt } from '../Txt';
import { Btn, Chip, Field } from '../ui';

const C = content.cal;
const norm = (s: string) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

// Log calories for a meal: search dishes, with diet badges (Indian, English, American, Continental,
// European, and your own foods) to filter. Only the chosen diet's dishes are listed, a page at a time.
type Pick = Diet | 'mine' | 'all';
export function AddFoodSheet({ day, meal, onClose }: { day: string; meal: Meal; onClose: () => void }) {
  const { food, setFood, toast } = useStore();
  const [diet, setDiet] = useState<Pick>((food.diet as Pick) || 'all');
  const [q, setQ] = useState('');
  const [cName, setCName] = useState('');
  const [cKcal, setCKcal] = useState('');
  const [err, setErr] = useState('');
  // Taps change a draft of this meal kept here, so each + or − is instant; the meal is saved once, when the
  // sheet closes (Done, ✕ or back).
  const keyOf = (x: FoodEntry) => (x.f ? 'f' + x.f : 'm' + x.m);
  const [draft, setDraft] = useState<FoodEntry[]>(() => (food.log[day]?.[meal] || []).map((x) => ({ ...x })));
  const draftRef = useRef(draft); draftRef.current = draft;
  const before = useRef(JSON.stringify(food.log[day]?.[meal] || []));
  // how many servings of each item are in this meal, by row key
  const counts = useMemo(() => { const m: Record<string, number> = {}; draft.forEach((x) => { m[keyOf(x)] = x.q; }); return m; }, [draft]);

  const add = useCallback((e: FoodEntry) => {
    setDraft((l) => {
      const k = keyOf(e), i = l.findIndex((x) => keyOf(x) === k);
      if (i < 0) return [...l, { ...e, q: 1 }];
      const n = [...l]; n[i] = { ...n[i], q: n[i].q + 1 }; return n;
    });
  }, []);
  // Take one serving back off this meal.
  const remove = useCallback((e: FoodEntry) => {
    setDraft((l) => {
      const k = keyOf(e), i = l.findIndex((x) => keyOf(x) === k);
      if (i < 0) return l;
      const n = [...l];
      if (n[i].q <= 1) n.splice(i, 1); else n[i] = { ...n[i], q: n[i].q - 1 };
      return n;
    });
  }, []);
  // save the meal once, if it changed
  const save = useCallback(() => {
    const l = draftRef.current;
    if (JSON.stringify(l) === before.current) return;
    setFood((d) => {
      const dd = (d.log[day] = d.log[day] || {});
      if (l.length) dd[meal] = l.map((x) => ({ ...x })); else delete dd[meal];
      const keys = Object.keys(d.log).sort();
      keys.slice(0, Math.max(0, keys.length - 180)).forEach((k) => delete d.log[k]);
    });
    toast(C.mealSaved);
  }, [day, meal, setFood, toast]);
  const close = useCallback(() => { save(); onClose(); }, [save, onClose]);
  const addCustom = () => {
    const n = (cName || q).trim().slice(0, 60), k = Math.round(Number(cKcal));
    if (!n || !(k > 0 && k < 5000)) { setErr(C.customErr); return; }
    let m = food.mine.find((x) => x.n.toLowerCase() === n.toLowerCase() && x.k === k);
    if (!m) {
      m = { id: 'c' + uid(), n, k };
      const mm = m;
      setFood((d) => { d.mine = [mm, ...d.mine].slice(0, 100); });
    }
    add({ m: m.id, q: 1 });
    setCName(''); setCKcal(''); setErr(''); setQ('');
  };

  const choose = (d: Pick) => {
    setDiet(d);
    if (d !== 'mine' && d !== 'all') setFood((f) => { f.diet = d as Diet; });
  };
  const nq = norm(q.trim());
  const rows = useMemo(() => {
    const mine = food.mine.filter((m) => !nq || norm(m.n).includes(nq)).map((m) => ({ key: 'm' + m.id, name: m.n, sub: `${unitTxt('srv', 1)} · ${fmtK(m.k)} kcal`, e: { m: m.id, q: 1 } as FoodEntry }));
    if (diet === 'mine') return mine;
    if (diet === 'all') {
      // Every cuisine at once; names that start with the search come first.
      const all = FOODDB.filter((f) => !nq || norm(FOOD_NAMES[f[0]]).includes(nq))
        .map(([id, k, u]) => ({ key: 'f' + id, name: FOOD_NAMES[id], sub: `${unitTxt(u, 1)} · ${fmtK(k)} kcal`, e: { f: id, q: 1 } as FoodEntry }));
      const list = [...mine, ...all];
      return nq ? list.sort((a, b) => Number(!norm(a.name).startsWith(nq)) - Number(!norm(b.name).startsWith(nq))) : list;
    }
    return FOODDB
      .filter((f) => inDiet(diet, f[0]) && (!nq || norm(FOOD_NAMES[f[0]]).includes(nq)))
      .sort((x, y) => (DIET_CATS[diet].indexOf(x[3]) - DIET_CATS[diet].indexOf(y[3])))
      .map(([id, k, u]) => ({ key: 'f' + id, name: FOOD_NAMES[id], sub: `${unitTxt(u, 1)} · ${fmtK(k)} kcal`, e: { f: id, q: 1 } as FoodEntry }));
  }, [diet, nq, food.mine]);

  const picks: Pick[] = ['all', ...DIETS, ...(food.mine.length ? ['mine' as const] : [])];
  const header = (
    <View style={{ gap: 12, paddingBottom: 6 }}>
      <Field accent="#34D399" placeholder={C.searchDishes} value={q} onChangeText={(v) => { setQ(v); if (v.trim() && !q.trim()) setDiet('all'); }} returnKeyType="search" right={<Icon name="search" size={18} color={colors.faint} />} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 6 }}>
        {picks.map((d) => <Chip key={d} small label={d === 'mine' ? C.mine : d === 'all' ? 'All' : DIET_NAMES[d]} on={diet === d} onPress={() => choose(d)} />)}
      </ScrollView>
      {!rows.length ? <Txt size={14} color={colors.muted}>{C.none}</Txt> : null}
    </View>
  );
  const footer = (
    <View style={{ paddingTop: 12, paddingBottom: 24 }}>
      <View style={styles.custom}>
          <Txt size={15} font="bold">{C.custom}</Txt>
          <Field accent="#34D399" placeholder={C.customName} value={cName} onChangeText={(v) => { setCName(v); setErr(''); }} maxLength={60} />
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <View style={{ flex: 1 }}><Field accent="#34D399" placeholder={C.customKcal} value={cKcal} onChangeText={(v) => { setCKcal(v.replace(/[^0-9]/g, '')); setErr(''); }} keyboardType="number-pad" maxLength={4} /></View>
            <Btn green label={C.customSave} onPress={addCustom} small style={{ height: 52 }} />
          </View>
          {err ? <Txt size={13} color={colors.danger}>{err}</Txt> : null}
        </View>
    </View>
  );
  // the food list is virtualized (FlashList): only the rows on screen are drawn, and each row redraws only
  // when its own count changes
  return (
    <Sheet tall fixed onClose={close} eyebrow={C.addTo(mealName(food, meal))} title={C.logTitle} footer={(close) => <Btn green label={C.done} onPress={close} />}>
      <View style={{ flex: 1, minHeight: 0 }}>
        <FlashList
          data={rows}
          keyExtractor={(r) => r.key}
          extraData={counts}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={header}
          ListFooterComponent={footer}
          renderItem={({ item }) => <FoodRow r={item} n={counts[item.key] || 0} onAdd={add} onRemove={remove} />}
        />
      </View>
    </Sheet>
  );
}

// one food in the list: tap to add a serving; − takes one back
type Row = { key: string; name: string; sub: string; e: FoodEntry };
const FoodRow = React.memo(function FoodRow({ r, n, onAdd, onRemove }: { r: Row; n: number; onAdd: (e: FoodEntry) => void; onRemove: (e: FoodEntry) => void }) {
  return (
    <Press to={0.98} onPress={() => onAdd(r.e)} style={[styles.row, { marginBottom: 8 }]} accessibilityLabel={`Add ${r.name}`}>
      <View style={{ flex: 1 }}>
        <Txt size={15} font="semibold">{r.name}</Txt>
        <Txt size={12} color={colors.muted}>{r.sub}</Txt>
      </View>
      {n ? (
        <>
          <Press onPress={() => onRemove(r.e)} hitSlop={6} style={styles.minus} accessibilityLabel={`Remove one ${r.name}`}>
            <Txt size={18} font="bold" lh={1}>−</Txt>
          </Press>
          <Txt size={13} font="bold" color={colors.accentSoft}>{`×${+n.toFixed(1)}`}</Txt>
        </>
      ) : null}
      <View style={styles.plus}><Icon name="plus" size={16} color="#FFFFFF" width={2.6} /></View>
    </Press>
  );
});

export function MaintSheet({ onClose, onCalc, onSaved }: { onClose: () => void; onCalc: () => void; onSaved?: () => void }) {
  const { profile, setProfile } = useStore();
  const b = bodyBurn(profile);
  const [v, setV] = useState(profile.own ? String(profile.own) : '');
  const [err, setErr] = useState('');
  return (
    <Sheet onClose={onClose} title={C.maintTitle} footer={(close) => (
      <>
        <Btn green label={C.maintSave} onPress={() => {
          const n = Math.round(Number(v));
          if (!(n >= 1000 && n <= 5000)) { setErr(C.maintErr); return; }
          setProfile((p) => { p.own = n; });
          onSaved?.();
          close();
        }} />
        <Btn label={C.maintCalcBtn} kind="ghost" icon="bolt" onPress={() => { close(); setTimeout(onCalc, 260); }} />
      </>
    )}>
      <View style={styles.now}>
        <Txt size={38} font="display" color={colors.white}>{fmtK(b.kcal)}</Txt>
        <Txt size={13} color={colors.muted}>{profile.own ? C.maintOwn : b.personal ? C.maintCalc : C.maintRough}</Txt>
      </View>
      <Field accent="#34D399" label={C.maintEnter} value={v} placeholder="2000" onChangeText={(t) => { setV(t.replace(/[^0-9]/g, '')); setErr(''); }} keyboardType="number-pad" maxLength={4} error={err} />
      <Txt size={12.5} color={colors.muted} lh={1.5}>{C.maintNote}</Txt>
    </Sheet>
  );
}

export function MaintWizard({ onClose, onSaved }: { onClose: () => void; onSaved?: () => void }) {
  const { profile, setProfile } = useStore();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Profile>({ weightKg: profile.weightKg, heightCm: profile.heightCm, age: profile.age, sex: profile.sex, activity: profile.activity || 'desk' });
  const [h, setH] = useState(profile.heightCm ? String(profile.heightCm) : '');
  const [w, setW] = useState(profile.weightKg ? String(profile.weightKg) : '');
  const [a, setA] = useState(profile.age ? String(profile.age) : '');
  const [err, setErr] = useState('');
  const next = (close: () => void) => {
    setErr('');
    if (step === 0) {
      const hh = Number(h), ww = Number(w);
      if (!(hh >= 120 && hh <= 230) || !(ww >= 30 && ww <= 250)) { setErr(C.errHW); return; }
      setD((x) => ({ ...x, heightCm: hh, weightKg: ww }));
    } else if (step === 1) {
      const aa = Number(a);
      if (!(aa >= 12 && aa <= 100)) { setErr(C.errAge); return; }
      setD((x) => ({ ...x, age: aa }));
    } else if (step === 3) {
      setProfile((p) => { Object.assign(p, d); delete p.own; });
      onSaved?.();
      close();
      return;
    }
    setStep(step + 1);
  };
  return (
    <Sheet onClose={onClose} eyebrow={C.stepOf(step + 1)} title={C.wizTitles[step]} footer={(close) => (
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {step ? <Btn label={C.back} kind="ghost" onPress={() => setStep(step - 1)} style={{ flex: 1 }} /> : null}
        <Btn green label={step === 3 ? C.save : C.next} onPress={() => next(close)} style={{ flex: 1.4 }} />
      </View>
    )}>
      <View style={styles.bar}><View style={{ width: `${((step + 1) / 4) * 100}%`, height: '100%' }}><Grad radius={99} x2={1} y2={0} /></View></View>
      {step === 0 ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field accent="#34D399" label={C.height} value={h} onChangeText={(t) => setH(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" maxLength={3} placeholder="170" autoFocus /></View>
          <View style={{ flex: 1 }}><Field accent="#34D399" label={C.weight} value={w} onChangeText={(t) => setW(t.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" maxLength={5} placeholder="70" /></View>
        </View>
      ) : step === 1 ? (
        <Field accent="#34D399" big label={C.age} value={a} onChangeText={(t) => setA(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" maxLength={3} placeholder="30" autoFocus />
      ) : step === 2 ? (
        <>
          <Label>{C.sex}</Label>
          <View style={styles.wrap}>
            <Chip label={C.male} on={d.sex === 'male'} onPress={() => setD((x) => ({ ...x, sex: 'male' }))} />
            <Chip label={C.female} on={d.sex === 'female'} onPress={() => setD((x) => ({ ...x, sex: 'female' }))} />
            <Chip label={C.skip} on={!d.sex} onPress={() => setD((x) => ({ ...x, sex: undefined }))} />
          </View>
          <Label>{C.activity}</Label>
          <View style={styles.wrap}>
            {(['desk', 'feet', 'physical'] as const).map((k) => <Chip key={k} label={C.acts[k]} on={(d.activity || 'desk') === k} onPress={() => setD((x) => ({ ...x, activity: k }))} />)}
          </View>
        </>
      ) : (
        <View style={styles.now}>
          <Txt size={44} font="display" color={colors.white}>{fmtK(maintFor(d).kcal)}</Txt>
          <Txt size={13.5} color={colors.muted}>{C.result}</Txt>
          <Txt size={12.5} color={colors.muted} center lh={1.5} style={{ marginTop: 8 }}>{C.maintNote}</Txt>
        </View>
      )}
      {err ? <Txt size={13.5} color={colors.danger}>{err}</Txt> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  minus: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  diet: { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 14, borderRadius: 20, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line},
  dietLast: { borderColor: 'rgba(247,247,247,0.23)' },
  dietIc: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#050505', borderWidth: 1, borderColor: 'rgba(192,192,192,0.16)' },
  backChip: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 32, paddingHorizontal: 12, borderRadius: 99, backgroundColor: 'rgba(247,247,247,0.05)', borderWidth: 1, borderColor: 'rgba(247,247,247,0.14)' },
  list: { borderRadius: 18, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  plus: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#34D399', boxShadow: '0px 0px 12px 0px rgba(52,211,153,0.45)' },
  custom: { gap: 10, padding: 14, borderRadius: 20, backgroundColor: colors.surf, borderWidth: 1, borderColor: 'rgba(247,247,247,0.14)' },
  now: { alignItems: 'center', gap: 2, paddingVertical: 10 },
  bar: { height: 5, borderRadius: 99, backgroundColor: colors.surf3, overflow: 'hidden' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
