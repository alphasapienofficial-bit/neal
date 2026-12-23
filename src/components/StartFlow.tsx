// The start flow shared by Workout, Pomodoro, Meditate and Breathe: a big black orb ("Start …, Tap to begin")
// that flips round into a full-screen panel asking how you want to begin. The panel holds whatever choices
// the screen needs; when one of them starts the session, call `done()` and the panel is gone at once.
import React, { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '../constants/theme';
import { Glow, Grad, Shine } from './Grad';
import { Icon } from './Icon';
import { Portal } from './Portal';
import { Press } from './Press';
import { Label, Txt } from './Txt';
import { useBack } from './useBack';

// open() flips the orb away and the panel in; close() flips back; done() drops the panel straight away.
export function useStartFlow() {
  const [shown, setShown] = useState(false);
  const flip = useRef(new Animated.Value(0)).current;
  const open = () => {
    setShown(true);
    flip.setValue(0);
    Animated.timing(flip, { toValue: 1, duration: 520, easing: Easing.bezier(0.3, 0.7, 0.2, 1), useNativeDriver: true }).start();
  };
  const close = () => Animated.timing(flip, { toValue: 0, duration: 380, easing: Easing.in(Easing.ease), useNativeDriver: true }).start(() => setShown(false));
  const done = () => { setShown(false); flip.setValue(0); };
  return { shown, flip, open, close, done };
}

// The orb. `stops` colours the round play button in the middle.
export function StartOrb({ size, flip, title, sub, onPress, stops, breathe }: { size: number; flip: Animated.Value; title: string; sub: string; onPress: () => void; stops?: readonly string[]; breathe?: boolean }) {
  // breathe: the orb slowly swells and settles (about 4 s in and out), with a soft halo that grows and fades
  const b = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!breathe) return;
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(b, { toValue: 1, duration: 2200, easing: ease, useNativeDriver: true }),
      Animated.timing(b, { toValue: 0, duration: 2200, easing: ease, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [breathe, b]);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }}>
      {breathe ? (
        <Animated.View pointerEvents="none" style={[styles.halo, { width: size, height: size, borderRadius: size / 2, opacity: b.interpolate({ inputRange: [0, 1], outputRange: [0, 0.5] }), transform: [{ scale: b.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.1] }) }] }]} />
      ) : null}
      <Animated.View style={breathe ? { transform: [{ scale: b.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }) }] } : undefined}>
      <Animated.View style={{ opacity: flip.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [1, 1, 0, 0] }), transform: [{ perspective: 1200 }, { rotateY: flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', '90deg', '90deg'] }) }] }}>
        <Press onPress={onPress} to={0.95} style={[styles.orb, { width: size, height: size, borderRadius: size / 2 }]} accessibilityLabel={title}>
          <Grad radius={size / 2} stops={['#2A2A33', '#141418', '#070709', '#000000']} x1={0.15} y1={0} x2={0.85} y2={1} />
          <Shine radius={size / 2} alpha={0.28} />
          <Svg pointerEvents="none" width={size} height={size} style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="startRim" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} />
                <Stop offset="0.45" stopColor="#F7F7F7" stopOpacity={0.35} />
                <Stop offset="1" stopColor="#E5E5E5" stopOpacity={0.05} />
              </LinearGradient>
            </Defs>
            <Circle cx={size / 2} cy={size / 2} r={size / 2 - 1.5} stroke="url(#startRim)" strokeWidth={2} fill="none" />
          </Svg>
          <View style={styles.orbIc}>
            <Grad radius={34} stops={stops} />
            <Icon name="play" size={28} color={stops ? '#FFFFFF' : colors.onAccent} />
          </View>
          <Txt size={22} font="display" spacing={-0.02} center>{title}</Txt>
          <Txt size={13} color={colors.muted} center numberOfLines={1}>{sub}</Txt>
        </Press>
      </Animated.View>
      </Animated.View>
    </View>
  );
}

