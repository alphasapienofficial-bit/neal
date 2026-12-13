// A list whose rows can be reordered: hold a row until it lifts, then drag it up or down; the other rows
// slide out of its way, and letting go drops it there. Rows must all be `rowH` tall (including the gap).
import React, { ReactNode, useRef, useState } from 'react';
import { Animated, PanResponder, Vibration, View } from 'react-native';

type Props<T> = {
  items: T[];
  keyOf: (x: T) => string;
  rowH: number;
  // draw a row; call `lift` from the row's long press to start dragging it
  renderRow: (x: T, s: { lift: () => void; lifted: boolean; drop: () => void }) => ReactNode;
  onReorder: (from: number, to: number) => void;
  onDrag?: (dragging: boolean) => void; // e.g. to stop the sheet scrolling while a row is held
};

export function DragList<T>({ items, keyOf, rowH, renderRow, onReorder, onDrag }: Props<T>) {
  const [active, setActive] = useState(-1);
  const activeRef = useRef(-1), targetRef = useRef(-1), moved = useRef(false);
  const dy = useRef(new Animated.Value(0)).current;
  const shifts = useRef<Record<string, Animated.Value>>({});
  const shiftOf = (k: string) => (shifts.current[k] ||= new Animated.Value(0));
  const itemsRef = useRef(items);
  itemsRef.current = items;
  // the latest callbacks, for the touch handler made once
  const cb = useRef({ onReorder, onDrag });
  cb.current = { onReorder, onDrag };

  // slide the rows between where the held row started and where it is now out of its way
  const layout = (target: number) => {
    const a = activeRef.current;
    itemsRef.current.forEach((x, i) => {
      if (i === a) return;
      const to = a < i && i <= target ? -rowH : target <= i && i < a ? rowH : 0;
      Animated.spring(shiftOf(keyOf(x)), { toValue: to, useNativeDriver: true, speed: 20, bounciness: 4 }).start();
    });
  };
  const reset = () => {
    activeRef.current = -1; targetRef.current = -1; moved.current = false;
    dy.setValue(0);
    Object.values(shifts.current).forEach((v) => v.setValue(0));
    setActive(-1);
    cb.current.onDrag?.(false);
  };
  const lift = (i: number) => {
    activeRef.current = i; targetRef.current = i; moved.current = false;
    dy.setValue(0);
    setActive(i);
    cb.current.onDrag?.(true);
    Vibration.vibrate(25);
  };
  const drop = () => {
    const from = activeRef.current, to = targetRef.current;
    if (from < 0) return;
    Animated.spring(dy, { toValue: (to - from) * rowH, useNativeDriver: true, speed: 24, bounciness: 2 }).start(() => {
      if (to !== from) cb.current.onReorder(from, to);
      reset();
    });
  };

  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponderCapture: () => activeRef.current >= 0,
    onMoveShouldSetPanResponderCapture: () => activeRef.current >= 0,
    onPanResponderTerminationRequest: () => false,
    // the held row's own press ends as we take over the touch; marking it moved keeps that from dropping the row
    onPanResponderGrant: () => { moved.current = true; },
    onPanResponderMove: (_, g) => {
      if (activeRef.current < 0) return;
      moved.current = true;
      dy.setValue(g.dy);
      const t = Math.max(0, Math.min(itemsRef.current.length - 1, activeRef.current + Math.round(g.dy / rowH)));
      if (t !== targetRef.current) { targetRef.current = t; layout(t); Vibration.vibrate(8); }
    },
    onPanResponderRelease: () => drop(),
    onPanResponderTerminate: () => drop(),
  })).current;

  return (
    <View {...pan.panHandlers}>
      {items.map((x, i) => {
        const k = keyOf(x), lifted = i === active;
        return (
          <Animated.View key={k} style={{ height: rowH, zIndex: lifted ? 10 : 0, elevation: lifted ? 10 : 0, transform: [{ translateY: lifted ? dy : shiftOf(k) }, { scale: lifted ? 1.03 : 1 }] }}>
            {renderRow(x, { lift: () => lift(i), lifted, drop: () => { if (!moved.current) drop(); } })}
          </Animated.View>
        );
      })}
    </View>
  );
}
