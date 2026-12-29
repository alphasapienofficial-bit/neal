// Rounds' drawing pieces: the moving figure, the four-part ring around it, the calorie bar and the slider.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { MOVES, pose, shapes } from './figure';
import { FIG } from './data';

export const EMBER = '#FF5B2E';

// The figure for an exercise, moving on its own clock; it holds still while paused.
export function Figure({ name, size, paused, color = '#FFFFFF' }: { name: string; size: number; paused?: boolean; color?: string }) {
  const [t, setT] = useState(0.2);
  const clock = useRef(0.2), prev = useRef(0);
  useEffect(() => {
    let raf = 0, alive = true;
    const frame = (ms: number) => {
      if (!alive) return;
      const dt = prev.current ? Math.min(0.05, (ms - prev.current) / 1000) : 0;
      prev.current = ms;
      if (!paused) { clock.current += dt; setT(clock.current); }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { alive = false; cancelAnimationFrame(raf); prev.current = 0; };
  }, [paused]);
  const list = useMemo(() => shapes(pose(MOVES[FIG[name] || name], t)), [name, t]);
  const h = size, w = (h * 120) / 170;
  return (
    <Svg width={w} height={h} viewBox="-60 0 120 170" style={{ overflow: 'visible' }}>
      {list.map((s, i) => {
        const c = s.load ? EMBER : color;
        return s.t === 'path'
          ? <Path key={i} d={s.d} stroke={c} strokeWidth={s.sw} strokeLinecap="round" strokeLinejoin="round" fill={s.fill ? c : 'none'} opacity={s.op} />
          : <Circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={c} opacity={s.op} />;
      })}
    </Svg>
  );
}

// Four thick rounded arcs, sized by each exercise's time; the done part of each fills in ember.
export function Ring({ size, t, done }: { size: number; t: number[]; done: number }) {
  const w = 22, rad = 188, C = 2 * Math.PI * rad, T = t.reduce((a, b) => a + b, 0);
  const sh = t.map((s) => Math.max(s, T * 0.06)), sum = sh.reduce((a, b) => a + b, 0), gap = 12;
  let at = 0;
  const arcs = sh.map((s) => { const a = (s / sum) * C, o = { from: at + gap / 2 + w / 2, len: a - gap - w }; at += a; return o; });
  let past = 0;
  return (
    <Svg width={size} height={size} viewBox="0 0 400 400" style={[StyleSheet.absoluteFill, { transform: [{ rotate: '-90deg' }] }]}>
      {arcs.map((o, i) => {
        const f = Math.max(0, Math.min(1, (done - past) / t[i])); past += t[i];
        return (
          <React.Fragment key={i}>
            <Circle cx={200} cy={200} r={rad} stroke="#2A2A2C" strokeWidth={w} strokeLinecap="round" fill="none" strokeDasharray={`${o.len} ${C * 2}`} strokeDashoffset={-o.from} />
            {f > 0 ? <Circle cx={200} cy={200} r={rad} stroke={EMBER} strokeWidth={w} strokeLinecap="round" fill="none" strokeDasharray={`${Math.max(0.01, f * o.len)} ${C * 2}`} strokeDashoffset={-o.from} opacity={Math.min(1, (f * t[i]) / 0.35)} /> : null}
          </React.Fragment>
        );
      })}
    </Svg>
  );
}

// A thin bar that fills in ember.
export function Bar({ frac, height = 10, track = '#333333' }: { frac: number; height?: number; track?: string }) {
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}>
      <View style={{ height: '100%', width: `${Math.max(0, Math.min(1, frac)) * 100}%`, borderRadius: height / 2, backgroundColor: EMBER }} />
    </View>
  );
}

// The calorie slider: an ember track with a white thumb.
export function Slider({ min, max, value, onChange, label, step = 1, onRelease }: { min: number; max: number; value: number; onChange: (v: number) => void; label: string; step?: number; onRelease?: (v: number) => void }) {
  const [w, setW] = useState(0);
  const wRef = useRef(0), cb = useRef(onChange), done = useRef(onRelease), range = useRef([min, max, step]), last = useRef(value);
  cb.current = onChange; done.current = onRelease; range.current = [min, max, step];
  // only reports a value when it changes by a step, so a drag doesn't flood the app with updates
  const set = (x: number) => {
    const [a, b, st] = range.current, f = Math.max(0, Math.min(1, x / Math.max(1, wRef.current)));
    const v = Math.max(a, Math.min(b, Math.round((a + f * (b - a)) / st) * st));
    if (v !== last.current) { last.current = v; cb.current(v); }
  };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => set(e.nativeEvent.locationX),
    onPanResponderMove: (e) => set(e.nativeEvent.locationX),
    onPanResponderRelease: () => done.current?.(last.current),
    onPanResponderTerminate: () => done.current?.(last.current),
  })).current;
  last.current = value;
  const f = max > min ? (value - min) / (max - min) : 0;
  return (
    <View
      style={{ height: 44, justifyContent: 'center' }}
      onLayout={(e) => { wRef.current = e.nativeEvent.layout.width; setW(e.nativeEvent.layout.width); }}
      accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min, max, now: value }}
      onAccessibilityAction={(e) => { const v = Math.max(min, Math.min(max, value + (e.nativeEvent.actionName === 'increment' ? step : -step))); onChange(v); onRelease?.(v); }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      {...pan.panHandlers}
    >
      <View pointerEvents="none" style={{ height: 8, borderRadius: 4, backgroundColor: '#2A2A2C', overflow: 'hidden' }}>
        <View style={{ width: `${f * 100}%`, height: '100%', backgroundColor: EMBER }} />
      </View>
      {w ? <View pointerEvents="none" style={{ position: 'absolute', left: f * w - 14, width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFFFFF' }} /> : null}
    </View>
  );
}
