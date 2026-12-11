// Screens come in with each block rising and fading in just after the one before. Wrap a screen's content in
// <Stagger>; it replays whenever the app moves to another screen (EnterCtx changes).
import React, { createContext, useContext, useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

export const EnterCtx = createContext(0);

export function Stagger({ children, step = 45 }: { children: React.ReactNode; step?: number }) {
  const n = useContext(EnterCtx);
  const kids = React.Children.toArray(children);
  const vals = useRef<Animated.Value[]>([]).current;
  while (vals.length < kids.length) vals.push(new Animated.Value(1));
  useEffect(() => {
    if (!n) return;
    const list = vals.slice(0, kids.length);
    list.forEach((v) => v.setValue(0));
    Animated.stagger(step, list.map((v) => Animated.timing(v, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }))).start();
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {kids.map((c, i) => (
        <Animated.View key={(c as { key?: string }).key ?? i} style={{ opacity: vals[i], transform: [{ translateY: vals[i].interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
          {c}
        </Animated.View>
      ))}
    </>
  );
}
