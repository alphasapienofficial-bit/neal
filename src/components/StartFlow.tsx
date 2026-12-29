// The start flow shared by Workout, Pomodoro, Meditate and Breathe: a big black orb ("Start …, Tap to begin")
// that flips round into a full-screen panel asking how you want to begin. The panel holds whatever choices
// the screen needs; when one of them starts the session, call `done()` and the panel is gone at once.
import React, { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '../constants/theme';
import { today, weekKeys } from '../helpers/dates';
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
  // after a session ends: the orb flips back in, edge-on to face-on
  const flipIn = () => { flip.setValue(0.5); Animated.timing(flip, { toValue: 0, duration: 460, easing: Easing.bezier(0.3, 0.7, 0.2, 1), useNativeDriver: true }).start(); };
  return { shown, flip, open, close, done, flipIn };
}

// The glossy black orb every section starts from: soft top light, a glow of the section's accent rising
// from the bottom, a thin bright rim, the accent play circle and the title. Workout, Meditate and Breathe share it.
export function GlossOrb({ size, accent, title, onPress, id, extra, sub, ring }: { size: number; accent: string; title: string; onPress: () => void; id: string; extra?: ReactNode; sub?: string; ring?: boolean }) {
  const play = Math.max(56, Math.min(92, size * 0.2));
  // it breathes: slowly swells and settles (about 4 s in and out), with a soft halo in the accent
  const b = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(b, { toValue: 1, duration: 2200, easing: ease, useNativeDriver: true }),
      Animated.timing(b, { toValue: 0, duration: 2200, easing: ease, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [b]);
  return (
    <View style={{ width: size, height: size }}>
    <Animated.View pointerEvents="none" style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: accent + '22', opacity: b.interpolate({ inputRange: [0, 1], outputRange: [0, 0.6] }), transform: [{ scale: b.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.1] }) }] }} />
    <Animated.View style={{ transform: [{ scale: b.interpolate({ inputRange: [0, 1], outputRange: [1, 1.035] }) }] }}>
    <Press onPress={onPress} to={0.975} style={{ width: size, height: size, borderRadius: size / 2 }} accessibilityLabel={title}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: size / 2, boxShadow: ring ? `0px 0px 46px -4px ${accent}8C` : `0px 30px 90px -24px ${accent}40` }]} />
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={id + 'Orb'} cx="34%" cy="8%" rx="90%" ry="70%">
            <Stop offset="0" stopColor="#3D3D42" /><Stop offset="0.34" stopColor="#1D1D20" /><Stop offset="0.66" stopColor="#0C0C0D" /><Stop offset="1" stopColor="#060607" />
          </RadialGradient>
          <RadialGradient id={id + 'Glow'} cx="50%" cy="112%" rx="70%" ry="45%">
            <Stop offset="0" stopColor={accent} stopOpacity={0.24} /><Stop offset="1" stopColor={accent} stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id={id + 'Rim'} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.7} /><Stop offset="0.32" stopColor="#FFFFFF" stopOpacity={0.12} /><Stop offset="0.6" stopColor="#FFFFFF" stopOpacity={0.04} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.25} />
          </LinearGradient>
          <LinearGradient id={id + 'Ring'} x1="0.1" y1="0" x2="0.9" y2="1">
            <Stop offset="0" stopColor="#FFB08F" stopOpacity={1} /><Stop offset="0.25" stopColor={accent} stopOpacity={0.85} /><Stop offset="0.55" stopColor={accent} stopOpacity={0.35} /><Stop offset="1" stopColor={accent} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={size} height={size} rx={size / 2} fill={`url(#${id}Orb)`} />
        <Rect x={0} y={0} width={size} height={size} rx={size / 2} fill={`url(#${id}Glow)`} />
        {ring ? (
          <Rect x={1} y={1} width={size - 2} height={size - 2} rx={size / 2 - 1} fill="none" stroke={`url(#${id}Ring)`} strokeWidth={2} />
        ) : <Rect x={0.5} y={0.5} width={size - 1} height={size - 1} rx={size / 2 - 0.5} fill="none" stroke={`url(#${id}Rim)`} strokeWidth={1} />}
      </Svg>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', gap: size * 0.06 }]}>
        <View style={{ width: play, height: play, borderRadius: 99, alignItems: 'center', justifyContent: 'center', backgroundColor: accent }}>
          <Icon name="play" size={Math.max(24, Math.min(40, size * 0.088))} color="#000000" />
        </View>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Txt size={Math.max(20, Math.min(32, size * 0.085))} font={sub ? 'head' : 'headMed'} center spacing={-0.02}>{title}</Txt>
          {sub ? <Txt size={Math.max(13, Math.min(16, size * 0.045))} color={colors.muted} center>{sub}</Txt> : null}
        </View>
      </View>
      {extra ? <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: size * 0.13, alignItems: 'center' }}>{extra}</View> : null}
    </Press>
    </Animated.View>
    </View>
  );
}

