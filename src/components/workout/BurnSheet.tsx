// Add calories burnt outside a logged workout (a walk, chores, a sport), and see today's list.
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

export function BurnSheet({ onClose }: { onClose: () => void }) {
  const { gym, setGym } = useStore();
  const [kind, setKind] = useState(B.kinds[0]);
  const [v, setV] = useState('');
  const [err, setErr] = useState('');
  const k = today();
  const add = () => {
    const n = Math.round(Number(v));
    if (!(n >= 1 && n <= 3000)) { setErr(B.err); return; }
    setGym((g) => { (g.burn[k] = g.burn[k] || []).push({ n: kind, k: n, t: Date.now() }); });
    setV('');
    setErr('');
  };
  const rows = [
    ...gym.hist.filter((h) => h.d === k).map((h) => ({ key: 't' + h.t, n: h.label, sub: B.workout, k: h.kcal, rm: -1 })),
    ...(gym.burn[k] || []).map((e, i) => ({ key: 'b' + e.t, n: e.n, sub: clockAt(e.t), k: e.k, rm: i })),
  ];
  return (
    <Sheet onClose={onClose} eyebrow={longDay()} title={B.title}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }}>
        {B.kinds.map((x) => <Chip key={x} small label={x} on={x === kind} onPress={() => setKind(x)} />)}
      </ScrollView>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Field accent="#FB923C" placeholder={B.enter} value={v} onChangeText={(t) => { setV(t.replace(/[^0-9]/g, '')); setErr(''); }} keyboardType="number-pad" autoFocus maxLength={4} returnKeyType="done" onSubmitEditing={add} />
        </View>
        <Btn label={B.add} onPress={add} style={{ width: 96 }} />
      </View>
      {err ? <Txt size={13} color={colors.danger}>{err}</Txt> : null}
      <Label>{B.today}</Label>
      <View style={styles.list}>
        {rows.length ? rows.map((r) => (
          <View key={r.key} style={styles.li}>
            <View style={{ flex: 1 }}>
              <Txt size={15} font="semibold">{r.n}</Txt>
              <Txt size={12} color={colors.muted}>{r.sub}</Txt>
            </View>
            <Txt size={15} font="display" color={colors.accentSoft}>{`${fmtK(r.k)} kcal`}</Txt>
            {r.rm > -1 ? (
              <Press onPress={() => setGym((g) => { (g.burn[k] || []).splice(r.rm, 1); })} style={styles.x} accessibilityLabel={`Remove ${r.n}`}>
                <Icon name="close" size={14} color={colors.muted} />
              </Press>
            ) : null}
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
});
