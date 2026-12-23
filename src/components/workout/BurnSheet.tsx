// Calories burnt: only what you add here raises today's calorie budget. Today's finished workouts and
// walks are offered at the top with their estimate, one tap to add (or type your own number first).
// Below: add any other activity by hand, and today's added entries, each removable.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { content } from '../../constants/content';
import { colors } from '../../constants/theme';
import { clockAt, fmtK, longDay, today } from '../../helpers/dates';
import { useStore } from '../../store';
import { Icon } from '../Icon';
import { Press } from '../Press';
import { Sheet } from '../Sheet';
import { Label, Txt } from '../Txt';
import { Btn, Chip, Field } from '../ui';

const B = content.burn;
const mins = (sec: number) => Math.max(1, Math.round(sec / 60));

// What can be added today and hasn't been: finished workouts and walks with an estimate.
export function burnSuggestions(gym: ReturnType<typeof useStore>['gym'], k = today()) {
  const used = new Set((gym.burn[k] || []).map((e) => e.src).filter(Boolean));
  return [
    ...gym.hist.filter((h) => h.d === k && h.kcal > 0).map((h) => ({ src: 's' + h.t, n: h.label, sub: B.workoutSub(mins(h.dur)), k: h.kcal, kind: B.kinds[0] })),
    ...(gym.walks || []).filter((w) => w.d === k && w.kcal > 0).map((w) => ({ src: 'w' + w.t, n: B.walkName, sub: B.walkSub(w.km.toFixed(1), mins(w.sec)), k: w.kcal, kind: B.kinds[1] })),
  ].filter((x) => !used.has(x.src));
}

export function BurnSheet({ onClose }: { onClose: () => void }) {
  const { gym, setGym } = useStore();
  const [kind, setKind] = useState(B.kinds[0]);
  const [v, setV] = useState('');
  const [err, setErr] = useState('');
  const [editing, setEditing] = useState<string | null>(null); // a suggestion whose number you're changing
  const [ev, setEv] = useState('');
  const k = today();
  const push = (n: string, kcal: number, src?: string) => setGym((g) => { (g.burn[k] = g.burn[k] || []).push({ n, k: kcal, t: Date.now(), ...(src ? { src } : {}) }); });
  const add = () => {
    const n = Math.round(Number(v));
    if (!(n >= 1 && n <= 3000)) { setErr(B.err); return; }
    push(kind, n);
    setV('');
    setErr('');
  };
  const sugg = burnSuggestions(gym, k);
  const added = (gym.burn[k] || []).filter((e) => e.k > 0);
  const total = added.reduce((a, e) => a + (e.k || 0), 0);
  return (
    <Sheet tall onClose={onClose} eyebrow={longDay()} title={B.title}>
      <Txt size={13} color={colors.muted} lh={1.45}>{B.explain}</Txt>

      {sugg.length ? (
        <>
          <Label>{B.suggested}</Label>
          <View style={styles.list}>
            {sugg.map((x, i) => (
              <View key={x.src} style={[styles.li, i === sugg.length - 1 && { borderBottomWidth: 0 }]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt size={15} font="semibold" numberOfLines={1}>{x.n}</Txt>
                  <Txt size={12} color={colors.muted}>{x.sub}</Txt>
                </View>
                {editing === x.src ? (
                  <View style={{ width: 86 }}>
                    <Field accent="#FB923C" value={ev} onChangeText={(t) => setEv(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" autoFocus maxLength={4} returnKeyType="done"
                      onSubmitEditing={() => { const n = Math.round(Number(ev)); if (n >= 1 && n <= 3000) { push(x.n, n, x.src); setEditing(null); } }} />
                  </View>
                ) : (
                  <Press onPress={() => { setEditing(x.src); setEv(String(x.k)); }} hitSlop={6} accessibilityLabel={B.editKcal(x.n)}>
                    <Txt size={14} font="semibold" color={colors.fg} style={styles.est}>{`~${fmtK(x.k)} kcal`}</Txt>
                  </Press>
                )}
                <Press onPress={() => { const n = editing === x.src ? Math.round(Number(ev)) : x.k; if (n >= 1 && n <= 3000) { push(x.n, n, x.src); setEditing(null); } }} to={0.92} style={styles.addBtn} accessibilityLabel={`${B.add} ${x.n}`}>
                  <Icon name="plus" size={14} color="#000000" width={3} />
                  <Txt size={13} font="bold" color="#000000">{B.add}</Txt>
                </Press>
              </View>
            ))}
          </View>
        </>
      ) : null}

      <Label>{B.other}</Label>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }}>
        {B.kinds.map((x) => <Chip key={x} small label={x} on={x === kind} onPress={() => setKind(x)} />)}
      </ScrollView>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Field accent="#FB923C" placeholder={B.enter} value={v} onChangeText={(t) => { setV(t.replace(/[^0-9]/g, '')); setErr(''); }} keyboardType="number-pad" maxLength={4} returnKeyType="done" onSubmitEditing={add} />
        </View>
        <Btn label={B.add} onPress={add} style={{ width: 96 }} />
      </View>
      {err ? <Txt size={13} color={colors.danger}>{err}</Txt> : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Label>{B.today}</Label>
        {total ? <Txt size={13} font="bold">{`${fmtK(total)} kcal`}</Txt> : null}
      </View>
      <View style={styles.list}>
        {added.length ? added.map((e, i) => (
          <View key={'b' + e.t} style={[styles.li, i === added.length - 1 && { borderBottomWidth: 0 }]}>
            <View style={{ flex: 1 }}>
              <Txt size={15} font="semibold" numberOfLines={1}>{e.n}</Txt>
              <Txt size={12} color={colors.muted}>{clockAt(e.t)}</Txt>
            </View>
            <Txt size={15} font="display">{`${fmtK(e.k)} kcal`}</Txt>
            <Press onPress={() => setGym((g) => { (g.burn[k] || []).splice(i, 1); })} style={styles.x} accessibilityLabel={`Remove ${e.n}`}>
              <Icon name="close" size={14} color={colors.muted} />
            </Press>
          </View>
        )) : <Txt size={14} color={colors.muted} style={{ padding: 14 }}>{B.nothing}</Txt>}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  list: { borderRadius: 18, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  li: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  x: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2 },
  est: { textDecorationLine: 'underline', textDecorationStyle: 'dotted' },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingHorizontal: 12, borderRadius: 99, backgroundColor: '#FFFFFF' },
});