// The orb on Meditate and Breathe: the gloss orb in the section's accent, flipping away when the panel opens.
export function StartOrb({ size, flip, title, onPress, accent, id, extra }: { size: number; flip: Animated.Value; title: string; onPress: () => void; accent: string; id: string; extra?: ReactNode }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }}>
      <Animated.View style={{ opacity: flip.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [1, 1, 0, 0] }), transform: [{ perspective: 1200 }, { rotateY: flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', '90deg', '90deg'] }) }] }}>
        <GlossOrb size={size} accent={accent} title={title} onPress={onPress} id={id} extra={extra} />
      </Animated.View>
    </View>
  );
}

// Workout's start button: a wide pill like a physical button, with an outer bezel and an inset inner pill,
// in the same black glass as the orbs. Glowing play button on the left, title and a line on the right.
// It breathes gently (about 4 s in and out) with a soft pill-shaped halo.
export function StartSlab({ size, flip, title, sub, onPress }: { size: number; flip: Animated.Value; title: string; sub: string; onPress: () => void }) {
  const { width } = useWindowDimensions();
  const w = Math.min(width - 32, 440), h = Math.round(Math.min(190, Math.max(150, w * 0.46))), rad = h / 2;
  const inset = 11, iw = w - inset * 2, ih = h - inset * 2, irad = ih / 2;
  const b = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(b, { toValue: 1, duration: 2200, easing: ease, useNativeDriver: true }),
      Animated.timing(b, { toValue: 0, duration: 2200, easing: ease, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [b]);
  return (
    <View style={{ width: '100%', height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View pointerEvents="none" style={[styles.halo, { width: w, height: h, borderRadius: rad, opacity: b.interpolate({ inputRange: [0, 1], outputRange: [0, 0.45] }), transform: [{ scaleX: b.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1.05] }) }, { scaleY: b.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1.12] }) }] }]} />
      <Animated.View style={{ transform: [{ scale: b.interpolate({ inputRange: [0, 1], outputRange: [1, 1.02] }) }] }}>
        <Animated.View style={{ opacity: flip.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [1, 1, 0, 0] }), transform: [{ perspective: 1200 }, { rotateY: flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', '90deg', '90deg'] }) }] }}>
          <Press onPress={onPress} to={0.97} style={[styles.slab, { width: w, height: h, borderRadius: rad }]} accessibilityLabel={title}>
            {/* the outer bezel: lighter at the top, fading down */}
            <Grad radius={rad} stops={['#3A3A42', '#1C1C21', '#0B0B0D']} x1={0.5} y1={0} x2={0.5} y2={1} />
            <Svg pointerEvents="none" width={w} height={h} style={StyleSheet.absoluteFill}>
              <Defs>
                <LinearGradient id="bezelRim" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} />
                  <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.04} />
                </LinearGradient>
              </Defs>
              <Rect x={0.75} y={0.75} width={w - 1.5} height={h - 1.5} rx={rad - 0.75} stroke="url(#bezelRim)" strokeWidth={1.5} fill="none" />
            </Svg>
            {/* the inset inner pill: darker, a shadowed top edge and a lit bottom edge, like it's pressed in */}
            <View style={[styles.slabIn, { left: inset, top: inset, width: iw, height: ih, borderRadius: irad }]}>
              <Grad radius={irad} stops={['#050506', '#101013', '#1E1E23']} x1={0.5} y1={0} x2={0.5} y2={1} />
              <Shine radius={irad} alpha={0.12} />
              <Svg pointerEvents="none" width={iw} height={ih} style={StyleSheet.absoluteFill}>
                <Defs>
                  <LinearGradient id="innerRim" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#000000" stopOpacity={0.9} />
                    <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.35} />
                  </LinearGradient>
                </Defs>
                <Rect x={1} y={1} width={iw - 2} height={ih - 2} rx={irad - 1} stroke="url(#innerRim)" strokeWidth={2} fill="none" />
              </Svg>
              <View style={[styles.slabPlay, { width: ih - 34, height: ih - 34, borderRadius: (ih - 34) / 2 }]}>
                <Grad radius={(ih - 34) / 2} />
                <Icon name="play" size={Math.round((ih - 34) * 0.38)} color={colors.onAccent} />
              </View>
              <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
                <Txt size={w < 360 ? 20 : 23} font="display" spacing={-0.03} numberOfLines={1} adjustsFontSizeToFit>{title}</Txt>
                <Txt size={13} color={colors.muted} numberOfLines={1}>{sub}</Txt>
              </View>
            </View>
          </Press>
        </Animated.View>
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
  slab: { boxShadow: '0px 26px 50px -22px rgba(0,0,0,0.95)' },
  slabIn: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 16, paddingLeft: 17, paddingRight: 24, overflow: 'hidden' },
  slabPlay: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', boxShadow: '0px 10px 26px -8px rgba(229,229,229,0.5)' },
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

