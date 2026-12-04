// Adding food to a meal, and setting your maintenance (type it, or a 4-step calculator).
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { content } from '../../constants/content';
import { CAT_NAMES, Diet, DIET_CATS, DIET_NAMES, DIET_SUB, DIETS, FOOD_NAMES, FOODDB, inDiet } from '../../constants/foods';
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

// Adding food: first pick a diet (Indian, American, English, or your own foods), then one section at a
// time, so the full list is never loaded at once. Search looks inside the chosen diet only.
type Pick = Diet | 'mine';
export function AddFoodSheet({ day, meal, onClose }: { day: string; meal: Meal; onClose: () => void }) {
  const { food, setFood, toast } = useStore();
  const [diet, setDiet] = useState<Pick | null>(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string>('');
  const [cName, setCName] = useState('');
  const [cKcal, setCKcal] = useState('');
  const [err, setErr] = useState('');
  const list = food.log[day]?.[meal] || [];
  const countOf = (e: FoodEntry) => list.find((x) => (e.f && x.f === e.f) || (e.m && x.m === e.m))?.q || 0;

  const add = (e: FoodEntry, name: string) => {
    setFood((d) => {
      const dd = (d.log[day] = d.log[day] || {});
      const l = (dd[meal] = dd[meal] || []);
      const same = l.find((x) => (e.f && x.f === e.f) || (e.m && x.m === e.m));
      if (same) same.q += 1; else l.push({ ...e, q: 1 });
      const keys = Object.keys(d.log).sort();
      keys.slice(0, Math.max(0, keys.length - 180)).forEach((k) => delete d.log[k]);
    });
    toast(C.added(name));
  };
  const addCustom = () => {
    const n = (cName || q).trim().slice(0, 60), k = Math.round(Number(cKcal));
    if (!n || !(k > 0 && k < 5000)) { setErr(C.customErr); return; }
    let m = food.mine.find((x) => x.n.toLowerCase() === n.toLowerCase() && x.k === k);
    if (!m) {
      m = { id: 'c' + uid(), n, k };
      const mm = m;
      setFood((d) => { d.mine = [mm, ...d.mine].slice(0, 100); });
    }
    add({ m: m.id, q: 1 }, n);
    setCName(''); setCKcal(''); setErr(''); setQ('');
  };

  const choose = (d: Pick) => {
    setDiet(d); setQ('');
    if (d !== 'mine') {
      setFood((f) => { f.diet = d; });
      setCat(DIET_CATS[d].find((c) => FOODDB.some((x) => x[3] === c && inDiet(d, x[0]))) || '');
    }
  };
  // Sections of the chosen diet that have food in them.
  const cats = useMemo(() => (diet && diet !== 'mine' ? DIET_CATS[diet].filter((c) => FOODDB.some((x) => x[3] === c && inDiet(diet, x[0]))) : []), [diet]);
  const nq = norm(q.trim());
  const rows = useMemo(() => {
    if (!diet) return [];
    if (diet === 'mine') return food.mine.filter((m) => !nq || norm(m.n).includes(nq)).map((m) => ({ key: 'm' + m.id, name: m.n, sub: `${unitTxt('srv', 1)} · ${fmtK(m.k)} kcal`, e: { m: m.id, q: 1 } as FoodEntry }));
    return FOODDB
      .filter((f) => inDiet(diet, f[0]) && (nq ? norm(FOOD_NAMES[f[0]]).includes(nq) : f[3] === cat))
      .slice(0, 60)
      .map(([id, k, u]) => ({ key: 'f' + id, name: FOOD_NAMES[id], sub: `${unitTxt(u, 1)} · ${fmtK(k)} kcal`, e: { f: id, q: 1 } as FoodEntry }));
  }, [diet, cat, nq, food.mine]);

  const picks: Pick[] = [...DIETS, ...(food.mine.length ? ['mine' as const] : [])];
  return (
    <Sheet tall onClose={onClose} eyebrow={C.addTo(mealName(food, meal))} title={diet ? (diet === 'mine' ? C.mine : DIET_NAMES[diet]) : C.pickDiet} footer={(close) => <Btn label={C.done} onPress={close} />}>
      {!diet ? (
        <View style={{ gap: 10 }}>
          {picks.map((d) => (
            <Press key={d} to={0.97} onPress={() => choose(d)} style={[styles.diet, food.diet === d && styles.dietLast]} accessibilityLabel={d === 'mine' ? C.mine : DIET_NAMES[d]}>
              <View style={styles.dietIc}><Txt size={20}>{d === 'mine' ? '⭐' : { indian: '🍛', american: '🍔', english: '🫖' }[d]}</Txt></View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt size={16} font="bold">{d === 'mine' ? C.mine : DIET_NAMES[d]}</Txt>
                <Txt size={12.5} color={colors.muted} numberOfLines={1}>{d === 'mine' ? C.mineSub(food.mine.length) : DIET_SUB[d]}</Txt>
              </View>
              <Icon name="chev" size={16} color={colors.muted} />
            </Press>
          ))}
        </View>
      ) : (
        <>
          <Press onPress={() => { setDiet(null); setQ(''); }} style={styles.backChip} accessibilityLabel={C.changeDiet}>
            <Icon name="back" size={14} color={colors.accentSoft} />
            <Txt size={12.5} font="bold" color={colors.accentSoft}>{C.changeDiet}</Txt>
          </Press>
          <Field placeholder={C.searchIn(diet === 'mine' ? C.mine : DIET_NAMES[diet])} value={q} onChangeText={setQ} returnKeyType="search" right={<Icon name="search" size={18} color={colors.faint} />} />
          {cats.length && !nq ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 6 }}>
              {cats.map((c) => <Chip key={c} small label={CAT_NAMES[c]} on={cat === c} onPress={() => setCat(c)} />)}
            </ScrollView>
          ) : null}
          {!rows.length ? <Txt size={14} color={colors.muted}>{C.none}</Txt> : (
            <View style={styles.list}>
              {rows.map((r) => {
                const n = countOf(r.e);
                return (
                  <Press key={r.key} to={0.98} onPress={() => add(r.e, r.name)} style={styles.row} accessibilityLabel={`Add ${r.name}`}>
                    <View style={{ flex: 1 }}>
                      <Txt size={15} font="semibold">{r.name}</Txt>
                      <Txt size={12} color={colors.muted}>{r.sub}</Txt>
                    </View>
                    {n ? <Txt size={13} font="bold" color={colors.accentSoft}>{`×${+n.toFixed(1)}`}</Txt> : null}
                    <View style={styles.plus}><Icon name="plus" size={16} color={colors.onAccent} width={2.6} /></View>
                  </Press>
                );
              })}
            </View>
          )}
          <View style={styles.custom}>
            <Txt size={15} font="bold">{C.custom}</Txt>
            <Field placeholder={C.customName} value={cName} onChangeText={(v) => { setCName(v); setErr(''); }} maxLength={60} />
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <View style={{ flex: 1 }}><Field placeholder={C.customKcal} value={cKcal} onChangeText={(v) => { setCKcal(v.replace(/[^0-9]/g, '')); setErr(''); }} keyboardType="number-pad" maxLength={4} /></View>
              <Btn label={C.customSave} onPress={addCustom} small style={{ height: 52 }} />
            </View>
            {err ? <Txt size={13} color={colors.danger}>{err}</Txt> : null}
          </View>
        </>
      )}
    </Sheet>
  );
}

