// A thick spinning ring in the violet button gradient, for the short loading screens between views.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { BTN_VIOLET } from './Button';

export function Spinner({ size = 64, thick = 8, stops = BTN_VIOLET, track = 'rgba(124,58,237,0.18)' }: { size?: number; thick?: number; stops?: readonly string[]; track?: string }) {
  const spin = useRef(new Animated.Value(0)).current;
  const id = useRef(`spin${Math.random().toString(36).slice(2, 7)}`).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [spin]);
  const r = (size - thick) / 2, c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size }}>
      {/* the faint full track */}
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={thick} fill="none" />
      </Svg>
      {/* the gradient arc, three quarters round, spinning */}
      <Animated.View style={{ position: 'absolute', width: size, height: size, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
        <Svg width={size} height={size}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              {stops.map((col, i) => <Stop key={i} offset={i / Math.max(1, stops.length - 1)} stopColor={col} />)}
            </LinearGradient>
          </Defs>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={`url(#${id})`} strokeWidth={thick} strokeLinecap="round" fill="none" strokeDasharray={`${c * 0.72} ${c}`} />
        </Svg>
      </Animated.View>
    </View>
  );
}
