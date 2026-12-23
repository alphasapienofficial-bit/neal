// Pick exercises from the library, for a workout in progress or for a plan day being built.
// Muscle groups (and Cardio) run down the left, each with a body figure lighting up that muscle;
// tap one to list its exercises on the right, one per row. Tap an exercise to add it, tap again to remove it.
// What you've picked sits in a strip on top, where you can remove it too. Searching covers every group.
import React, { useMemo, useRef, useState } from 'react';
import { FlatList, Image, ImageSourcePropType, ScrollView, StyleSheet, View } from 'react-native';
import { content } from '../../constants/content';
import { LIB, PART_TINT, PARTS } from '../../constants/exercises';
import { colors, VIOLET } from '../../constants/theme';
import { Sparkles } from 'lucide-react-native';
import { Grad } from '../Grad';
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
const PURPLE = '#7C3AED';

// the body figure for each group (the sprite sheet's nine figures, cut into files)
const FIG: Record<string, ImageSourcePropType> = {
  Chest: require('../../assets/muscles/chest.png'),
  Back: require('../../assets/muscles/back.png'),
  Shoulders: require('../../assets/muscles/shoulders.png'),
  Biceps: require('../../assets/muscles/arms.png'),
  Triceps: require('../../assets/muscles/arms.png'),
  Forearms: require('../../assets/muscles/arms.png'),
  Core: require('../../assets/muscles/core.png'),
  Glutes: require('../../assets/muscles/glutes.png'),
  Legs: require('../../assets/muscles/legs.png'),
  'Full Body': require('../../assets/muscles/full.png'),
  Cardio: require('../../assets/muscles/full.png'),
  [YOURS]: require('../../assets/muscles/body.png'),
};

