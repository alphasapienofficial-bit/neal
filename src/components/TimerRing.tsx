// The timer face shared by Meditate and Pomodoro: a slowly turning halo, a thin gradient ring that empties
// as time runs, and the time in the middle. Only the colours differ between them.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Stop } from 'react-native-svg';
import { colors } from '../constants/theme';
import { Txt } from './Txt';

export type RingTheme = { id: string; ring: readonly [string, string, string]; haloA: string; haloB: string; face: string };

export const RING_CALM: RingTheme = { id: 'calm', ring: ['#E0E7FF', '#818CF8', '#A855F7'], haloA: '#818CF8', haloB: '#C084FC', face: '#07060D' };
export const RING_FOCUS: RingTheme = { id: 'focus', ring: ['#FECACA', '#F87171', '#DC2626'], haloA: '#F87171', haloB: '#FB923C', face: '#0D0606' };
export const RING_BREAK: RingTheme = { id: 'brk', ring: ['#D1FAE5', '#6EE7B7', '#10B981'], haloA: '#6EE7B7', haloB: '#2DD4BF', face: '#050D0A' };

type Props = { frac: number; time: string; sub?: string; top?: React.ReactNode; running: boolean; theme: RingTheme };

const R = 112, C = 2 * Math.PI * R;

export function TimerRing({ frac, time, sub, top, running, theme }: Props) {
  const spin = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const l = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 24000, easing: Easing.linear, useNativeDriver: true }));
    l.start();
    return () => l.stop();
  }, [spin]);
  useEffect(() => {
    if (!running) { glow.stopAnimation(); Animated.timing(glow, { toValue: 0, duration: 500, useNativeDriver: true }).start(); return; }
    const l = Animated.loop(Animated.sequence([
      Animated.timing(glow, { toValue: 1, duration: 3000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(glow, { toValue: 0, duration: 3000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    l.start();
    return () => l.stop();
  }, [running, glow]);
  const f = Math.max(0, Math.min(1, frac));
  const k = theme.id;
  return (
    <View style={styles.stage}>
      <Animated.View pointerEvents="none" style={[styles.halo, { opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.75] }), transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
        <Svg width={300} height={300}>
          <Defs>
            <RadialGradient id={`${k}hA`} cx="30%" cy="30%" r="55%">
              <Stop offset="0" stopColor={theme.haloA} stopOpacity="0.55" />
              <Stop offset="1" stopColor={theme.haloA} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id={`${k}hB`} cx="72%" cy="70%" r="55%">
              <Stop offset="0" stopColor={theme.haloB} stopOpacity="0.45" />
              <Stop offset="1" stopColor={theme.haloB} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={150} cy={150} r={150} fill={`url(#${k}hA)`} />
          <Circle cx={150} cy={150} r={150} fill={`url(#${k}hB)`} />
        </Svg>
      </Animated.View>
      <Svg width={260} height={260}>
        <Defs>
          <LinearGradient id={`${k}ring`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={theme.ring[0]} />
            <Stop offset="0.5" stopColor={theme.ring[1]} />
            <Stop offset="1" stopColor={theme.ring[2]} />
          </LinearGradient>
        </Defs>
        <Circle cx={130} cy={130} r={R + 8} fill={theme.face} />
        <Circle cx={130} cy={130} r={R} stroke="rgba(255,255,255,0.07)" strokeWidth={8} fill="none" />
        <Circle cx={130} cy={130} r={R} stroke={`url(#${k}ring)`} strokeWidth={8} fill="none" strokeLinecap="round" strokeDasharray={`${f * C} ${C}`} transform="rotate(-90 130 130)" />
      </Svg>
      <View style={styles.mid} pointerEvents="none">
        {top}
        <Txt size={46} font="display" spacing={-0.03} color="#FFFFFF">{time}</Txt>
        {sub ? <Txt size={13} color={colors.muted} center numberOfLines={2} style={{ maxWidth: 170 }}>{sub}</Txt> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { height: 300, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: 300, height: 300 },
  mid: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