export function MaintSheet({ onClose, onCalc }: { onClose: () => void; onCalc: () => void }) {
  const { profile, setProfile } = useStore();
  const b = bodyBurn(profile);
  const [v, setV] = useState(profile.own ? String(profile.own) : '');
  const [err, setErr] = useState('');
  return (
    <Sheet onClose={onClose} title={C.maintTitle} footer={(close) => (
      <>
        <Btn label={C.maintSave} onPress={() => {
          const n = Math.round(Number(v));
          if (!(n >= 1000 && n <= 5000)) { setErr(C.maintErr); return; }
          setProfile((p) => { p.own = n; });
          close();
        }} />
        <Btn label={C.maintCalcBtn} kind="ghost" icon="bolt" onPress={() => { close(); setTimeout(onCalc, 260); }} />
      </>
    )}>
      <View style={styles.now}>
        <Txt size={38} font="display" color={colors.white}>{fmtK(b.kcal)}</Txt>
        <Txt size={13} color={colors.muted}>{profile.own ? C.maintOwn : b.personal ? C.maintCalc : C.maintRough}</Txt>
      </View>
      <Field label={C.maintEnter} value={v} placeholder="2000" onChangeText={(t) => { setV(t.replace(/[^0-9]/g, '')); setErr(''); }} keyboardType="number-pad" maxLength={4} error={err} />
      <Txt size={12.5} color={colors.muted} lh={1.5}>{C.maintNote}</Txt>
    </Sheet>
  );
}

export function MaintWizard({ onClose }: { onClose: () => void }) {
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
      close();
      return;
    }
    setStep(step + 1);
  };
  return (
    <Sheet onClose={onClose} eyebrow={C.stepOf(step + 1)} title={C.wizTitles[step]} footer={(close) => (
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {step ? <Btn label={C.back} kind="ghost" onPress={() => setStep(step - 1)} style={{ flex: 1 }} /> : null}
        <Btn label={step === 3 ? C.save : C.next} onPress={() => next(close)} style={{ flex: 1.4 }} />
      </View>
    )}>
      <View style={styles.bar}><View style={{ width: `${((step + 1) / 4) * 100}%`, height: '100%' }}><Grad radius={99} x2={1} y2={0} /></View></View>
      {step === 0 ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label={C.height} value={h} onChangeText={(t) => setH(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" maxLength={3} placeholder="170" autoFocus /></View>
          <View style={{ flex: 1 }}><Field label={C.weight} value={w} onChangeText={(t) => setW(t.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" maxLength={5} placeholder="70" /></View>
        </View>
      ) : step === 1 ? (
        <Field big label={C.age} value={a} onChangeText={(t) => setA(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" maxLength={3} placeholder="30" autoFocus />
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
  diet: { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 14, borderRadius: 20, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  dietLast: { borderColor: 'rgba(165,139,255,0.5)' },
  dietIc: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(165,139,255,0.1)' },
  backChip: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 32, paddingHorizontal: 12, borderRadius: 99, backgroundColor: 'rgba(165,139,255,0.1)', borderWidth: 1, borderColor: 'rgba(165,139,255,0.3)' },
  list: { borderRadius: 18, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  plus: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  custom: { gap: 10, padding: 14, borderRadius: 20, backgroundColor: colors.surf, borderWidth: 1, borderColor: 'rgba(165,139,255,0.3)' },
  now: { alignItems: 'center', gap: 2, paddingVertical: 10 },
  bar: { height: 5, borderRadius: 99, backgroundColor: colors.surf3, overflow: 'hidden' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
