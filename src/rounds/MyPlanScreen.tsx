// Your own plan, full screen, laid out like a curated plan: a card with the name, then the days. No weeks:
// each day is one round of the moves you pick, in the order you set. Save it, follow it, edit or delete it.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { ArrowDown, ArrowLeft, ArrowUp, Check, Layers, Plus, Trash2, X } from 'lucide-react-native';
import { Portal } from '../components/Portal';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { Input } from '../components/Input';
import { Sheet } from '../components/Sheet';
import { Button } from '../components/Button';
import { useBack } from '../components/useBack';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { CUES, LIB, WEIGHT } from './data';
import { ART } from './PlanArt';
import { EMBER, Figure } from './ui';

const R_ = content.rounds;
export type OwnPlan = { name: string; days: string[][] };
export const OWN_MAX_DAYS = 7, OWN_MAX_MOVES = 8;

export function MyPlanScreen({ initial, following, pro, openPro, onSave, onClose, onDelete }: {
  initial: OwnPlan | null; following: boolean; pro: boolean; openPro: () => void;
  onSave: (p: OwnPlan, follow: boolean) => void; onClose: () => void; onDelete: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [name, setName] = useState(initial?.name || '');
  const [days, setDays] = useState<string[][]>(initial?.days.map((d) => [...d]) || [[]]);
  const [pickFor, setPickFor] = useState<number | null>(null);
  const [tried, setTried] = useState(false);
  const [sure, setSure] = useState(false);
  const tint = ART.both;
  useBack(() => (pickFor !== null ? setPickFor(null) : onClose()), true);

  const setDay = (i: number, f: (d: string[]) => string[]) => setDays((all) => all.map((d, k) => (k === i ? f([...d]) : d)));
  const move = (i: number, j: number, by: number) => setDay(i, (d) => { const t = j + by; if (t < 0 || t >= d.length) return d; [d[j], d[t]] = [d[t], d[j]]; return d; });
  const nameOk = name.trim().length > 0, daysOk = days.length > 0 && days.every((d) => d.length > 0);
  const save = (follow: boolean) => {
    setTried(true);
    if (!nameOk || !daysOk) return;
    onSave({ name: name.trim().slice(0, 40), days }, follow);
  };
  const w = Math.min(width, 560) - 40;

  return (
    <Portal>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 140, paddingHorizontal: 20, gap: 18, width: '100%', maxWidth: 560, alignSelf: 'center' }} showsVerticalScrollIndicator={false}>
          <Press onPress={onClose} hitSlop={10} style={styles.back} accessibilityLabel={R_.planBack}>
            <ArrowLeft size={22} color={colors.fg} strokeWidth={2.2} />
          </Press>
          {/* the card: the plan's name and how your days run */}
          <View style={[styles.hero, { borderColor: tint[2] + '4D' }]}>
            <Svg width={w} height={260} style={[StyleSheet.absoluteFill, { borderRadius: 26.5 }]} pointerEvents="none">
              <Defs>
                <LinearGradient id="ownBg" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={tint[0]} />
                  <Stop offset="0.7" stopColor={tint[1]} />
                  <Stop offset="1" stopColor="#000000" />
                </LinearGradient>
                <RadialGradient id="ownHl" cx="15%" cy="0%" rx="70%" ry="60%"><Stop offset="0" stopColor={tint[2]} stopOpacity="0.25" /><Stop offset="1" stopColor={tint[2]} stopOpacity="0" /></RadialGradient>
              </Defs>
              <Rect x={0} y={0} width={w} height={260} fill="url(#ownBg)" />
              <Rect x={0} y={0} width={w} height={260} fill="url(#ownHl)" />
            </Svg>
            <View style={[styles.pill, { borderColor: tint[2] + '40', backgroundColor: tint[2] + '1F' }]}>
              <Layers size={15} color={tint[2]} strokeWidth={2.4} />
              <Txt size={11.5} font="head" color={tint[2]} spacing={0.12}>{following ? R_.ypFollowing : R_.ypEyebrow}</Txt>
            </View>
            <Input label={R_.ypName} placeholder={R_.ypNamePh} value={name} onChangeText={setName} maxLength={40} accent={EMBER} returnKeyType="done"
              error={tried && !nameOk ? R_.ypNeedName : undefined} />
            <Txt size={13.5} color="rgba(255,244,232,0.8)" lh={1.5}>{R_.ypHow}</Txt>
          </View>

          {/* the days */}
          {days.map((d, i) => (
            <View key={i} style={styles.day}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={styles.dot}><Txt size={14} font="head" color="#000000">{String(i + 1)}</Txt></View>
                <View style={{ flex: 1 }}>
                  <Txt size={17} font="head">{R_.planDayN(i + 1)}</Txt>
                  <Txt size={12.5} color={colors.muted}>{R_.ypMovesN(d.length)}</Txt>
                </View>
                {days.length > 1 ? (
                  <Press onPress={() => setDays((all) => all.filter((_, k) => k !== i))} hitSlop={8} style={styles.iconBtn} accessibilityLabel={R_.ypRemoveDay(i + 1)}>
                    <Trash2 size={17} color={colors.muted} strokeWidth={2.2} />
                  </Press>
                ) : null}
              </View>
              {d.length ? (
                <View style={styles.list}>
                  {d.map((e, j) => (
                    <View key={e} style={[styles.row, j > 0 && styles.sep]}>
                      <View style={styles.fig}><Figure name={e} size={44} paused /></View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Txt size={14.5} font="medium" numberOfLines={2}>{e}</Txt>
                        {WEIGHT[e] ? <Txt size={11.5} color={EMBER}>{R_.kitDb}</Txt> : null}
                      </View>
                      <Press onPress={() => move(i, j, -1)} disabled={j === 0} hitSlop={4} style={[styles.iconBtn, j === 0 && { opacity: 0.25 }]} accessibilityLabel={R_.ypUp(e)}><ArrowUp size={16} color={colors.fg} strokeWidth={2.4} /></Press>
                      <Press onPress={() => move(i, j, 1)} disabled={j === d.length - 1} hitSlop={4} style={[styles.iconBtn, j === d.length - 1 && { opacity: 0.25 }]} accessibilityLabel={R_.ypDown(e)}><ArrowDown size={16} color={colors.fg} strokeWidth={2.4} /></Press>
                      <Press onPress={() => setDay(i, (x) => x.filter((y) => y !== e))} hitSlop={4} style={styles.iconBtn} accessibilityLabel={R_.ypRemove(e)}><X size={16} color={colors.muted} strokeWidth={2.4} /></Press>
                    </View>
                  ))}
                </View>
              ) : <Txt size={13} color={tried ? colors.danger : colors.faint}>{tried ? R_.ypNeedEx : R_.ypEmptyDay}</Txt>}
              <Press onPress={() => setPickFor(i)} to={0.97} style={styles.add} accessibilityLabel={`${R_.ypAddEx}, ${R_.planDayN(i + 1)}`}>
                <Plus size={17} color={EMBER} strokeWidth={2.6} />
                <Txt size={14.5} font="semibold" color={EMBER}>{R_.ypAddEx}</Txt>
              </Press>
            </View>
          ))}
          {days.length < OWN_MAX_DAYS ? (
            <Press onPress={() => setDays((all) => [...all, []])} to={0.97} style={styles.addDay} accessibilityLabel={R_.ypAddDay}>
              <Plus size={18} color={colors.fg} strokeWidth={2.4} />
              <Txt size={15} font="semibold">{R_.ypAddDay}</Txt>
            </Press>
          ) : null}
          {initial ? (
            <Press onPress={() => (sure ? onDelete() : (setSure(true), setTimeout(() => setSure(false), 3000)))} hitSlop={8} style={{ alignSelf: 'center', paddingVertical: 6 }} accessibilityLabel={R_.ypDelete}>
              <Txt size={13.5} color={sure ? colors.danger : colors.muted} style={{ textDecorationLine: 'underline' }}>{sure ? R_.ypDeleteSure : R_.ypDelete}</Txt>
            </Press>
          ) : null}
        </ScrollView>
        {/* save, or save and follow */}
        <View style={[styles.foot, { paddingBottom: insets.bottom + 14 }]}>
          <View style={{ flexDirection: 'row', gap: 10, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
            {following ? null : (
              <Press onPress={() => save(false)} to={0.97} style={[styles.footBtn, styles.footGhost]} accessibilityLabel={R_.ypSave}>
                <Txt size={15} font="semibold">{R_.ypSave}</Txt>
              </Press>
            )}
            <Press onPress={() => save(true)} to={0.97} style={[styles.footBtn, { backgroundColor: EMBER, flex: following ? 1 : 1.4 }]} accessibilityLabel={following ? R_.ypSave : R_.ypSaveFollow}>
              <Check size={17} color="#000000" strokeWidth={3} />
              <Txt size={15} font="head" color="#000000">{following ? R_.ypSave : R_.ypSaveFollow}</Txt>
            </Press>
          </View>
        </View>
        {pickFor !== null ? (
          <PickSheet day={pickFor} chosen={days[pickFor] || []} pro={pro} openPro={openPro}
            onChange={(list) => setDay(pickFor, () => list)} onClose={() => setPickFor(null)} />
        ) : null}
      </View>
    </Portal>
  );
}

// the library, to tick moves for one day (dumbbell moves come with Pro)
function PickSheet({ day, chosen, pro, openPro, onChange, onClose }: { day: number; chosen: string[]; pro: boolean; openPro: () => void; onChange: (l: string[]) => void; onClose: () => void }) {
  const [lib, setLib] = useState(0);
  const locked = lib > 0 && !pro;
  const toggle = (e: string) => {
    if (locked) { openPro(); return; }
    if (chosen.includes(e)) onChange(chosen.filter((x) => x !== e));
    else if (chosen.length < OWN_MAX_MOVES) onChange([...chosen, e]);
  };
  return (
    <Sheet onClose={onClose} title={R_.ypPickTitle(day + 1)} tall footer={<Button label={R_.doneN(chosen.length, OWN_MAX_MOVES)} onPress={onClose} stops={[EMBER, EMBER, '#C93A14']} text="#000000" />}>
      <View style={{ gap: 12 }}>
        <View style={styles.bar}>
          {LIB.map(([k], i) => (
            <Press key={k} onPress={() => setLib(i)} style={[styles.barBtn, lib === i && styles.barOn]} accessibilityState={{ selected: lib === i }} accessibilityLabel={k}>
              <Txt size={13} font="medium" color={lib === i ? '#000000' : colors.muted} numberOfLines={1}>{k}</Txt>
            </Press>
          ))}
        </View>
        {locked ? <Txt size={12.5} color={colors.muted}>{R_.proWhy}</Txt> : null}
        <View style={styles.list}>
          {LIB[lib][1].map((e, i) => {
            const on = chosen.includes(e), full = !on && chosen.length >= OWN_MAX_MOVES;
            return (
              <Press key={e} onPress={() => toggle(e)} disabled={full} to={0.99} style={[styles.row, i > 0 && styles.sep, full && { opacity: 0.4 }]} accessibilityState={{ selected: on, disabled: full }} accessibilityLabel={e}>
                <View style={{ flex: 1 }}>
                  <Txt size={14.5} font="medium">{e}</Txt>
                  <Txt size={12} color={colors.muted} numberOfLines={1}>{CUES[e]}</Txt>
                </View>
                <View style={[styles.addDot, on && { backgroundColor: EMBER, borderColor: EMBER }]}>
                  {on ? <Check size={14} color="#000000" strokeWidth={3} /> : <Plus size={14} color={colors.fg} strokeWidth={2.4} />}
                </View>
              </Press>
            );
          })}
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.07)' },
  hero: { borderRadius: 28, borderWidth: 1.5, padding: 22, gap: 14, overflow: 'hidden', backgroundColor: '#000000' },
  pill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, height: 30, borderRadius: 15, borderWidth: 1 },
  day: { gap: 12, padding: 16, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  dot: { width: 32, height: 32, borderRadius: 16, backgroundColor: EMBER, alignItems: 'center', justifyContent: 'center' },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)' },
  list: { borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.03)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8 },
  sep: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)' },
  fig: { width: 40, height: 48, alignItems: 'center', justifyContent: 'center' },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderRadius: 23, borderWidth: 1.2, borderColor: EMBER + '66', backgroundColor: EMBER + '14' },
  addDay: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 54, borderRadius: 27, borderWidth: 1.2, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.25)' },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 14, paddingHorizontal: 20, backgroundColor: 'rgba(0,0,0,0.92)', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
  footBtn: { flex: 1, height: 54, borderRadius: 27, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  footGhost: { backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  bar: { flexDirection: 'row', padding: 4, borderRadius: 28, backgroundColor: '#121213', borderWidth: 1, borderColor: '#2C2C2E' },
  barBtn: { flex: 1, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  barOn: { backgroundColor: '#FFFFFF' },
  addDot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)' },
});
