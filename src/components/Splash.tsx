import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { colors, th } from '../constants/theme';
import { Glow } from './Grad';
import { FLAME } from './Icon';
import { Txt } from './Txt';

const WORD = 'REVYBE'.split('');

// The flame rises and glows, a ring pulses out, the name appears letter by letter, then it fades.
export function Splash({ onDone }: { onDone: () => void }) {
  const rise = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;
  const out = useRef(new Animated.Value(1)).current;
  const flick = useRef(new Animated.Value(0)).current;
  const letters = useRef(WORD.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((quiet) => {
      if (!alive) return;
      if (quiet) {
        rise.setValue(1);
        letters.forEach((l) => l.setValue(1));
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
      ]).start();
      Animated.timing(out, { toValue: 0, delay: 1700, duration: 420, useNativeDriver: true }).start(onDone);
    });
    return () => { alive = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.wrap, { opacity: out }]}>
      <View style={styles.mark}>
        <Animated.View style={[styles.glow, { opacity: rise.interpolate({ inputRange: [0, 1], outputRange: [0, 0.9] }), transform: [{ scale: rise.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] }]}>
          <Glow spots={[{ x: 50, y: 50, r: 50, color: th('#9D8CFF'), a: 0.55 }]} />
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
                <Stop offset="0" stopColor={th('#E4DCFF')} />
                <Stop offset="0.5" stopColor={th('#9D7BFF')} />
                <Stop offset="1" stopColor={th('#5B3FE0')} />
              </LinearGradient>
            </Defs>
            <Path d={FLAME} fill="url(#sf)" />
          </Svg>
        </Animated.View>
      </View>
      <View style={styles.word}>
        {WORD.map((ch, i) => (
          <Animated.View key={i} style={{ opacity: letters[i], transform: [{ translateY: letters[i].interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}>
            <Txt size={21} font="display" spacing={0.2} color={th('#ECECF1')}>{ch}</Txt>
          </Animated.View>
        ))}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', gap: 24, zIndex: 100, elevation: 100 },
  mark: { width: 96, height: 96, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: 200, height: 200 },
  ring: { position: 'absolute', width: 104, height: 104, borderRadius: 52, borderWidth: 1.5, borderColor: th('rgba(183,170,255,0.55)') },
  word: { flexDirection: 'row', gap: 2 },
});
