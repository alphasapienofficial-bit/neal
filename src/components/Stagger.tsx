// Screens fade in as a whole when the app moves to them. Wrap a screen's content in <Stagger>; it replays
// whenever the screen changes (EnterCtx). One animated value per screen, so it stays smooth.
import React, { createContext, useContext, useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

export const EnterCtx = createContext(0);

export function Stagger({ children }: { children: React.ReactNode }) {
  const n = useContext(EnterCtx);
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!n) return;
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 240, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [n, v]);
  // each block keeps its place in the screen's layout; they all share the one fade
  return <>{React.Children.toArray(children).map((c, i) => <Animated.View key={(c as { key?: string }).key ?? i} style={{ opacity: v }}>{c}</Animated.View>)}</>;
}
