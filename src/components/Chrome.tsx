// The top bar, the bottom navigation with its centre action button, and the screen background.
import React, { useEffect, useRef } from 'react';
import { Animated, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { content } from '../constants/content';
import { colors, th } from '../constants/theme';
import { Tab } from '../constants/types';
import { CircleCheckBig, House, Settings } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Glow, Grad, Shine } from './Grad';
import { Icon } from './Icon';
import { Press } from './Press';
import { Txt } from './Txt';

export const NAV_H = 96; // nav height plus its gap above the screen edge

// The Revybe mark: a white spark, like an app glyph.
export function Mark() {
  return <Icon name="spark" size={30} color={colors.white} />;
}

// Sections in the nav and the pages inside each.
export type Group = 'home' | 'productivity' | 'health';
export const GROUPS: Record<Group, Tab[]> = { home: ['home'], productivity: ['habits', 'todo', 'study', 'focus'], health: ['workout', 'sleep', 'food', 'recipes'] };
export const groupOf = (t: Tab): Group => (GROUPS.productivity.includes(t) ? 'productivity' : GROUPS.health.includes(t) ? 'health' : 'home');

// Top of every page: two round buttons (the mark and the menu), a big title with a quiet line under it,
// and, inside a section, pills to switch between its pages.
export function TopBar({ title, sub, tab, onTab }: { title: string; sub?: string; tab: Tab; onTab: (t: Tab) => void }) {
  const insets = useSafeAreaInsets();
  const pages = GROUPS[groupOf(tab)];
  return (
    <View style={[styles.top, { paddingTop: insets.top + 10 }]}>
      <View style={styles.topRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size={36} lh={1.2} font="head" spacing={0} numberOfLines={1} adjustsFontSizeToFit>{title}</Txt>
          {sub ? <Txt size={14.5} color={colors.muted} numberOfLines={1}>{sub}</Txt> : null}
        </View>
      </View>
      {pages.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.segScroll} contentContainerStyle={styles.segs}>
          {pages.map((p) => {
            const on = p === tab;
            return (
              <Press key={p} to={0.94} onPress={() => onTab(p)} style={[styles.seg, on && styles.segOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                <Txt size={13.5} font={on ? 'bold' : 'semibold'} color={on ? th('#0B0816') : colors.muted}>{content.nav[p]}</Txt>
              </Press>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}

// Health: a dumbbell with a small medical plus above it.
function HealthIcon({ size = 24, color, strokeWidth = 2 }: { size?: number; color: string; strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M6.5 11.5v7M3.5 13.5v3M17.5 11.5v7M20.5 13.5v3M6.5 15h11" />
      <Path d="M12 2.8v5.4M9.3 5.5h5.4" />
    </Svg>
  );
}

const NAV: { id: Group; Ic: React.ComponentType<{ size?: number; color: string; strokeWidth?: number }>; label: string }[] = [
  { id: 'home', Ic: House, label: content.nav.home },
  { id: 'productivity', Ic: CircleCheckBig, label: content.nav.productivity },
  { id: 'health', Ic: HealthIcon, label: content.nav.health },
];

// Big round buttons on their own, the open section in white; the gradient action button sits apart on the right.
export function BottomNav({ tab, onGroup, onSettings, add }: { tab: Tab; onGroup: (g: Group) => void; onSettings: () => void; add?: { label: string; icon: string; run: () => void } | null }) {
  const insets = useSafeAreaInsets();
  const g = groupOf(tab);
  const { width } = useWindowDimensions();
  const sz = Math.min(54, Math.floor((width - 36 - 70 - 16 - 12 - 3 * 4 - 13) / 4));
  const gi = NAV.findIndex((n) => n.id === g);
  const slide = useRef(new Animated.Value(gi * (sz + 4))).current;
  useEffect(() => {
    Animated.spring(slide, { toValue: gi * (sz + 4), useNativeDriver: true, speed: 16, bounciness: 7 }).start();
  }, [gi, sz, slide]);
  return (
    <View style={[styles.navWrap, { paddingBottom: insets.bottom + 12 }]} pointerEvents="box-none">
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 10 10">
        <Defs>
          <LinearGradient id="navFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000" stopOpacity="0" />
            <Stop offset="0.45" stopColor="#000" stopOpacity="0.85" />
            <Stop offset="1" stopColor="#000" stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect width="10" height="10" fill="url(#navFade)" />
      </Svg>
      {/* the section buttons sit in one bar; a soft highlight slides to the open one */}
      <View style={styles.navBar}>
        {/* dark purple into black */}
        <Grad radius={26} stops={['#2A1258', '#120726', '#000000']} x1={0} y1={0} x2={0.35} y2={1} />
        <Animated.View pointerEvents="none" style={[styles.navPill, { width: sz, height: sz, borderRadius: sz * 0.36, transform: [{ translateX: slide }] }]}>
          <Grad radius={sz * 0.36} />
          <Shine radius={sz * 0.36} alpha={0.45} />
        </Animated.View>
        {NAV.map(({ id, Ic, label }) => {
          const on = id === g;
          return (
            <Press key={id} to={0.9} onPress={() => onGroup(id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label} style={[styles.tab, { width: sz, height: sz, borderRadius: sz * 0.36 }]}>
              <Ic size={24} color={on ? colors.onAccent : colors.fg} strokeWidth={on ? 2.4 : 2} />
            </Press>
          );
        })}
        <View style={styles.navSep} />
        <Press to={0.9} onPress={onSettings} accessibilityLabel={content.nav.settings} style={[styles.tab, { width: sz, height: sz, borderRadius: sz * 0.36 }]}>
          <Settings size={24} color={colors.muted} strokeWidth={2} />
        </Press>
      </View>
      {add ? (
        <Press to={0.9} buzz onPress={add.run} accessibilityLabel={add.label} style={styles.plusBtn}>
          <Grad radius={35} />
          <Shine radius={35} alpha={0.5} />
          <Icon name={add.icon} size={add.icon === 'play' ? 26 : 32} color={colors.onAccent} width={2.8} />
        </Press>
      ) : null}
    </View>
  );
}

// The round add button, bottom right above the nav.
export function Fab({ label, onPress }: { label: string; onPress: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Press onPress={onPress} buzz to={0.9} accessibilityLabel={label} style={[styles.fab, { bottom: insets.bottom + NAV_H + 4 }]}>
      <Grad radius={24} />
      <Shine radius={24} alpha={0.5} />
      <Icon name="plus" size={30} color={colors.onAccent} width={2.8} />
    </Press>
  );
}

// The screen background: black with soft violet and magenta light, so the glass cards have something to show.
export function Backdrop() {
  const { width, height } = useWindowDimensions();
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]}>
      <View style={{ position: 'absolute', top: -width * 0.6, left: -width * 0.35, width: width * 1.5, height: width * 1.3 }}>
        <Glow spots={[{ x: 50, y: 50, r: 50, color: th('#5B3FE0'), a: 0.26 }]} />
      </View>
      <View style={{ position: 'absolute', top: height * 0.45, right: -width * 0.7, width: width * 1.4, height: width * 1.4 }}>
        <Glow spots={[{ x: 50, y: 50, r: 50, color: th('#B13FE0'), a: 0.16 }]} />
      </View>
      <View style={{ position: 'absolute', bottom: -width * 0.75, left: -width * 0.3, width: width * 1.6, height: width * 1.2 }}>
        <Glow spots={[{ x: 50, y: 50, r: 50, color: th('#6A4CF0'), a: 0.24 }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { gap: 16, paddingHorizontal: 20, paddingBottom: 14 },
  segScroll: { marginHorizontal: -20, flexGrow: 0 },
  segs: { flexDirection: 'row', gap: 8, paddingHorizontal: 20 },
  seg: { height: 36, paddingHorizontal: 16, borderRadius: 99, justifyContent: 'center', backgroundColor: th('rgba(255,255,255,0.07)'), borderWidth: 1, borderColor: th('rgba(255,255,255,0.08)') },
  segOn: { backgroundColor: th('#FFFFFF'), borderColor: th('#FFFFFF') },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  round: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: th('rgba(255,255,255,0.08)') },
  navWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 30, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 20, elevation: 20 },
  navBar: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 6, borderRadius: 26, backgroundColor: '#000000', borderWidth: 1, borderColor: th('rgba(196,181,253,0.2)'), boxShadow: th('0px 14px 34px -10px rgba(10,2,40,0.9)') },
  navPill: { position: 'absolute', left: 6, top: 6, overflow: 'hidden', boxShadow: th('0px 6px 18px -6px rgba(140,100,255,0.9)') },
  navSep: { width: 1, height: 26, marginHorizontal: 4, backgroundColor: th('rgba(255,255,255,0.1)') },
  tab: { alignItems: 'center', justifyContent: 'center' },
  plusBtn: { width: 70, height: 70, borderRadius: 35, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', boxShadow: th('0px 0px 30px 4px rgba(150,100,255,0.6)') },
  fab: { position: 'absolute', right: 18, width: 66, height: 66, borderRadius: 24, alignItems: 'center', justifyContent: 'center', zIndex: 21, elevation: 21, boxShadow: th('0px 14px 32px -10px rgba(106,76,240,0.95)') },
});
