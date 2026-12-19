// App-wide overlays: toast, confirm dialog, success card and confetti.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { useStore } from '../store';
import { Btn } from './ui';
import { Icon } from './Icon';
import { Txt } from './Txt';
import { useBack } from './useBack';

export function Toast() {
  const { toastMsg } = useStore();
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(0)).current;
  const [text, setText] = useState('');
  const [good, setGood] = useState(false);
  useEffect(() => {
    if (!toastMsg) return;
    setText(toastMsg.text);
    setGood(toastMsg.kind === 'good');
    y.setValue(0);
    Animated.sequence([
      Animated.timing(y, { toValue: 1, duration: 260, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }),
      Animated.delay(2400),
      Animated.timing(y, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start();
  }, [toastMsg, y]);
  if (!text) return null;
  return (
    <Animated.View pointerEvents="none" style={[styles.toast, good && styles.toastGood, { bottom: insets.bottom + 108, opacity: y, transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }, { scale: y.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }]}>
      <View style={[styles.toastDot, good && { backgroundColor: '#22C55E' }]}><Icon name="check" size={12} color={good ? '#FFFFFF' : colors.onAccent} width={3.2} /></View>
      <Txt size={13.5} font="semibold" color={colors.fg} style={{ flexShrink: 1 }}>{text}</Txt>
    </Animated.View>
  );
}

export function ConfirmDialog() {
  const { confirmBox: c, closeConfirm } = useStore();
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (c) Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    else fade.setValue(0);
  }, [c, fade]);
  useBack(closeConfirm, !!c);
  if (!c) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.dialogWrap, { opacity: fade }]}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.veil }]} onPress={closeConfirm} />
      <Animated.View style={[styles.dialog, { transform: [{ scale: fade.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }]}>
        <Txt size={20} font="display" lh={1.25}>{c.title}</Txt>
        {c.text ? <Txt size={14.5} color={colors.muted} lh={1.5}>{c.text}</Txt> : null}
        <View style={styles.dialogBtns}>
          <Btn label={content.common.cancel} kind="ghost" onPress={closeConfirm} style={{ flex: 1 }} />
          <Btn label={c.ok} kind={c.danger ? 'danger' : 'primary'} onPress={() => { closeConfirm(); c.onOk(); }} style={{ flex: 1 }} />
        </View>
      </Animated.View>
    </Animated.View>
  );
}

// A centred card with a green tick that pops in, a title, a line and a Done button (and an optional second
// action), for moments like a new plan or exercise being saved.
export function SuccessDialog() {
  const { successBox: c, closeSuccess } = useStore();
  const fade = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!c) { fade.setValue(0); pop.setValue(0); return; }
    Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    Animated.spring(pop, { toValue: 1, delay: 90, speed: 9, bounciness: 14, useNativeDriver: true }).start();
  }, [c, fade, pop]);
  useBack(closeSuccess, !!c);
  if (!c) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.dialogWrap, { opacity: fade }]}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.veil }]} onPress={closeSuccess} />
      <Animated.View style={[styles.dialog, styles.okCard, { transform: [{ scale: fade.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }]}>
        <Animated.View style={[styles.okTick, { transform: [{ scale: pop }] }]}><Icon name="check" size={30} color="#FFFFFF" width={3.4} /></Animated.View>
        <Txt size={20} font="display" lh={1.25} center>{c.title}</Txt>
        {c.text ? <Txt size={14.5} color={colors.muted} lh={1.5} center>{c.text}</Txt> : null}
        {c.dismiss ? (
          <Pressable onPress={closeSuccess} hitSlop={12} style={{ paddingVertical: 6, paddingHorizontal: 16 }} accessibilityRole="button" accessibilityLabel={content.common.dismiss}>
            <Txt size={14.5} font="semibold" color={colors.muted}>{content.common.dismiss}</Txt>
          </Pressable>
        ) : <View style={[styles.dialogBtns, { alignSelf: 'stretch' }]}>
          {c.alt ? <Btn label={c.alt.label} kind="ghost" onPress={() => { closeSuccess(); c.alt?.run(); }} style={{ flex: 1 }} /> : null}
          <Btn label={c.ok || content.common.done} onPress={closeSuccess} style={{ flex: 1 }} />
        </View>}
      </Animated.View>
    </Animated.View>
  );
}

// Two bursts from the bottom corners, then a soft fall.
const HUES = ['#FFFFFF', '#F7F7F7', '#E5E5E5', '#FFFFFF', '#FFC94D', '#7BE0FF', '#3DD68C'];
export function Confetti() {
  const { party } = useStore();
  const { width, height } = useWindowDimensions();
  const [bits, setBits] = useState<{ x: number; vx: number; vy: number; s: number; c: string; r: number }[]>([]);
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!party) return;
    setBits(Array.from({ length: 70 }, (_, i) => {
      const left = i % 2 === 0;
      return { x: left ? -10 : width + 10, vx: (left ? 1 : -1) * (120 + Math.random() * 260), vy: -(560 + Math.random() * 420), s: 6 + Math.random() * 7, c: HUES[i % HUES.length], r: Math.random() * 720 - 360 };
    }));
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: 2600, easing: Easing.linear, useNativeDriver: true }).start(() => setBits([]));
  }, [party]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!bits.length) return null;
  const g = 900; // gravity, px/s²
  const steps = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 90, elevation: 90 }]}>
      {bits.map((b, i) => {
        const sec = 2.6;
        const xs = steps.map((p) => b.vx * p * sec * (1 - 0.25 * p));
        const ys = steps.map((p) => b.vy * p * sec + 0.5 * g * (p * sec) ** 2);
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute', left: b.x, top: height * 0.85, width: b.s, height: b.s * 0.55, borderRadius: i % 5 === 0 ? b.s : 1.5, backgroundColor: b.c,
              opacity: t.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateX: t.interpolate({ inputRange: steps, outputRange: xs }) },
                { translateY: t.interpolate({ inputRange: steps, outputRange: ys }) },
                { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${b.r}deg`] }) },
              ],
            }}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  toast: { position: 'absolute', alignSelf: 'center', maxWidth: '88%', flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 8, paddingRight: 18, paddingVertical: 8, borderRadius: 99, backgroundColor: 'rgba(22,19,34,0.96)', borderWidth: 1, borderColor: 'rgba(247,247,247,0.16)', zIndex: 95, elevation: 95, boxShadow: '0px 14px 34px -8px rgba(0,0,0,0.8)' },
  toastGood: { backgroundColor: 'rgba(6,40,22,0.97)', borderColor: 'rgba(34,197,94,0.55)' },
  okCard: { alignItems: 'center' },
  okTick: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: '#22C55E', marginBottom: 4, boxShadow: '0px 10px 30px -6px rgba(34,197,94,0.6)' },
  toastDot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  dialogWrap: { zIndex: 80, elevation: 80, alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 400, gap: 12, padding: 22, borderRadius: 28, backgroundColor: '#0E0D14', borderWidth: 1, borderColor: 'rgba(247,247,247,0.11)', boxShadow: '0px 30px 80px rgba(0,0,0,0.9)' },
  dialogBtns: { flexDirection: 'row', gap: 10, marginTop: 8 },
});