// Today's count, inside the orb under its title.
export function OrbCount({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }}>
      {icon}
      <Txt size={12.5} font="headMed">{text}</Txt>
    </View>
  );
}

// Under each orb: today's count with an icon, then this week as small circles (a check on each day done).
const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
export function OrbStatus({ icon, text, accent, done, label }: { icon: ReactNode; text: string; accent: string; done: (k: string) => boolean; label: string }) {
  const days = weekKeys(), t = today();
  const n = days.filter(done).length;
  return (
    <View style={{ alignItems: 'center', gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        {icon}
        <Txt size={14} font="medium" color="#D6D6D6">{text}</Txt>
      </View>
      <View style={{ flexDirection: 'row', gap: 9 }} accessibilityLabel={label + `: ${n} of 7`}>
        {days.map((k, i) => {
          const d = done(k), now = k === t, later = k > t;
          return (
            <View key={k} style={{ alignItems: 'center', gap: 3 }}>
              <View style={[orbDot.dot, d ? { backgroundColor: accent, borderColor: accent } : now ? { borderColor: accent } : later ? { opacity: 0.45 } : null]}>
                {d ? <Icon name="check" size={11} color="#000000" /> : null}
              </View>
              <Txt size={9.5} font={now ? 'semibold' : 'regular'} color={now ? colors.fg : colors.faint}>{LETTERS[i]}</Txt>
            </View>
          );
        })}
      </View>
    </View>
  );
}
const orbDot = StyleSheet.create({ dot: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.16)' } });

// The orb's size, the same on every screen that starts with one.
// One orb size for Workout, Meditate and Breathe, so switching tabs under it doesn't move it.
export const startOrbSize = (width: number, height: number) => Math.round(Math.max(190, Math.min(width * 0.84, height - 400, 400)));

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
export const BELOW_H = 64;
export function StartStage({ size, bottom, object, below, top }: { size: number; bottom: number; object: ReactNode; below: ReactNode; top?: ReactNode }) {
  return (
    <View style={[stage.wrap, { paddingBottom: bottom }, top ? { justifyContent: 'flex-start', paddingTop: 6 } : null]}>
      {top}
      <View style={top ? { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center', gap: 14 } : { width: '100%', alignItems: 'center', gap: 14 }}>
        <View style={{ width: '100%', height: size, alignItems: 'center', justifyContent: 'center' }}>{object}</View>
        <View style={stage.below}>{below}</View>
      </View>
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
