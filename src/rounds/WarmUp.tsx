// The warm-up before every workout: three easy moves, 30 seconds each, with the words WARM UP in big
// letters so it's clear the workout proper hasn't started. Next moves on; Skip goes straight to the workout.
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Portal } from '../components/Portal';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { useBack } from '../components/useBack';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { Figure, EMBER } from './ui';

const R_ = content.rounds;
export const WARMUP: { name: string; fig: string; cue: string }[] = [
  { name: 'Arm Circles', fig: 'Arm circles', cue: 'Arms out to the sides. Small circles, then bigger, then the other way.' },
  { name: 'Hip Circles', fig: 'Hip Circles', cue: 'Hands on your hips. Circle your hips slowly, then switch direction.' },
  { name: 'Heel and Toe Walks', fig: 'Heel and Toe Walks', cue: 'Walk on your heels for a few steps, then on your toes.' },
];
const SECS = 30;

export function WarmUp({ onDone, onSkip, say, beep }: { onDone: () => void; onSkip: () => void; say: (t: string) => void; beep: (f: number, len?: number) => void }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(SECS);
  const end = useRef(Date.now() + SECS * 1000);
  useBack(onSkip, true);
  const m = WARMUP[i];
  const next = () => {
    if (i >= WARMUP.length - 1) { onDone(); return; }
    end.current = Date.now() + SECS * 1000; setLeft(SECS); setI(i + 1);
  };
  useEffect(() => { say((i === 0 ? R_.warmSay + ' ' : '') + m.name + '. ' + m.cue); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((end.current - Date.now()) / 1000));
      setLeft((v) => { if (v !== s && s <= 3 && s > 0) beep(660, 0.12); return s; });
      if (s <= 0) { beep(990, 0.3); clearInterval(t); next(); }
    }, 200);
    return () => clearInterval(t);
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const R = 34, C = 2 * Math.PI * R;
  const fig = Math.min(width * 0.62, 280);
  return (
    <Portal>
      <View style={[StyleSheet.absoluteFill, styles.wrap, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.top}>
          <Txt size={13} font="semibold" color={colors.muted}>{R_.warmStep(i + 1, WARMUP.length)}</Txt>
          <Press onPress={onSkip} hitSlop={10} style={styles.skip} accessibilityLabel={R_.warmSkip}>
            <Txt size={13} font="semibold">{R_.warmSkip}</Txt>
          </Press>
        </View>
        {/* in big: this is the warm-up */}
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Txt size={Math.min(54, width * 0.13)} font="display" color={EMBER} spacing={0.04} center>{R_.warmBig}</Txt>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {WARMUP.map((_, k) => <View key={k} style={[styles.tick, k <= i && { backgroundColor: EMBER }]} />)}
          </View>
        </View>
        <View style={{ alignItems: 'center' }}><Figure name={m.fig} size={fig} /></View>
        <View style={{ alignItems: 'center', gap: 8, paddingHorizontal: 28 }}>
          <Txt size={26} font="head" center>{m.name}</Txt>
          <Txt size={14.5} color={colors.muted} center lh={1.45}>{m.cue}</Txt>
        </View>
        <View style={styles.bottom}>
          <View style={styles.timer} accessible accessibilityLabel={R_.warmLeft(left)}>
            <Svg width={80} height={80} style={StyleSheet.absoluteFill}>
              <Circle cx={40} cy={40} r={R} stroke="rgba(255,255,255,0.1)" strokeWidth={6} fill="none" />
              <Circle cx={40} cy={40} r={R} stroke={EMBER} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={`${C * (left / SECS)} ${C}`} transform="rotate(-90 40 40)" />
            </Svg>
            <Txt size={22} font="head">{String(left)}</Txt>
          </View>
          <Press onPress={next} to={0.97} style={styles.next} accessibilityLabel={i >= WARMUP.length - 1 ? R_.warmStart : R_.nextBtn}>
            <Txt size={16} font="head" color="#000000">{i >= WARMUP.length - 1 ? R_.warmStart : R_.nextBtn}</Txt>
          </Press>
        </View>
      </View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: '#000000', paddingHorizontal: 20, justifyContent: 'space-between', zIndex: 900, elevation: 900 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  skip: { height: 38, paddingHorizontal: 16, borderRadius: 19, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  tick: { width: 26, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.15)' },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  timer: { width: 80, height: 80, alignItems: 'center', justifyContent: 'center' },
  next: { flex: 1, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: EMBER },
});
