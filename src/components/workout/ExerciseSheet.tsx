// Log sets for one exercise: weight and reps (or seconds, or minutes). Saving slides straight to the next set.
import React, { useRef, useState } from 'react';
import { Animated, Easing, Linking, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { content } from '../../constants/content';
import { kindOf, partOf } from '../../constants/exercises';
import { colors, th } from '../../constants/theme';
import { SetEntry } from '../../constants/types';
import { fmtClock, today } from '../../helpers/dates';
import { fmtSet } from '../../helpers/gym';
import { useStore } from '../../store';
import { Icon } from '../Icon';
import { Press } from '../Press';
import { Sheet } from '../Sheet';
import { Label, Txt } from '../Txt';
import { Btn, Stepper } from '../ui';

const W = content.session;
export type Rest = { end: number; total: number } | null;

export function RestBar({ rest, onSkip, onPlus }: { rest: Rest; onSkip: () => void; onPlus: () => void }) {
  if (!rest) return null;
  const left = Math.max(0, (rest.end - Date.now()) / 1000);
  const c = 2 * Math.PI * 15;
  return (
    <View style={styles.rest}>
      <View style={styles.dial}>
        <Svg width={52} height={52} viewBox="0 0 36 36">
          <Circle cx={18} cy={18} r={15} stroke={colors.surf3} strokeWidth={3} fill="none" />
          <Circle cx={18} cy={18} r={15} stroke={colors.accent} strokeWidth={3} fill="none" strokeLinecap="round" strokeDasharray={`${(left / rest.total) * c} ${c}`} transform="rotate(-90 18 18)" />
        </Svg>
      </View>
      <View style={{ flex: 1 }}>
        <Label>{W.rest}</Label>
        <Txt size={22} font="display">{fmtClock(Math.ceil(left))}</Txt>
      </View>
      <Btn small kind="ghost" label={W.plus30} onPress={onPlus} />
      <Btn small kind="ghost" label={W.skip} onPress={onSkip} />
    </View>
  );
}

type Props = {
  name: string; pos: string; rest: Rest;
  sets: SetEntry[]; done: boolean; // this workout's sets and whether it was marked done
  onSaveSet: (e: SetEntry, msg: { c: 'ok' | 'win'; t: string }) => void;
  onDone: () => void; onClose: () => void; onSkipRest: () => void; onPlusRest: () => void;
};
export function ExerciseSheet({ name, pos, rest, sets, done, onSaveSet, onDone, onClose, onSkipRest, onPlusRest }: Props) {
  const { confirm } = useStore();
  const kind = kindOf(name), n = sets.length;
  // Only this workout's sets. Nothing logged before (even earlier today) is shown.
  const shown = sets;
  // Start from this workout's last set, never from an earlier workout.
  const prev = sets[sets.length - 1];
  const [w, setW] = useState(prev?.w ? String(prev.w) : '');
  const [r, setR] = useState(prev ? String(kind === 'c' ? Math.round(prev.r / 60) : prev.r) : kind === 't' ? '30' : kind === 'c' ? '10' : '');
  const [msg, setMsg] = useState<{ c: string; t: string } | null>(null);
  // -1 … 0 … 1: the set slides out to the left and the next one comes in from the right
  const slide = useRef(new Animated.Value(0)).current;
  const busy = useRef(false);
  const blank = () => { setW(''); setR(kind === 't' ? '30' : kind === 'c' ? '10' : ''); };
  const unit = kind === 'r' || kind === 'b' ? W.reps : kind === 't' ? W.seconds : W.minutes;

  const save = () => {
    let rv = parseFloat(r);
    if (!rv || rv < 1) { setMsg({ c: 'err', t: kind === 'r' || kind === 'b' ? W.enterReps : kind === 't' ? W.enterSecs : W.enterMins }); return; }
    rv = Math.round(kind === 'c' ? rv * 60 : rv);
    const entry: SetEntry = { w: kind === 'r' ? parseFloat(w) || 0 : 0, r: rv, d: today() };
    if (busy.current) return;
    busy.current = true;
    const m = { c: 'ok' as 'ok' | 'win', t: '' };
    Animated.timing(slide, { toValue: -1, duration: 170, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => {
      onSaveSet(entry, m);
      setMsg(m);
      blank();
      slide.setValue(1);
      Animated.spring(slide, { toValue: 0, useNativeDriver: true, speed: 14, bounciness: 6 }).start(() => { busy.current = false; });
    });
  };
  const finish = () => {
    if (n || done) onDone();
    else confirm({ title: W.finishNoSets(name), text: W.finishNoSetsText, ok: W.markDone, onOk: onDone });
  };

  const resting = false; // no rest between sets: saving goes straight to the next set
  const restLeft = resting ? Math.max(0, (rest!.end - Date.now()) / 1000) : 0;
  const circ = 2 * Math.PI * 15;

  return (
    <Sheet onClose={onClose} eyebrow={pos} title={name} footer={
      <View style={styles.acts}>
        {resting
          ? <Btn label={W.skipRest} icon="skip" onPress={onSkipRest} style={{ flex: 1.4 }} />
          : <Btn label={W.save(n + 1)} onPress={save} style={{ flex: 1.4 }} />}
        <Btn label={W.finishEx} kind="ghost" onPress={finish} style={{ flex: 1 }} />
      </View>
    }>
      {/* Opens YouTube (the app if installed) with this exercise in the search box. */}
      <Press onPress={() => Linking.openURL(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} exercise form`)}`).catch(() => {})} to={0.96} style={styles.yt} accessibilityRole="link" accessibilityLabel={W.youtube}>
        <View style={styles.ytIc}><Icon name="play" size={11} color="#fff" /></View>
        <Txt size={13} font="semibold">{W.youtube}</Txt>
        <Icon name="arrow" size={14} color={colors.muted} />
      </Press>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {shown.length ? shown.map((e, i) => (
          <View key={i} style={styles.chip}>
            <Txt size={10.5} font="bold" color={colors.muted}>{W.set(i + 1).toUpperCase()}</Txt>
            <Txt size={14} font="semibold">{fmtSet(e, kind)}</Txt>
          </View>
        )) : <Txt size={13} color={colors.muted}>{W.noSets}</Txt>}
      </ScrollView>
      {resting ? (
        /* the rest timer takes the place of the next set until it ends or is skipped */
        <View style={styles.restBox}>
          <View style={styles.restDial}>
            <Svg width={150} height={150} viewBox="0 0 36 36">
              <Circle cx={18} cy={18} r={15} stroke={colors.surf3} strokeWidth={2.2} fill="none" />
              <Circle cx={18} cy={18} r={15} stroke={colors.accent} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeDasharray={`${(restLeft / rest!.total) * circ} ${circ}`} transform="rotate(-90 18 18)" />
            </Svg>
            <View style={styles.restMid}>
              <Txt size={11} font="bold" spacing={0.14} color={colors.muted}>{W.rest.toUpperCase()}</Txt>
              <Txt size={34} font="display" color={colors.white}>{fmtClock(Math.ceil(restLeft))}</Txt>
            </View>
          </View>
          <Txt size={13.5} color={colors.muted} center>{W.restNext(n + 1)}</Txt>
          <View style={styles.restBtns}>
            <Btn small kind="ghost" label={W.plus30} onPress={onPlusRest} style={{ flex: 1 }} />
            <Btn small kind="ghost" label={W.skip} icon="skip" onPress={onSkipRest} style={{ flex: 1 }} />
          </View>
        </View>
      ) : (
        <>
          <Animated.View style={{ gap: 14, opacity: slide.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }), transform: [{ translateX: slide.interpolate({ inputRange: [-1, 0, 1], outputRange: [-70, 0, 70] }) }, { scale: slide.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.94, 1, 0.94] }) }] }}>
            <View style={styles.setNow}>
              <Txt size={30} font="display" color={done ? colors.muted : colors.white}>{W.set(n + 1)}</Txt>
              <Txt size={12.5} color={colors.muted}>{partOf(name)}</Txt>
            </View>
            {kind === 'r' ? <Stepper big label={W.weight} value={w} onChange={setW} by={2.5} decimal placeholder="0" /> : null}
            <Stepper big label={unit} value={r} onChange={setR} by={1} min={1} placeholder="0" />
          </Animated.View>
        </>
      )}
      {msg?.t ? <Txt size={14} font="semibold" color={msg.c === 'win' ? colors.good : msg.c === 'err' ? colors.danger : colors.accentSoft}>{msg.t}</Txt> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  rest: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 20, backgroundColor: th('rgba(165,139,255,0.1)'), borderWidth: 1, borderColor: th('rgba(165,139,255,0.3)') },
  dial: { width: 52, height: 52 },
  setNow: { gap: 2 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line, gap: 2 },
  yt: { flexDirection: 'row', alignItems: 'center', gap: 9, alignSelf: 'flex-start', height: 36, paddingLeft: 6, paddingRight: 13, borderRadius: 99, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  ytIc: { width: 26, height: 20, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: th('#FF0033') },
  best: { borderColor: th('rgba(165,139,255,0.45)'), backgroundColor: th('rgba(165,139,255,0.08)') },
  acts: { flexDirection: 'row', gap: 10 },
  restBox: { alignItems: 'center', gap: 12, paddingVertical: 6 },
  restDial: { width: 150, height: 150, alignItems: 'center', justifyContent: 'center' },
  restMid: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  restBtns: { flexDirection: 'row', gap: 10, alignSelf: 'stretch' },
});
