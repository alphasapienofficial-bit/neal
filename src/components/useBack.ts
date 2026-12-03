import { useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

// Android back button. The most recently mounted handler runs first; return to stop there.
export function useBack(fn: () => void, on = true) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!on) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      ref.current();
      return true;
    });
    return () => sub.remove();
  }, [on]);
}
