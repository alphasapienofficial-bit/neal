// A simple horizontal slider: drag the knob or tap the track. Snaps to `step`.
import React, { useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';

type Props = { value: number; min: number; max: number; step: number; onChange: (v: number) => void; onDrag?: (on: boolean) => void; tint?: string; label?: string };

export function Slider({ value, min, max, step, onChange, onDrag, tint = '#F5F5F7', label }: Props) {
  const [w, setW] = useState(0);
  const cb = useRef({ onChange, onDrag, w, start: 0 });
  cb.current.onChange = onChange; cb.current.onDrag = onDrag; cb.current.w = w;
  const at = (x: number) => {
    const W = cb.current.w || 1, p = Math.max(0, Math.min(1, x / W));
    return Math.round((min + p * (max - min)) / step) * step;
  };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { cb.current.start = e.nativeEvent.locationX; cb.current.onDrag?.(true); cb.current.onChange(at(cb.current.start)); },
    onPanResponderMove: (_, g) => cb.current.onChange(at(cb.current.start + g.dx)),
    onPanResponderRelease: () => cb.current.onDrag?.(false),
    onPanResponderTerminate: () => cb.current.onDrag?.(false),
  })).current;
  const p = (value - min) / (max - min || 1);
  return (
    <View style={styles.wrap} onLayout={(e) => setW(e.nativeEvent.layout.width)} {...pan.panHandlers}
      accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onChange(Math.max(min, Math.min(max, value + (e.nativeEvent.actionName === 'increment' ? step : -step))))}>
      <View pointerEvents="none" style={styles.track}>
        <View style={[styles.fill, { width: `${p * 100}%`, backgroundColor: tint }]} />
      </View>
      <View pointerEvents="none" style={[styles.knob, { left: Math.max(0, p * w - 14) }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 40, justifyContent: 'center' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.1)' },
  fill: { height: 8, borderRadius: 4 },
  knob: { position: 'absolute', width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFFFFF', boxShadow: '0px 4px 12px rgba(0,0,0,0.6)' },
});
