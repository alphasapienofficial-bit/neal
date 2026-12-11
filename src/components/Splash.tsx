import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { Glow } from './Grad';
import { FLAME } from './Icon';
import { Txt } from './Txt';

const WORD = 'REVYBE'.split('');

// On a violet gradient: the flame rises and glows, a ring pulses out, the name appears letter by letter,
// the one-liner fades up, then it all fades away.
export function Splash({ onDone }: { onDone: () => void }) {
  const rise = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;
  const out = useRef(new Animated.Value(1)).current;
  const flick = useRef(new Animated.Value(0)).current;
  const letters = useRef(WORD.map(() => new Animated.Value(0))).current;
  const tag = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((quiet) => {
      if (!alive) return;
      if (quiet) {
        rise.setValue(1);
        letters.forEach((l) => l.setValue(1));
        tag.setValue(1);
        Animated.timing(out, { toValue: 0, delay: 300, duration: 250, useNativeDriver: true }).start(onDone);
        return;
      }
      Animated.loop(Animated.sequence([
        Animated.timing(flick, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(flick, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])).start();
      Animated.parallel([
        Animated.timing(rise, { toValue: 1, duration: 750, easing: Easing.bezier(0.2, 0.9, 0.25, 1.15), useNativeDriver: true }),
        Animated.timing(ring, { toValue: 1, delay: 450, duration: 1300, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        Animated.stagger(70, letters.map((l) => Animated.timing(l, { toValue: 1, delay: 550, duration: 450, easing: Easing.out(Easing.ease), useNativeDriver: true }))),
        Animated.timing(tag, { toValue: 1, delay: 1050, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start();
      Animated.timing(out, { toValue: 0, delay: 2200, duration: 420, useNativeDriver: true }).start(onDone);
    });
    return () => { alive = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.wrap, { opacity: out }]}>
      <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id="bg" x1="0.2" y1="0" x2="0.8" y2="1">
            <Stop offset="0" stopColor="#5B21B6" />
            <Stop offset="0.5" stopColor="#2E1065" />
            <Stop offset="1" stopColor="#0B0414" />
          </LinearGradient>
          <RadialGradient id="bgGlow" cx="50%" cy="42%" r="45%">
            <Stop offset="0" stopColor="#A855F7" stopOpacity="0.45" />
            <Stop offset="1" stopColor="#A855F7" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100" height="100" fill="url(#bg)" />
        <Rect width="100" height="100" fill="url(#bgGlow)" />
      </Svg>
      <View style={styles.mark}>
        <Animated.View style={[styles.glow, { opacity: rise.interpolate({ inputRange: [0, 1], outputRange: [0, 0.9] }), transform: [{ scale: rise.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] }]}>
          <Glow spots={[{ x: 50, y: 50, r: 50, color: '#F7F7F7', a: 0.55 }]} />
        </Animated.View>
        <Animated.View style={[styles.ring, { opacity: ring.interpolate({ inputRange: [0, 0.05, 1], outputRange: [0, 0.9, 0] }), transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.9] }) }] }]} />
        <Animated.View style={{ opacity: rise, transform: [
          { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) },
          { scale: rise.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
          { scaleX: flick.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) },
          { scaleY: flick.interpolate({ inputRange: [0, 1], outputRange: [1, 0.97] }) },
        ] }}>
          <Svg width={78} height={78} viewBox="0 0 24 24">
            <Defs>
              <LinearGradient id="sf" x1="0" y1="0" x2="0.6" y2="1">
                <Stop offset="0" stopColor={'#FFFFFF'} />
                <Stop offset="0.5" stopColor={'#F3F3F3'} />
                <Stop offset="1" stopColor={'#DFDFDF'} />
              </LinearGradient>
            </Defs>
            <Path d={FLAME} fill="url(#sf)" />
          </Svg>
        </Animated.View>
      </View>
      <View style={styles.word}>
        {WORD.map((ch, i) => (
          <Animated.View key={i} style={{ opacity: letters[i], transform: [{ translateY: letters[i].interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}>
            <Txt size={26} font="display" spacing={0.2} color="#FFFFFF">{ch}</Txt>
          </Animated.View>
        ))}
      </View>
      <Animated.View style={{ opacity: tag, transform: [{ translateY: tag.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>
        <Txt size={15} color="rgba(237,233,254,0.85)" center>{content.splashLine}</Txt>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: '#2E1065', alignItems: 'center', justifyContent: 'center', gap: 22, paddingHorizontal: 32, zIndex: 100, elevation: 100 },
  mark: { width: 96, height: 96, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: 200, height: 200 },
  ring: { position: 'absolute', width: 104, height: 104, borderRadius: 52, borderWidth: 1.5, borderColor: 'rgba(254,254,254,0.25)' },
  word: { flexDirection: 'row', gap: 2 },
});
