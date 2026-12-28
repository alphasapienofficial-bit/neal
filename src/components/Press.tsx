import React, { createContext, useRef } from 'react';
import { Animated, Easing, Pressable, PressableProps, StyleProp, Vibration, ViewStyle } from 'react-native';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const spring = Easing.bezier(0.3, 1.6, 0.5, 1);

type Props = Omit<PressableProps, 'style'> & { to?: number; style?: StyleProp<ViewStyle>; buzz?: boolean; instant?: boolean };

// Text inside a button reads this to set its label in Unbounded (see helpers/type).
export const InPress = createContext(false);

// A button that dips a little under the finger.
// instant: acts the moment the finger lands, so a scroll view or a moving layout can't swallow the tap.
export function Press({ to = 0.96, style, buzz, instant, onPress, onPressIn, onPressOut, children, ...rest }: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const go = (toValue: number) => Animated.timing(scale, { toValue, duration: 150, easing: spring, useNativeDriver: true }).start();
  return (
    <AnimatedPressable
      accessibilityRole="button"
      onPressIn={(e) => {
        go(to);
        onPressIn?.(e);
        if (instant) { if (buzz) Vibration.vibrate(12); onPress?.(e); }
      }}
      onPressOut={(e) => { go(1); onPressOut?.(e); }}
      onPress={(e) => {
        if (instant) return;
        if (buzz) Vibration.vibrate(12);
        onPress?.(e);
      }}
      style={[style, { transform: [{ scale }] }]}
      {...rest}
    >
      {typeof children === 'function' ? children : <InPress.Provider value>{children}</InPress.Provider>}
    </AnimatedPressable>
  );
}