export function LibrarySheet({ target, items, onAdd, onRemove, onClose }: { target: string; items: PlanItem[]; onAdd: (x: PlanItem) => void; onRemove: (name: string) => void; onClose: () => void }) {
  const { success, pro, openPro, gym, setGym, toast } = useStore();
  const mine = gym.mine || []; // your own exercises, saved for reuse (up to 20)
  const groups = [...(mine.length ? [YOURS] : []), ...PARTS.filter((p) => p !== 'All'), 'Cardio'];
  const [group, setGroup] = useState(groups[mine.length ? 1 : 0]);
  const [q, setQ] = useState('');
  const [own, setOwn] = useState<string | null>(null); // your own exercise's name while adding one
  const [ownPart, setOwnPart] = useState('Chest'); // and the muscle group it works
  const right = useRef<ScrollView>(null);
  const startOwn = (v: string) => { if (!pro) { openPro(L.ownPro); return; } setOwnPart(group === YOURS ? 'Chest' : group); setOwn(v); }; // your own exercises are Pro
  const query = q.trim().toLowerCase();

  // adds an exercise that is not in the library, in the muscle group you picked (Cardio logs time and distance)
  const addOwn = (n: string) => {
    const name = n.trim();
    if (!name) return;
    if (!pro) { openPro(L.ownPro); return; }
    const known = mine.some((x) => x.name.toLowerCase() === name.toLowerCase());
    if (!known && mine.length >= 20) { toast(L.ownFull); return; }
    const part = own === null ? (group === YOURS ? 'Chest' : group) : ownPart;
    const item: PlanItem = { name, kind: part === 'Cardio' ? 'c' : 'r', part };
    if (!known) setGym((g) => { g.mine = [...(g.mine || []), item]; });
    onAdd(item);
    setOwn(null);
    setQ('');
    success({ title: L.ownMadeTitle, text: L.ownMadeText(name, target) });
  };

  const inGroup = (g: string) => (g === YOURS ? mine.map((x) => ({ ...x, part: YOURS })) : [...mine.filter((x) => x.part === g).map((x) => ({ ...x, part: g })), ...LIB.filter((x) => x.part === g)]);
  const cards = useMemo(() => {
    if (query) return [...mine.map((x) => ({ ...x, part: YOURS })), ...LIB].filter((x) => x.name.toLowerCase().includes(query));
    return inGroup(group);
  }, [group, query, mine]); // eslint-disable-line react-hooks/exhaustive-deps
  const has = (n: string) => items.some((y) => y.name === n);
  const toggle = (x: PlanItem) => (has(x.name) ? onRemove(x.name) : onAdd({ name: x.name, kind: x.kind }));
  const ROW_H = 62; // every exercise row is the same size, with room for two lines of name
  const pick = (g: string) => { setGroup(g); setQ(''); right.current?.scrollTo({ y: 0, animated: false }); };

  return (
    <Sheet tall fixed onClose={onClose} eyebrow={L.adding(target)} title={L.title} footer={(close) => <Btn label={L.done} onPress={close} />}>
      <Field accent="#FB923C" placeholder={L.search} value={q} onChangeText={setQ} returnKeyType="search" right={<Icon name="search" size={18} color={colors.faint} />} />
      {own === null ? (
        // Create your own: a violet-edged card with a glowing icon, a line on what it does, and a plus
        <Press onPress={() => startOwn('')} to={0.97} style={styles.own} accessibilityLabel={L.ownAdd}>
          <View style={styles.ownIc}>
            <Grad radius={13} stops={VIOLET} />
            <Sparkles size={17} color="#FFFFFF" strokeWidth={2.3} />
          </View>
          <View style={{ flex: 1, gap: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Txt size={13} font="head" color="#000000" numberOfLines={1} style={{ flexShrink: 1 }}>{L.ownAdd}</Txt>
              {pro ? null : <View style={styles.ownPro}><Txt size={9} font="bold" color="#FFFFFF" style={{ letterSpacing: 0.4 }}>PRO</Txt></View>}
            </View>
            <Txt size={11.5} color="rgba(0,0,0,0.55)" numberOfLines={1}>{L.ownSub}</Txt>
          </View>
          <View style={styles.ownPlus}><Icon name="plus" size={16} color="#FFFFFF" width={2.8} /></View>
        </Press>
      ) : (
        <View style={styles.ownForm}>
          <Field accent="#FB923C" placeholder={ownPart === 'Cardio' ? L.ownPhCardio : L.ownPh} value={own} onChangeText={setOwn} autoFocus returnKeyType="done" onSubmitEditing={() => addOwn(own)} />
          {/* which muscle group it works */}
          <Txt size={12} font="semibold" color={colors.muted}>{L.ownPart}</Txt>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -12 }} contentContainerStyle={{ gap: 6, paddingHorizontal: 12 }}>
            {groups.filter((g) => g !== YOURS).map((g) => (
              <Press key={g} onPress={() => setOwnPart(g)} to={0.94} style={[styles.partChip, g === ownPart && styles.partChipOn]} accessibilityState={{ selected: g === ownPart }} accessibilityLabel={g}>
                <Txt size={12.5} font="semibold" color={g === ownPart ? '#000000' : colors.fg}>{g}</Txt>
              </Press>
            ))}
          </ScrollView>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn label={L.ownSave} small onPress={() => addOwn(own)} style={{ flex: 1 }} />
            <Btn label={L.cancel} small kind="ghost" onPress={() => setOwn(null)} style={{ flex: 1 }} />
          </View>
        </View>
      )}

      {/* what you've picked, newest first; tap the x to take one out */}
      {items.length ? (
        <FlatList horizontal data={[...items].reverse()} keyExtractor={(x) => x.name} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
          style={{ flexGrow: 0, marginHorizontal: -16 }} contentContainerStyle={{ gap: 6, paddingHorizontal: 16 }}
          renderItem={({ item: x }) => (
            <Press onPress={() => onRemove(x.name)} to={0.95} style={styles.pickChip} accessibilityLabel={L.unpick(x.name)}>
              <Txt size={12.5} font="semibold" numberOfLines={1} style={{ maxWidth: 170 }}>{x.name}</Txt>
              <View style={styles.pickX}><Icon name="close" size={10} color="#FFFFFF" width={3} /></View>
            </Press>
          )} />
      ) : null}
      <View style={styles.split}>
        {/* the muscle groups, each with its count; the open one is lit up */}
        <ScrollView style={styles.rail} contentContainerStyle={styles.railIn} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {groups.map((g) => {
            const on = !query && g === group;
            return (
              <Press key={g} to={0.95} onPress={() => pick(g)} style={styles.grp} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={g}>
                <View style={[styles.fig, on && styles.figOn]}>
                  <Image source={FIG[g] || FIG[YOURS]} style={styles.figImg} resizeMode="contain" />
                </View>
                <Txt size={11.5} font={on ? 'bold' : 'medium'} color={on ? colors.fg : colors.muted} center numberOfLines={2}>{g}</Txt>
              </Press>
            );
          })}
        </ScrollView>

        {/* the open group's exercises as cards, two to a row */}
        <ScrollView ref={right} style={{ flex: 1 }} contentContainerStyle={styles.listIn} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Txt size={13} color={colors.muted} style={{ marginBottom: 2 }}>
            <Txt size={13} font="bold" color={colors.fg}>{L.count(cards.length)}</Txt>{query ? '' : ` · ${group}`}
          </Txt>
          {cards.length ? cards.map((x) => {
            const on = has(x.name);
            return (
              <Press key={x.name} onPress={() => toggle(x)} to={0.97} style={[styles.row, { height: ROW_H }, on && styles.rowOn]}
                accessibilityState={{ selected: on }} accessibilityLabel={on ? L.unpick(x.name) : `Add ${x.name}`}>
                <View style={[styles.dot, { backgroundColor: tint(x.part) }]} />
                <Txt size={14} font="semibold" lh={1.25} numberOfLines={2} style={{ flex: 1 }}>{x.name}</Txt>
                {x.part === YOURS && !on ? (
                  <Press onPress={() => setGym((g) => { g.mine = (g.mine || []).filter((y) => y.name !== x.name); })} hitSlop={10} accessibilityLabel={L.ownRemove(x.name)}>
                    <Icon name="close" size={13} color={colors.faint} />
                  </Press>
                ) : null}
                <View style={[styles.plus, on && styles.plusOn]}>
                  <Icon name={on ? 'check' : 'plus'} size={on ? 15 : 17} color={on ? '#FFFFFF' : colors.fg} width={2.8} />
                </View>
              </Press>
            );
          }) : (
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
  rail: { width: 84, flexGrow: 0, borderRightWidth: 1, borderRightColor: colors.line },
  railIn: { paddingVertical: 10, gap: 6 },
  grp: { alignItems: 'center', gap: 5, paddingHorizontal: 4 },
  fig: { width: 62, height: 70, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ECECF1', borderWidth: 2, borderColor: 'transparent' },
  figOn: { borderColor: PURPLE, backgroundColor: '#FFFFFF', boxShadow: '0px 6px 16px -6px rgba(124,58,237,0.7)' },
  figImg: { width: 34, height: 60 },
  listIn: { paddingTop: 12, paddingRight: 14, paddingBottom: 20, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, paddingRight: 8, borderRadius: 16, backgroundColor: '#0D0D10', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  rowOn: { borderColor: 'rgba(124,58,237,0.75)', backgroundColor: 'rgba(124,58,237,0.14)' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  plus: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)' },
  plusOn: { backgroundColor: PURPLE, borderColor: PURPLE },
  pickChip: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 34, paddingLeft: 12, paddingRight: 6, borderRadius: 99, backgroundColor: 'rgba(124,58,237,0.16)', borderWidth: 1, borderColor: 'rgba(124,58,237,0.55)' },
  pickX: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' },
  proBadge: { paddingHorizontal: 5, paddingVertical: 1, borderRadius: 6, backgroundColor: 'rgba(245,192,74,0.16)', borderWidth: 1, borderColor: 'rgba(245,192,74,0.4)' },
  own: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 62, paddingHorizontal: 12, borderRadius: 18, overflow: 'hidden', backgroundColor: '#FFFFFF', boxShadow: '0px 10px 24px -14px rgba(255,255,255,0.5)' },
  ownPro: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: '#000000' },
  ownPlus: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000' },
  ownIc: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', boxShadow: '0px 6px 16px -4px rgba(124,58,237,0.8)' },
  partChip: { height: 32, paddingHorizontal: 12, borderRadius: 99, justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  partChipOn: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
  ownForm: { gap: 10, padding: 12, borderRadius: 18, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
});
