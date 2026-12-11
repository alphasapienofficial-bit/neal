// The launch screen: on black, a violet flame lights up and flickers like real fire, with embers rising
// and a soft glow pulsing behind it. Then REVYBE appears letter by letter, the one-liner fades up, and it
// all fades away.
import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Circle, Stop } from 'react-native-svg';
import { content } from '../constants/content';
import { FLAME } from './Icon';
import { Txt } from './Txt';

const WORD = 'REVYBE'.split('');
const EMBERS = [{ x: -18, d: 0 }, { x: 14, d: 260 }, { x: -6, d: 520 }, { x: 22, d: 780 }, { x: -24, d: 1040 }, { x: 4, d: 1300 }];

const loop = (v: Animated.Value, ms: number, delay = 0) => Animated.loop(Animated.sequence([
  Animated.timing(v, { toValue: 1, duration: ms, delay, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
  Animated.timing(v, { toValue: 0, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
]));

function Flame({ id, stops, size }: { id: string; stops: string[]; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id={id} x1="0.3" y1="0" x2="0.6" y2="1">
          {stops.map((c, i) => <Stop key={i} offset={i / (stops.length - 1)} stopColor={c} />)}
        </LinearGradient>
      </Defs>
      <Path d={FLAME} fill={`url(#${id})`} />
    </Svg>
  );
}

export function Splash({ onDone }: { onDone: () => void }) {
  const lit = useRef(new Animated.Value(0)).current;
  const a = useRef(new Animated.Value(0)).current;
  const b = useRef(new Animated.Value(0)).current;
  const c = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const embers = useRef(EMBERS.map(() => new Animated.Value(0))).current;
  const letters = useRef(WORD.map(() => new Animated.Value(0))).current;
  const tag = useRef(new Animated.Value(0)).current;
  const out = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((quiet) => {
      if (!alive) return;
      if (quiet) {
        lit.setValue(1); letters.forEach((l) => l.setValue(1)); tag.setValue(1);
        Animated.timing(out, { toValue: 0, delay: 500, duration: 250, useNativeDriver: true }).start(onDone);
        return;
      }
      loop(a, 260).start(); loop(b, 340, 80).start(); loop(c, 200, 40).start(); loop(glow, 700).start();
      embers.forEach((e, i) => Animated.loop(Animated.timing(e, { toValue: 1, duration: 1300, delay: EMBERS[i].d, easing: Easing.out(Easing.quad), useNativeDriver: true })).start());
      Animated.parallel([
        Animated.timing(lit, { toValue: 1, duration: 650, easing: Easing.bezier(0.2, 0.9, 0.25, 1.15), useNativeDriver: true }),
        Animated.stagger(70, letters.map((l) => Animated.timing(l, { toValue: 1, delay: 750, duration: 420, easing: Easing.out(Easing.ease), useNativeDriver: true }))),
        Animated.timing(tag, { toValue: 1, delay: 1300, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start();
      Animated.timing(out, { toValue: 0, delay: 2500, duration: 420, useNativeDriver: true }).start(onDone);
    });
    return () => { alive = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const flick = (v: Animated.Value, sx: number, sy: number, rot: number) => ({ transform: [
    { scaleX: v.interpolate({ inputRange: [0, 1], outputRange: [1, sx] }) },
    { scaleY: v.interpolate({ inputRange: [0, 1], outputRange: [1, sy] }) },
    { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${rot}deg`] }) },
  ] });

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.wrap, { opacity: out }]}>
      <Animated.View style={[styles.fire, { opacity: lit, transform: [{ scale: lit.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }, { translateY: lit.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]}>
        {/* glow */}
        <Animated.View style={[styles.glow, { opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0.9] }), transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.08] }) }] }]}>
          <Svg width={220} height={220}>
            <Defs>
              <RadialGradient id="g" cx="50%" cy="55%" r="50%">
                <Stop offset="0" stopColor="#A855F7" stopOpacity="0.55" />
                <Stop offset="0.5" stopColor="#7C3AED" stopOpacity="0.18" />
                <Stop offset="1" stopColor="#7C3AED" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Circle cx={110} cy={110} r={110} fill="url(#g)" />
          </Svg>
        </Animated.View>
        {/* embers */}
        {embers.map((e, i) => (
          <Animated.View key={i} style={[styles.ember, { left: 60 + EMBERS[i].x, opacity: e.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }), transform: [{ translateY: e.interpolate({ inputRange: [0, 1], outputRange: [0, -90] }) }, { translateX: e.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, i % 2 ? 6 : -6, 0] }) }] }]} />
        ))}
        {/* three flames, each flickering on its own */}
        <Animated.View style={[styles.layer, flick(b, 1.08, 0.94, -2)]}><Flame id="f1" size={120} stops={['#C084FC', '#7C3AED', '#4C1D95']} /></Animated.View>
        <Animated.View style={[styles.layer, { top: 22 }, flick(a, 0.92, 1.08, 3)]}><Flame id="f2" size={84} stops={['#E9D5FF', '#A855F7', '#6D28D9']} /></Animated.View>
        <Animated.View style={[styles.layer, { top: 50 }, flick(c, 1.1, 0.9, -4)]}><Flame id="f3" size={46} stops={['#FFFFFF', '#F3E8FF', '#C084FC']} /></Animated.View>
      </Animated.View>
      <View style={styles.word}>
        {WORD.map((ch, i) => (
          <Animated.View key={i} style={{ opacity: letters[i], transform: [{ translateY: letters[i].interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>
            <Txt size={26} font="display" spacing={0.22} color="#FFFFFF">{ch}</Txt>
          </Animated.View>
        ))}
      </View>
      <Animated.View style={{ opacity: tag, transform: [{ translateY: tag.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>
        <Txt size={14.5} color="rgba(255,255,255,0.6)" center>{content.splashLine}</Txt>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center', gap: 18, paddingHorizontal: 32, zIndex: 100, elevation: 100 },
  fire: { width: 120, height: 130, alignItems: 'center' },
  glow: { position: 'absolute', top: -50, left: -50 },
  layer: { position: 'absolute', top: 0, alignItems: 'center' },
  ember: { position: 'absolute', top: 70, width: 5, height: 5, borderRadius: 3, backgroundColor: '#D8B4FE' },
  word: { flexDirection: 'row', gap: 2, marginTop: 6 },
});
