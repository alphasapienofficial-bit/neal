// After "Let's set you up": a short full-screen moment while the app gets ready, with an ember progress bar
// that fills from left to right and a line that changes as it goes.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Portal } from './Portal';
import { Txt } from './Txt';
import { colors } from '../constants/theme';
import { content } from '../constants/content';

const EMBER = '#FF5B2E', MS = 2600;
const C = content.cal;

export function SetupLoader({ onDone }: { onDone: () => void }) {
  const { width } = useWindowDimensions();
  const p = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const [step, setStep] = useState(0);
  const barW = Math.min(width - 64, 360);
  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    Animated.timing(p, { toValue: 1, duration: MS, easing: Easing.bezier(0.45, 0.05, 0.25, 1), useNativeDriver: true }).start();
    // the clock, not the animation, decides when it ends, so it always finishes on time
    const ids = C.setupSteps.map((_, i) => setTimeout(() => setStep(i), (MS / C.setupSteps.length) * i));
    ids.push(setTimeout(() => Animated.timing(fade, { toValue: 0, duration: 260, useNativeDriver: true }).start(), MS + 80));
    ids.push(setTimeout(onDone, MS + 360));
    return () => ids.forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Portal>
      <Animated.View style={[StyleSheet.absoluteFill, styles.wrap, { opacity: fade }]} accessibilityRole="progressbar" accessibilityLabel={C.setupTitle}>
        <Svg width={width} height={420} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none">
          <Defs>
            <RadialGradient id="suGlow" gradientUnits="userSpaceOnUse" cx={width * 0.5} cy={-60} r={Math.max(width, 380)}>
              <Stop offset="0" stopColor={EMBER} stopOpacity={0.3} /><Stop offset="0.55" stopColor={EMBER} stopOpacity={0.06} /><Stop offset="1" stopColor={EMBER} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={width} height={420} fill="url(#suGlow)" />
        </Svg>
        <View style={{ width: barW, gap: 22 }}>
          <View style={{ gap: 8 }}>
            <Txt size={12} font="head" color={EMBER} spacing={0.24}>{C.setupEyebrow}</Txt>
            <Txt size={30} font="display" lh={1.12} spacing={-0.03}>{C.setupTitle}</Txt>
          </View>
          <View style={styles.track}>
            <Animated.View style={[styles.fill, { width: barW, transform: [{ translateX: p.interpolate({ inputRange: [0, 1], outputRange: [-barW, 0] }) }] }]} />
          </View>
          <Txt size={14.5} color={colors.muted}>{C.setupSteps[step]}</Txt>
        </View>
      </Animated.View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center', zIndex: 999, elevation: 999 },
  track: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: EMBER, boxShadow: `0px 0px 12px ${EMBER}` },
});