// Meditate's start object: a wide capsule instead of the orb. It breathes slowly (about 4 s in and out)
// with a soft glow, and now and then a short guiding line fades in under it.
const GUIDE = ['Breathe in slowly', 'Let your shoulders soften', 'Breathe out, all the way', 'Notice this moment', 'Relax your jaw', 'Feel the ground under you'];
export function StartCapsule({ size, flip, title, sub, onPress, stops }: { size: number; flip: Animated.Value; title: string; sub: string; onPress: () => void; stops?: readonly string[] }) {
  const { width } = useWindowDimensions();
  const w = Math.min(width - 40, size * 1.45), h = Math.max(132, Math.round(size * 0.5));
  const b = useRef(new Animated.Value(0)).current, g = useRef(new Animated.Value(0)).current;
  const [line, setLine] = useState(0);
  useEffect(() => {
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(b, { toValue: 1, duration: 4000, easing: ease, useNativeDriver: true }),
      Animated.timing(b, { toValue: 0, duration: 4000, easing: ease, useNativeDriver: true }),
    ]));
    loop.start();
    // a guiding line: fades in, stays a few seconds, fades out, then a quiet gap before the next
    let n = 0, alive = true;
    const show = () => {
      if (!alive) return;
      setLine(n++ % GUIDE.length);
      Animated.sequence([
        Animated.timing(g, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.delay(3200),
        Animated.timing(g, { toValue: 0, duration: 900, useNativeDriver: true }),
        Animated.delay(5000),
      ]).start(({ finished }) => { if (finished) t = setTimeout(show, 50); });
    };
    let t = setTimeout(show, 1500);
    return () => { alive = false; clearTimeout(t); loop.stop(); g.stopAnimation(); };
  }, [b, g]);
  return (
    <View style={{ width: '100%', height: size, alignItems: 'center', justifyContent: 'center', gap: 18 }}>
      <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View pointerEvents="none" style={[styles.capGlow, { width: w, height: h, borderRadius: h / 2, opacity: b.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.55] }), transform: [{ scaleX: b.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }, { scaleY: b.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }) }] }]} />
        <Animated.View style={{ transform: [{ scaleX: b.interpolate({ inputRange: [0, 1], outputRange: [1, 1.02] }) }, { scaleY: b.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }] }}>
          <Animated.View style={{ opacity: flip.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [1, 1, 0, 0] }), transform: [{ perspective: 1200 }, { rotateY: flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', '90deg', '90deg'] }) }] }}>
            <Press onPress={onPress} to={0.96} style={[styles.cap, { width: w, height: h, borderRadius: h / 2 }]} accessibilityLabel={title}>
              <Grad radius={h / 2} stops={['#2A2A33', '#141418', '#070709', '#000000']} x1={0.1} y1={0} x2={0.9} y2={1} />
              <Shine radius={h / 2} alpha={0.24} />
              <Svg pointerEvents="none" width={w} height={h} style={StyleSheet.absoluteFill}>
                <Defs>
                  <LinearGradient id="capRim" x1="0" y1="0" x2="1" y2="1">
                    <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.85} />
                    <Stop offset="0.5" stopColor="#F7F7F7" stopOpacity={0.3} />
                    <Stop offset="1" stopColor="#E5E5E5" stopOpacity={0.05} />
                  </LinearGradient>
                </Defs>
                <Rect x={1} y={1} width={w - 2} height={h - 2} rx={(h - 2) / 2} stroke="url(#capRim)" strokeWidth={2} fill="none" />
              </Svg>
              <View style={[styles.orbIc, { marginBottom: 0 }]}>
                <Grad radius={34} stops={stops} />
                <Icon name="play" size={26} color="#FFFFFF" />
              </View>
              <View style={{ flexShrink: 1, gap: 4 }}>
                <Txt size={20} font="display" spacing={-0.02} numberOfLines={2}>{title}</Txt>
                <Txt size={13} color={colors.muted} numberOfLines={1}>{sub}</Txt>
              </View>
            </Press>
          </Animated.View>
        </Animated.View>
      </View>
      <Animated.View pointerEvents="none" style={{ opacity: g, transform: [{ translateY: g.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}>
        <Txt size={14} font="medium" color="rgba(199,210,254,0.85)" center>{GUIDE[line]}</Txt>
      </Animated.View>
    </View>
  );
}

// The full-screen panel: a close button, a small eyebrow, the question, then the screen's own choices.
export function StartPanel({ flip, onClose, eyebrow, title, children }: { flip: Animated.Value; onClose: () => void; eyebrow: string; title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  useBack(onClose);
  return (
    <Portal>
      <Animated.View style={[StyleSheet.absoluteFill, styles.panel, {
        opacity: flip.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [0, 0, 1, 1] }),
        transform: [{ perspective: 1200 }, { rotateY: flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['-90deg', '-90deg', '0deg'] }) }],
      }]}>
        <View style={[StyleSheet.absoluteFill, { height: 420 }]}><Glow spots={[{ x: 50, y: 0, r: 70, color: '#DFDFDF', a: 0.35 }]} /></View>
        <Press onPress={onClose} style={[styles.close, { top: insets.top + 12 }]} accessibilityLabel="Close">
          <Icon name="close" size={22} color={colors.fg} width={2.4} />
        </Press>
        <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" style={{ marginTop: insets.top + 76 }} contentContainerStyle={[styles.inner, { paddingBottom: insets.bottom + 76 }]} showsVerticalScrollIndicator={false}>
          <View style={styles.head}>
            <Label color={colors.accentSoft}>{eyebrow}</Label>
            <Txt size={26} font="head" center>{title}</Txt>
          </View>
          {children}
        </KeyboardAwareScrollView>
      </Animated.View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  halo: { position: 'absolute', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)', backgroundColor: 'rgba(255,255,255,0.04)', boxShadow: '0px 0px 40px 4px rgba(255,255,255,0.12)' },
  cap: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 26, boxShadow: '0px 28px 60px -22px rgba(0,0,0,0.95)' },
  capGlow: { position: 'absolute', borderWidth: 1.5, borderColor: 'rgba(165,180,252,0.45)', backgroundColor: 'rgba(99,102,241,0.08)', boxShadow: '0px 0px 46px 6px rgba(99,102,241,0.25)' },
  orb: { alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 24, boxShadow: '0px 28px 60px -22px rgba(0,0,0,0.95)' },
  orbIc: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', marginBottom: 6, boxShadow: '0px 12px 30px -8px rgba(229,229,229,0.43)' },
  panel: { backgroundColor: '#030305', zIndex: 42, elevation: 42 },
  inner: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 18, gap: 12 },
  head: { alignItems: 'center', gap: 4, marginBottom: 8 },
  close: { position: 'absolute', alignSelf: 'center', zIndex: 2, width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.lineHi },
});

