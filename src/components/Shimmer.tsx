// A soft, slanted band of light that sweeps across a button end to end now and then.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

export function Shimmer({ id = 'shim', strength = 0.3, color = '#FFFFFF' }: { id?: string; strength?: number; color?: string }) {
  const x = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!w) return;
    x.setValue(0);
    const l = Animated.loop(Animated.sequence([
      Animated.timing(x, { toValue: 1, duration: 2200, easing: Easing.bezier(0.45, 0, 0.55, 1), useNativeDriver: true }),
      Animated.delay(900),
    ]), { resetBeforeIteration: true });
    l.start();
    return () => l.stop();
  }, [x, w]);
  const band = Math.max(80, w * 0.35);
  return (
    // the band starts fully off the left edge and leaves fully past the right one, slightly slanted
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w ? (
        <Animated.View style={{ position: 'absolute', top: -20, bottom: -20, width: band, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-band * 1.4, w + band * 0.4] }) }, { skewX: '-18deg' }] }}>
          <Svg width={band} height="100%">
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={color} stopOpacity={0} />
                <Stop offset="0.35" stopColor={color} stopOpacity={0.08} />
                <Stop offset="0.5" stopColor={color} stopOpacity={strength} />
                <Stop offset="0.65" stopColor={color} stopOpacity={0.08} />
                <Stop offset="1" stopColor={color} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width={band} height="100%" fill={`url(#${id})`} />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

