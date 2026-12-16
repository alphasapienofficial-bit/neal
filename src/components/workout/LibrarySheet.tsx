// Pick exercises from the library, for a workout in progress or for a plan day being built.
// You can also add your own exercise by name, or add what you searched for when nothing matches.
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { content } from '../../constants/content';
import { LIB, PARTS } from '../../constants/exercises';
import { colors } from '../../constants/theme';
import { PlanItem } from '../../constants/types';
import { useStore } from '../../store';
import { Icon } from '../Icon';
import { Press } from '../Press';
import { Sheet } from '../Sheet';
import { Txt } from '../Txt';
import { Btn, Chip, Field, Seg } from '../ui';

const L = content.library;

export function LibrarySheet({ target, items, onAdd, onClose }: { target: string; items: PlanItem[]; onAdd: (x: PlanItem) => void; onClose: () => void }) {
  const { success, pro, openPro, gym, setGym, toast } = useStore();
  const mine = gym.mine || []; // your own exercises, saved for reuse (up to 20)
  // your own exercises are Pro
  const startOwn = (v: string) => (pro ? setOwn(v) : openPro(L.ownPro));
  const [seg, setSeg] = useState<'w' | 'c'>('w');
  const [part, setPart] = useState('All');
  const [q, setQ] = useState('');
  const [own, setOwn] = useState<string | null>(null); // your own exercise's name while adding one
  // adds an exercise that is not in the library, as weights or cardio by the open tab
  const addOwn = (n: string) => {
    const name = n.trim();
    if (!name) return;
    if (!pro) { openPro(L.ownPro); return; }
    const known = mine.some((x) => x.name.toLowerCase() === name.toLowerCase());
    if (!known && mine.length >= 20) { toast(L.ownFull); return; }
    const item: PlanItem = { name, kind: seg === 'c' ? 'c' : 'r' };
    if (!known) setGym((g) => { g.mine = [...(g.mine || []), item]; });
    onAdd(item);
    setOwn(null);
    setQ('');
    success({ title: L.ownMadeTitle, text: L.ownMadeText(name, target) });
  };
  const filt = (p: string) => LIB.filter((x) => (seg === 'c' ? x.part === 'Cardio' : x.part !== 'Cardio' && (p === 'All' || x.part === p)) && (!q || x.name.toLowerCase().includes(q.trim().toLowerCase())));
  const list = useMemo(() => filt(part), [seg, part, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const yours = mine.filter((x) => (seg === 'c' ? x.kind === 'c' : x.kind !== 'c') && (!q || x.name.toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <Sheet tall onClose={onClose} eyebrow={L.adding(target)} title={L.title} footer={(close) => <Btn label={L.done} onPress={close} />}>
      <Seg<'w' | 'c'> value={seg} onChange={(v) => { setSeg(v); setPart('All'); }} items={[{ id: 'w', label: L.weights }, { id: 'c', label: L.cardio }]} />
      <Field accent="#FB923C" placeholder={L.search} value={q} onChangeText={setQ} returnKeyType="search" right={<Icon name="search" size={18} color={colors.faint} />} />
      {own === null ? (
        <Press onPress={() => startOwn('')} to={0.97} style={styles.own} accessibilityLabel={L.ownAdd}>
          <View style={styles.ownIc}><Icon name="plus" size={14} color={colors.onAccent} width={3} /></View>
          <Txt size={14} font="semibold" style={{ flex: 1 }}>{L.ownAdd}</Txt>
          {pro ? null : <View style={styles.proBadge}><Txt size={9} font="bold" color="#F5C04A" style={{ letterSpacing: 0.4 }}>PRO</Txt></View>}
        </Press>
      ) : (
        <View style={styles.ownForm}>
          <Field accent="#FB923C" placeholder={seg === 'c' ? L.ownPhCardio : L.ownPh} value={own} onChangeText={setOwn} autoFocus returnKeyType="done" onSubmitEditing={() => addOwn(own)} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn label={L.ownSave} small onPress={() => addOwn(own)} style={{ flex: 1 }} />
            <Btn label={L.cancel} small kind="ghost" onPress={() => setOwn(null)} style={{ flex: 1 }} />
          </View>
        </View>
      )}
      {seg === 'w' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 6 }}>
          {PARTS.map((p) => <Chip key={p} small label={p} count={filt(p).length} on={p === part} onPress={() => setPart(p)} />)}
        </ScrollView>
      ) : null}
      {yours.length ? (
        <View style={{ gap: 8 }}>
          <Txt size={12.5} font="semibold" color={colors.muted}>{L.yours(mine.length)}</Txt>
          <View style={styles.list}>
            {yours.map((x) => {
              const added = items.some((y) => y.name === x.name);
              return (
                <View key={x.name} style={styles.row}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt size={15} font="semibold">{x.name}</Txt>
                    <Txt size={12} color={colors.accentSoft}>{L.yoursTag}</Txt>
                  </View>
                  <Press disabled={added} onPress={() => onAdd({ name: x.name, kind: x.kind })} style={[styles.add, added && styles.added]} accessibilityLabel={added ? `${x.name} added` : `Add ${x.name}`}>
                    {added ? <Icon name="check" size={14} color={colors.accentSoft} width={3} /> : null}
                    <Txt size={13} font="bold" color={added ? colors.accentSoft : colors.onAccent}>{added ? L.added : L.add}</Txt>
                  </Press>
                  <Press onPress={() => setGym((g) => { g.mine = (g.mine || []).filter((y) => y.name !== x.name); })} hitSlop={8} accessibilityLabel={L.ownRemove(x.name)}>
                    <Icon name="close" size={14} color={colors.faint} />
                  </Press>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
      <Txt size={12.5} color={colors.muted}>{L.count(list.length)}</Txt>
      <View style={styles.list}>
        {list.length ? list.map((x) => {
          const added = items.some((y) => y.name === x.name);
          return (
            <View key={x.name} style={styles.row}>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt size={15} font="semibold">{x.name}</Txt>
                <Txt size={12} color={colors.muted}>{x.part}</Txt>
              </View>
              <Press disabled={added} onPress={() => onAdd({ name: x.name, kind: x.kind })} style={[styles.add, added && styles.added]} accessibilityLabel={added ? `${x.name} added` : `Add ${x.name}`}>
                {added ? <Icon name="check" size={14} color={colors.accentSoft} width={3} /> : null}
                <Txt size={13} font="bold" color={added ? colors.accentSoft : colors.onAccent}>{added ? L.added : L.add}</Txt>
              </Press>
            </View>
          );
        }) : (
          <View style={{ padding: 14, gap: 10 }}>
            <Txt size={14} color={colors.muted}>{L.none}</Txt>
            {q.trim() ? <Btn label={L.ownFromSearch(q.trim())} small icon="plus" onPress={() => addOwn(q)} style={{ alignSelf: 'flex-start' }} /> : null}
          </View>
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { borderRadius: 20, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  add: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.accent },
  added: { backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  proBadge: { paddingHorizontal: 5, paddingVertical: 1, borderRadius: 6, backgroundColor: 'rgba(245,192,74,0.16)', borderWidth: 1, borderColor: 'rgba(245,192,74,0.4)' },
  own: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 46, paddingHorizontal: 12, borderRadius: 16, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line, borderStyle: 'dashed' },
  ownIc: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  ownForm: { gap: 10, padding: 12, borderRadius: 18, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
});
