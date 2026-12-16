// "Unlock Pro" for free users, just above the bottom nav: a gold chip with a crown, a shimmer that sweeps
// across it and an arrow that nudges right every few seconds.
import { ChevronRight, Crown } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { content } from '../constants/content';
import { Grad } from './Grad';
import { Press } from './Press';
import { Shimmer } from './Shimmer';
import { Txt } from './Txt';

const GOLD = ['#FDE68A', '#F5C04A', '#C98A1E'];
const INK = '#2A1A02';
export const PRO_CHIP_H = 44;

export function ProChip({ bottom, onPress }: { bottom: number; onPress: () => void }) {
  const nudge = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const l = Animated.loop(Animated.sequence([
      Animated.delay(1800),
      Animated.timing(nudge, { toValue: 1, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(nudge, { toValue: 0, duration: 220, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(nudge, { toValue: 1, duration: 200, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(nudge, { toValue: 0, duration: 260, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    l.start();
    return () => l.stop();
  }, [nudge]);
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom }]}>
      <Press onPress={onPress} buzz to={0.95} style={styles.chip} accessibilityLabel={content.pro.chip}>
        <Grad radius={99} stops={GOLD} x1={0} y1={0} x2={1} y2={1} />
        <Shimmer id="proShim" strength={0.55} />
        <View style={styles.crown}><Crown size={14} color={INK} strokeWidth={2.4} /></View>
        <Txt size={14} font="bold" color={INK}>{content.pro.chip}</Txt>
        <Animated.View style={[styles.go, { transform: [{ translateX: nudge.interpolate({ inputRange: [0, 1], outputRange: [0, 5] }) }] }]}>
          <ChevronRight size={15} color="#FDE68A" strokeWidth={3} />
        </Animated.View>
      </Press>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 21, elevation: 21 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, height: PRO_CHIP_H, paddingLeft: 6, paddingRight: 6, borderRadius: 99, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,240,200,0.6)', boxShadow: '0px 10px 26px -10px rgba(245,192,74,0.7)' },
  crown: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.35)' },
  go: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: INK, marginLeft: 4 },
});
