// A full-screen loader: black, with an ember ring that spins around a softly breathing glow.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Portal } from './Portal';
import { Txt } from './Txt';
import { colors } from '../constants/theme';

const EMBER = '#FF5B2E';
const S = 96, R = 40, C = 2 * Math.PI * R;

export function Loader({ label }: { label?: string }) {
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    const a = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: true }));
    const b = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    a.start(); b.start();
    return () => { a.stop(); b.stop(); };
  }, [spin, pulse, fade]);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Portal>
      <Animated.View style={[StyleSheet.absoluteFill, styles.wrap, { opacity: fade }]} accessibilityRole="progressbar" accessibilityLabel={label || 'Loading'}>
        <View style={{ width: S * 2, height: S * 2, alignItems: 'center', justifyContent: 'center' }}>
          {/* the glow */}
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.05] }) }] }]}>
            <Svg width={S * 2} height={S * 2}>
              <Defs><RadialGradient id="ldGlow" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={EMBER} stopOpacity="0.45" /><Stop offset="0.55" stopColor={EMBER} stopOpacity="0.12" /><Stop offset="1" stopColor={EMBER} stopOpacity="0" /></RadialGradient></Defs>
              <Rect x={0} y={0} width={S * 2} height={S * 2} fill="url(#ldGlow)" />
            </Svg>
          </Animated.View>
          {/* the track and the spinning arc */}
          <Svg width={S} height={S} style={{ position: 'absolute' }}>
            <Circle cx={S / 2} cy={S / 2} r={R} stroke="rgba(255,255,255,0.08)" strokeWidth={6} fill="none" />
          </Svg>
          <Animated.View style={{ position: 'absolute', width: S, height: S, transform: [{ rotate }] }}>
            <Svg width={S} height={S}>
              <Defs><LinearGradient id="ldArc" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFB08F" /><Stop offset="1" stopColor={EMBER} /></LinearGradient></Defs>
              <Circle cx={S / 2} cy={S / 2} r={R} stroke="url(#ldArc)" strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={`${C * 0.28} ${C}`} />
            </Svg>
          </Animated.View>
          {/* the centre dot */}
          <Animated.View style={[styles.dot, { transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }]} />
        </View>
        {label ? <Txt size={13} font="semibold" color={colors.muted} spacing={0.1}>{label}</Txt> : null}
      </Animated.View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center', gap: 4, zIndex: 999, elevation: 999 },
  dot: { position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: EMBER, boxShadow: `0px 0px 18px ${EMBER}` },
});
