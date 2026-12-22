// Pick exercises from the library, for a workout in progress or for a plan day being built.
// Muscle groups (and Cardio) run down the left; tap one to see its exercises as cards on the right.
// Searching shows matches from every group. You can also add your own exercise by name.
import { Dumbbell, HeartPulse, Star } from 'lucide-react-native';
import React, { useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { content } from '../../constants/content';
import { LIB, PART_TINT, PARTS } from '../../constants/exercises';
import { colors } from '../../constants/theme';
import { PlanItem } from '../../constants/types';
import { useStore } from '../../store';
import { Icon } from '../Icon';
import { Press } from '../Press';
import { Sheet } from '../Sheet';
import { Txt } from '../Txt';
import { Btn, Field } from '../ui';

const L = content.library;
const YOURS = 'Yours';
const tint = (g: string) => PART_TINT[g] || '#A1A1AA';

export function LibrarySheet({ target, items, onAdd, onClose }: { target: string; items: PlanItem[]; onAdd: (x: PlanItem) => void; onClose: () => void }) {
  const { success, pro, openPro, gym, setGym, toast } = useStore();
  const mine = gym.mine || []; // your own exercises, saved for reuse (up to 20)
  const groups = [...(mine.length ? [YOURS] : []), ...PARTS.filter((p) => p !== 'All'), 'Cardio'];
  const [group, setGroup] = useState(groups[mine.length ? 1 : 0]);
  const [q, setQ] = useState('');
  const [own, setOwn] = useState<string | null>(null); // your own exercise's name while adding one
  const right = useRef<ScrollView>(null);
  const startOwn = (v: string) => (pro ? setOwn(v) : openPro(L.ownPro)); // your own exercises are Pro
  const query = q.trim().toLowerCase();

  // adds an exercise that is not in the library; it counts as cardio when the Cardio group is open
  const addOwn = (n: string) => {
    const name = n.trim();
    if (!name) return;
    if (!pro) { openPro(L.ownPro); return; }
    const known = mine.some((x) => x.name.toLowerCase() === name.toLowerCase());
    if (!known && mine.length >= 20) { toast(L.ownFull); return; }
    const item: PlanItem = { name, kind: group === 'Cardio' ? 'c' : 'r' };
    if (!known) setGym((g) => { g.mine = [...(g.mine || []), item]; });
    onAdd(item);
    setOwn(null);
    setQ('');
    success({ title: L.ownMadeTitle, text: L.ownMadeText(name, target) });
  };

  const inGroup = (g: string) => (g === YOURS ? mine.map((x) => ({ ...x, part: YOURS })) : LIB.filter((x) => x.part === g));
  const cards = useMemo(() => {
    if (query) return [...mine.map((x) => ({ ...x, part: YOURS })), ...LIB].filter((x) => x.name.toLowerCase().includes(query));
    return inGroup(group);
  }, [group, query, mine]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (g: string) => { setGroup(g); setQ(''); right.current?.scrollTo({ y: 0, animated: false }); };

  return (
    <Sheet tall fixed onClose={onClose} eyebrow={L.adding(target)} title={L.title} footer={(close) => <Btn label={L.done} onPress={close} />}>
      <Field accent="#FB923C" placeholder={L.search} value={q} onChangeText={setQ} returnKeyType="search" right={<Icon name="search" size={18} color={colors.faint} />} />
      {own === null ? (
        <Press onPress={() => startOwn('')} to={0.97} style={styles.own} accessibilityLabel={L.ownAdd}>
          <View style={styles.ownIc}><Icon name="plus" size={13} color={colors.onAccent} width={3} /></View>
          <Txt size={13.5} font="semibold" style={{ flex: 1 }}>{L.ownAdd}</Txt>
          {pro ? null : <View style={styles.proBadge}><Txt size={9} font="bold" color="#F5C04A" style={{ letterSpacing: 0.4 }}>PRO</Txt></View>}
        </Press>
      ) : (
        <View style={styles.ownForm}>
          <Field accent="#FB923C" placeholder={group === 'Cardio' ? L.ownPhCardio : L.ownPh} value={own} onChangeText={setOwn} autoFocus returnKeyType="done" onSubmitEditing={() => addOwn(own)} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn label={L.ownSave} small onPress={() => addOwn(own)} style={{ flex: 1 }} />
            <Btn label={L.cancel} small kind="ghost" onPress={() => setOwn(null)} style={{ flex: 1 }} />
          </View>
        </View>
      )}

      <View style={styles.split}>
        {/* the muscle groups, each with its count; the open one is lit up */}
        <ScrollView style={styles.rail} contentContainerStyle={styles.railIn} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {groups.map((g) => {
            const on = !query && g === group;
            const Ic = g === YOURS ? Star : g === 'Cardio' ? HeartPulse : Dumbbell;
            return (
              <Press key={g} to={0.95} onPress={() => pick(g)} style={[styles.grp, on && styles.grpOn]} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={g}>
                {on ? <View style={[styles.grpBar, { backgroundColor: tint(g) }]} /> : null}
                <View style={[styles.grpIc, { backgroundColor: `${tint(g)}${on ? '33' : '1A'}`, borderColor: `${tint(g)}${on ? '99' : '33'}` }]}>
                  <Ic size={19} color={tint(g)} strokeWidth={2.2} />
                </View>
                <Txt size={11.5} font={on ? 'bold' : 'medium'} color={on ? colors.fg : colors.muted} center numberOfLines={2}>{g}</Txt>
                <Txt size={10} color={on ? tint(g) : colors.faint}>{inGroup(g).length}</Txt>
              </Press>
            );
          })}
        </ScrollView>

        {/* the open group's exercises as cards, two to a row */}
        <ScrollView ref={right} style={{ flex: 1 }} contentContainerStyle={styles.gridIn} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Txt size={13} color={colors.muted} style={{ marginBottom: 2 }}>
            <Txt size={13} font="bold" color={colors.fg}>{L.count(cards.length)}</Txt>{query ? '' : ` · ${group}`}
          </Txt>
          {cards.length ? (
            <View style={styles.grid}>
              {cards.map((x) => {
                const added = items.some((y) => y.name === x.name);
                const t = tint(x.part);
                return (
                  <View key={x.name} style={[styles.card, added && styles.cardAdded]}>
                    <View style={[styles.cardTop, { backgroundColor: `${t}14` }]}>
                      <View style={[styles.tag, { backgroundColor: `${t}26` }]}><Txt size={9.5} font="bold" color={t} style={{ letterSpacing: 0.3 }}>{x.part.toUpperCase()}</Txt></View>
                      {x.part === YOURS ? (
                        <Press onPress={() => setGym((g) => { g.mine = (g.mine || []).filter((y) => y.name !== x.name); })} hitSlop={10} accessibilityLabel={L.ownRemove(x.name)}>
                          <Icon name="close" size={13} color={colors.faint} />
                        </Press>
                      ) : null}
                    </View>
                    <Txt size={13.5} font="semibold" lh={1.25} numberOfLines={3} style={styles.cardName}>{x.name}</Txt>
                    <Press disabled={added} onPress={() => onAdd({ name: x.name, kind: x.kind })} to={0.9}
                      style={[styles.add, added ? styles.addDone : { borderColor: t }]} accessibilityLabel={added ? `${x.name} added` : `Add ${x.name}`}>
                      {added ? <Icon name="check" size={16} color="#FFFFFF" width={3} /> : <Icon name="plus" size={18} color={t} width={2.8} />}
                    </Press>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={{ paddingVertical: 14, gap: 10 }}>
              <Txt size={14} color={colors.muted}>{L.none}</Txt>
              {q.trim() ? <Btn label={L.ownFromSearch(q.trim())} small icon="plus" onPress={() => addOwn(q)} style={{ alignSelf: 'flex-start' }} /> : null}
            </View>
          )}
        </ScrollView>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  split: { flex: 1, flexDirection: 'row', gap: 10, minHeight: 0, marginHorizontal: -16, borderTopWidth: 1, borderTopColor: colors.line },
  rail: { width: 82, flexGrow: 0, borderRightWidth: 1, borderRightColor: colors.line },
  railIn: { paddingVertical: 8, gap: 4 },
  grp: { alignItems: 'center', gap: 4, paddingVertical: 10, paddingHorizontal: 4, marginHorizontal: 6, borderRadius: 16 },
  grpOn: { backgroundColor: 'rgba(255,255,255,0.07)' },
  grpBar: { position: 'absolute', left: -6, top: 14, bottom: 14, width: 3, borderTopRightRadius: 3, borderBottomRightRadius: 3 },
  grpIc: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  gridIn: { paddingTop: 12, paddingRight: 14, paddingBottom: 20, gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: { width: '48.5%', minHeight: 132, borderRadius: 18, overflow: 'hidden', backgroundColor: '#0D0D10', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  cardAdded: { borderColor: 'rgba(34,197,94,0.45)', backgroundColor: '#0A1A10' },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, paddingVertical: 7 },
  tag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  cardName: { paddingHorizontal: 10, paddingTop: 8, paddingRight: 10, marginBottom: 48 },
  add: { position: 'absolute', right: 8, bottom: 8, width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, backgroundColor: 'rgba(0,0,0,0.4)' },
  addDone: { backgroundColor: '#22C55E', borderColor: '#22C55E' },
  proBadge: { paddingHorizontal: 5, paddingVertical: 1, borderRadius: 6, backgroundColor: 'rgba(245,192,74,0.16)', borderWidth: 1, borderColor: 'rgba(245,192,74,0.4)' },
  own: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 42, paddingHorizontal: 12, borderRadius: 14, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line, borderStyle: 'dashed' },
  ownIc: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  ownForm: { gap: 10, padding: 12, borderRadius: 18, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
});
