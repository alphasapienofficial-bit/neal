import React, { useRef } from 'react';
import { Animated, Easing, Pressable, PressableProps, StyleProp, Vibration, ViewStyle } from 'react-native';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const spring = Easing.bezier(0.3, 1.6, 0.5, 1);

type Props = Omit<PressableProps, 'style'> & { to?: number; style?: StyleProp<ViewStyle>; buzz?: boolean };

// A button that dips a little under the finger.
export function Press({ to = 0.96, style, buzz, onPress, ...rest }: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const go = (toValue: number) => Animated.timing(scale, { toValue, duration: 150, easing: spring, useNativeDriver: true }).start();
  return (
    <AnimatedPressable
      accessibilityRole="button"
      onPressIn={() => go(to)}
      onPressOut={() => go(1)}
      onPress={(e) => {
        if (buzz) Vibration.vibrate(12);
        onPress?.(e);
      }}
      style={[style, { transform: [{ scale }] }]}
      {...rest}
    />
  );
}
