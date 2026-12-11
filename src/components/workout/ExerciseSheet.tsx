// Log sets for one exercise: weight and reps (or seconds, or minutes). Saving slides straight to the next set.
import React, { useEffect, useRef, useState } from 'react';
import { TextInput } from 'react-native';
import { Animated, Easing, Linking, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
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

// A soft light that sweeps across its child, over and over.
function Shimmer({ children }: { children: React.ReactNode }) {
  const x = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(0);
  useEffect(() => {
    const l = Animated.loop(Animated.sequence([Animated.timing(x, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.delay(700)]));
    x.setValue(0); l.start();
    return () => l.stop();
  }, [x]);
  return (
    <View style={{ alignSelf: 'flex-start', overflow: 'hidden' }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {children}
      {w ? (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, width: 70, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-80, w + 10] }) }, { skewX: '-18deg' }] }}>
          <Svg width={70} height="100%" preserveAspectRatio="none" viewBox="0 0 70 10">
            <Defs>
              <LinearGradient id="shim" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
                <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.55" />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect width="70" height="10" fill="url(#shim)" />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

// A number with big − and + on either side, in a rounded field.
function NumIn({ label, unit, value, onChange, by, min = 0, decimal }: { label: string; unit: string; value: string; onChange: (v: string) => void; by: number; min?: number; decimal?: boolean }) {
  const step = (d: number) => {
    const n = Math.max(min, Math.round(((parseFloat(value) || 0) + d) * 100) / 100);
    onChange(String(n));
  };
  return (
    <View style={{ gap: 8 }}>
      <Txt size={12} font="bold" spacing={0.1} color={colors.muted}>{label.toUpperCase()}</Txt>
      <View style={styles.num}>
        <Press onPress={() => step(-by)} to={0.88} style={styles.pm} accessibilityLabel={`Less ${label}`}><Icon name="minus" size={24} width={2.6} /></Press>
        <View style={styles.numMid}>
          <TextInput value={value} onChangeText={(t) => onChange(t.replace(decimal ? /[^0-9.]/g : /[^0-9]/g, ''))} keyboardType={decimal ? 'decimal-pad' : 'number-pad'} placeholder="0" placeholderTextColor={colors.faint} maxLength={6} style={styles.numIn} accessibilityLabel={label} />
          <Txt size={12} color={colors.muted}>{unit}</Txt>
        </View>
        <Press onPress={() => step(by)} to={0.88} style={styles.pm} accessibilityLabel={`More ${label}`}><Icon name="plus" size={24} width={2.6} /></Press>
      </View>
    </View>
  );
}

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
  const { confirm, toast } = useStore();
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
  // Set 1 | 8.5 kg | 12 reps
  const chipText = (i: number, e: SetEntry) => [W.set(i + 1), kind === 'r' && e.w ? `${e.w} kg` : '', kind === 'c' ? `${Math.round(e.r / 60)} min` : kind === 't' ? `${e.r} sec` : `${e.r} reps`].filter(Boolean).join('  |  ');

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
      setMsg(m.c === 'win' ? m : null);
      toast(m.c === 'win' && m.t ? m.t : W.setSaved(n + 1), 'good');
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
            <Icon name="check" size={12} color="#4ADE80" width={3.2} />
            <Txt size={13} font="bold" color="#BBF7D0">{chipText(i, e)}</Txt>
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
              <Shimmer><Txt size={30} font="display" color={done ? colors.muted : colors.white}>{W.set(n + 1)}</Txt></Shimmer>
              <Txt size={12.5} color={colors.muted}>{partOf(name)}</Txt>
            </View>
            {kind === 'r' ? <NumIn label={W.weight} unit="kg" value={w} onChange={setW} by={2.5} decimal /> : null}
            <NumIn label={unit} unit={unit.toLowerCase()} value={r} onChange={setR} by={1} min={1} />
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
  chip: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 14, height: 36, borderRadius: 99, backgroundColor: 'rgba(34,197,94,0.14)', borderWidth: 1, borderColor: 'rgba(34,197,94,0.45)' },
  num: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: 26, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  pm: { width: 58, height: 58, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  numMid: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  numIn: { minWidth: 80, textAlign: 'center', fontSize: 34, fontFamily: 'SpaceMono400', color: colors.fg, paddingVertical: 2, includeFontPadding: false },
  yt: { flexDirection: 'row', alignItems: 'center', gap: 9, alignSelf: 'flex-start', height: 36, paddingLeft: 6, paddingRight: 13, borderRadius: 99, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  ytIc: { width: 26, height: 20, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: th('#FF0033') },
  best: { borderColor: th('rgba(165,139,255,0.45)'), backgroundColor: th('rgba(165,139,255,0.08)') },
  acts: { flexDirection: 'row', gap: 10 },
  restBox: { alignItems: 'center', gap: 12, paddingVertical: 6 },
  restDial: { width: 150, height: 150, alignItems: 'center', justifyContent: 'center' },
  restMid: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  restBtns: { flexDirection: 'row', gap: 10, alignSelf: 'stretch' },
});
