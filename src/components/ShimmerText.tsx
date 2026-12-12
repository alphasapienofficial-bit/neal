// Text with a slow shimmer: a wave of `color` sweeps across the words, which are white otherwise.
// It wraps over several lines. The colour runs on Animated values, so the text is not redrawn each frame.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, TextStyle, View } from 'react-native';
import { font as fonts } from '../constants/theme';
import { typeFor } from '../helpers/type';

type Props = { text: string; color: string; size?: number; font?: keyof typeof fonts; lh?: number; center?: boolean; ms?: number };

export function ShimmerText({ text, color, size = 24, font = 'head', lh = 1.3, center, ms = 2400 }: Props) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const l = Animated.loop(Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: false }));
    l.start();
    return () => l.stop();
  }, [v, ms]);
  // the same type scale as Txt
  const t = typeFor(size, font, text);
  const base: TextStyle = { fontFamily: t.family, fontSize: t.fs, lineHeight: Math.round(t.fs * lh), includeFontPadding: false, letterSpacing: t.track * t.fs };
  const words = text.split(' '), n = words.length;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: center ? 'center' : 'flex-start' }} accessible accessibilityRole="text" accessibilityLabel={text}>
      {words.map((w, i) => {
        const s = 0.15 + ((i + 0.5) / n) * 0.7; // where the wave peaks on this word
        const col = v.interpolate({ inputRange: [0, Math.max(0.001, s - 0.2), s, Math.min(0.999, s + 0.2), 1], outputRange: ['#FFFFFF', '#FFFFFF', color, '#FFFFFF', '#FFFFFF'] });
        return <Animated.Text key={i} maxFontSizeMultiplier={1.3} style={[base, { color: col }]}>{w + (i < n - 1 ? ' ' : '')}</Animated.Text>;
      })}
    </View>
  );
}
