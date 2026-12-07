// The loader shown while a screen opens: a spinning violet ring and a short quote under it.
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { content } from '../constants/content';
import { colors, th } from '../constants/theme';
import { Txt } from './Txt';

const SIZE = 64, R = 26, LEN = 2 * Math.PI * R;

export function Loader({ onDone, ms = 850 }: { onDone: () => void; ms?: number }) {
  const spin = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const quote = useMemo(() => content.quotes[Math.floor(Math.random() * content.quotes.length)], []);
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    Animated.sequence([
      Animated.timing(fade, { toValue: 1, duration: 140, useNativeDriver: true }),
      Animated.delay(ms),
      Animated.timing(fade, { toValue: 0, duration: 220, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(({ finished }) => { loop.stop(); if (finished) onDone(); });
    return () => loop.stop();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Animated.View style={[styles.wrap, { opacity: fade }]} pointerEvents="auto">
      <Animated.View style={{ transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
        <Svg width={SIZE} height={SIZE}>
          <Defs>
            <LinearGradient id="ld" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={th('#E4DCFF')} />
              <Stop offset="0.5" stopColor={th('#A58BFF')} />
              <Stop offset="1" stopColor={th('#6A4CF0')} />
            </LinearGradient>
          </Defs>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={th('rgba(165,139,255,0.15)')} strokeWidth={5} fill="none" />
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke="url(#ld)" strokeWidth={5} fill="none" strokeLinecap="round" strokeDasharray={`${LEN * 0.32} ${LEN}`} />
        </Svg>
      </Animated.View>
      <View style={styles.quote}>
        <Txt size={20} font="head" lh={1.35} center>{`“${quote.q}”`}</Txt>
        <Txt size={12.5} font="semibold" spacing={0.1} color={colors.accentSoft} center>{quote.by.toUpperCase()}</Txt>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 28, paddingHorizontal: 36, backgroundColor: colors.bg, zIndex: 100, elevation: 100 },
  quote: { gap: 10, maxWidth: 420 },
});
