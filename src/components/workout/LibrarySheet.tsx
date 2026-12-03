// Pick exercises from the library, for a workout in progress or for a plan day being built.
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { content } from '../../constants/content';
import { KIND_TXT, LIB, PARTS } from '../../constants/exercises';
import { colors } from '../../constants/theme';
import { PlanItem } from '../../constants/types';
import { Icon } from '../Icon';
import { Press } from '../Press';
import { Sheet } from '../Sheet';
import { Txt } from '../Txt';
import { Btn, Chip, Field, Seg } from '../ui';

const L = content.library;

export function LibrarySheet({ target, items, onAdd, onClose }: { target: string; items: PlanItem[]; onAdd: (x: PlanItem) => void; onClose: () => void }) {
  const [seg, setSeg] = useState<'w' | 'c'>('w');
  const [part, setPart] = useState('All');
  const [q, setQ] = useState('');
  const filt = (p: string) => LIB.filter((x) => (seg === 'c' ? x.part === 'Cardio' : x.part !== 'Cardio' && (p === 'All' || x.part === p)) && (!q || x.name.toLowerCase().includes(q.trim().toLowerCase())));
  const list = useMemo(() => filt(part), [seg, part, q]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Sheet tall onClose={onClose} eyebrow={L.adding(target)} title={L.title} footer={(close) => <Btn label={L.done} onPress={close} />}>
      <Seg<'w' | 'c'> value={seg} onChange={(v) => { setSeg(v); setPart('All'); }} items={[{ id: 'w', label: L.weights }, { id: 'c', label: L.cardio }]} />
      <Field placeholder={L.search} value={q} onChangeText={setQ} returnKeyType="search" right={<Icon name="search" size={18} color={colors.faint} />} />
      {seg === 'w' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 6 }}>
          {PARTS.map((p) => <Chip key={p} small label={p} count={filt(p).length} on={p === part} onPress={() => setPart(p)} />)}
        </ScrollView>
      ) : null}
      <Txt size={12.5} color={colors.muted}>{L.count(list.length)}</Txt>
      <View style={styles.list}>
        {list.length ? list.map((x) => {
          const added = items.some((y) => y.name === x.name);
          return (
            <View key={x.name} style={styles.row}>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt size={15} font="semibold">{x.name}</Txt>
                <Txt size={12} color={colors.muted}>{`${x.part} · ${x.eq} · ${KIND_TXT[x.kind]}`}</Txt>
              </View>
              <Press disabled={added} onPress={() => onAdd({ name: x.name, kind: x.kind })} style={[styles.add, added && styles.added]} accessibilityLabel={added ? `${x.name} added` : `Add ${x.name}`}>
                {added ? <Icon name="check" size={14} color={colors.accentSoft} width={3} /> : null}
                <Txt size={13} font="bold" color={added ? colors.accentSoft : colors.onAccent}>{added ? L.added : L.add}</Txt>
              </Press>
            </View>
          );
        }) : <Txt size={14} color={colors.muted} style={{ padding: 14 }}>{L.none}</Txt>}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { borderRadius: 20, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  add: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.accent },
  added: { backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
});