// The quiet line under the orb about the last session (Workout has one too), so every orb sits at the same height.
export function LastLine({ text }: { text: string }) {
  return <Txt size={12} color={colors.faint} numberOfLines={1}>{text}</Txt>;
}

// The orb's size, the same on every screen that starts with one.
export const startOrbSize = (width: number, height: number) => Math.min(width * 0.74, height * 0.4, 320);

// Two short tabs with a white pill that slides to the open one. Each screen draws its own copy, so when a
// screen comes into view the pill slides over from the other tab.
export function SlideTabs<T extends string>({ items, active, visible, onTab }: { items: { id: T; label: string }[]; active: T; visible: boolean; onTab: (id: T) => void }) {
  const W = 104;
  const idx = Math.max(0, items.findIndex((x) => x.id === active));
  const x = useRef(new Animated.Value(idx * W)).current;
  React.useEffect(() => {
    if (!visible) return;
    x.setValue((idx === 0 ? 1 : 0) * W);
    Animated.spring(x, { toValue: idx * W, useNativeDriver: true, speed: 18, bounciness: 6 }).start();
  }, [visible, idx, x]);
  return (
    <View style={[slide.track, { width: W * items.length + 8 }]}>
      <Animated.View pointerEvents="none" style={[slide.pill, { width: W, transform: [{ translateX: x }] }]} />
      {items.map((it) => {
        const on = it.id === active;
        return (
          <Press key={it.id} to={0.95} onPress={() => onTab(it.id)} style={[slide.tab, { width: W }]} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={it.label}>
            <Txt size={13} font="semibold" color={on ? '#0A0A0A' : colors.fg}>{it.label}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

const slide = StyleSheet.create({
  track: { flexDirection: 'row', height: 44, padding: 4, borderRadius: 99, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  pill: { position: 'absolute', left: 4, top: 4, bottom: 4, borderRadius: 99, backgroundColor: '#F5F5F7' },
  tab: { height: 34, alignItems: 'center', justifyContent: 'center' },
});

// The layout every orb screen uses, idle or running: the object (start orb, pomodoro box, ring, breathing
// disc) at the given size, and a fixed-height area under it. The pair is centred in the screen, so with the
// same size and the same area the object sits at exactly the same place on every screen.
export const BELOW_H = 136;
export function StartStage({ size, bottom, object, below }: { size: number; bottom: number; object: ReactNode; below: ReactNode }) {
  return (
    <View style={[stage.wrap, { paddingBottom: bottom }]}>
      <View style={{ width: '100%', height: size, alignItems: 'center', justifyContent: 'center' }}>{object}</View>
      <View style={stage.below}>{below}</View>
    </View>
  );
}
// A row of small buttons under the object (Workout's pills, Pomodoro's chips, the Calm tabs).
export function StageRow({ children }: { children: ReactNode }) {
  return <View style={stage.row}>{children}</View>;
}

const stage = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 16 },
  below: { height: BELOW_H, width: '100%', alignItems: 'center', gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 44 },
});
