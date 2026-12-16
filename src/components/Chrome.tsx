// The top bar, the bottom navigation with its centre action button, and the screen background.
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { content } from '../constants/content';
import { colors, VIOLET } from '../constants/theme';
import { Tab } from '../constants/types';
import { Apple, BookOpen, Briefcase, CircleCheckBig, Dumbbell, Flame, Footprints, House, ListTodo, Moon, Settings, Wind } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { BTN_VIOLET } from './Button';
import { Grad, Shine } from './Grad';
import { MeditateIcon } from './MeditateIcon';
import { Icon } from './Icon';
import { Press } from './Press';
import { Txt } from './Txt';

export const NAV_H = 100; // nav height plus its gap above the screen edge

// The Revybe mark: a white spark, like an app glyph.
export function Mark() {
  return <Icon name="spark" size={30} color={colors.white} />;
}

// Sections in the nav. GROUPS: every page that belongs to a section (it lights that section's nav button).
// TAB_ROW: the pages offered as tabs at the top of the section.
export type Group = 'home' | 'workout' | 'calm' | 'pomodoro' | 'track';
export const GROUPS: Record<Group, Tab[]> = {
  home: ['home'],
  workout: ['workout', 'steps'],
  calm: ['meditate', 'breathe', 'sleep'],
  pomodoro: ['focus'],
  track: ['food', 'recipes'],
};
const TAB_ROW: Record<Group, Tab[]> = {
  home: [],
  workout: ['workout', 'steps'],
  calm: ['meditate', 'breathe', 'sleep'],
  pomodoro: [],
  track: ['food', 'recipes'],
};
export const groupOf = (t: Tab): Group => (Object.keys(GROUPS) as Group[]).find((g) => GROUPS[g].includes(t)) || 'home';

type IconC = React.ComponentType<{ size?: number; color: string; strokeWidth?: number }>;
const TAB_ICON: Partial<Record<Tab, { Ic: IconC; color: string }>> = {
  habits: { Ic: CircleCheckBig, color: '#4ADE80' },
  todo: { Ic: ListTodo, color: '#60A5FA' },
  workout: { Ic: Dumbbell, color: '#FB923C' },
  breathe: { Ic: Wind, color: '#60A5FA' },
  meditate: { Ic: MeditateIcon, color: '#A5B4FC' },
  food: { Ic: Flame, color: '#FBBF24' },
  sleep: { Ic: Moon, color: '#22D3EE' },
  steps: { Ic: Footprints, color: '#34D399' },
  recipes: { Ic: BookOpen, color: '#34D399' },
  study: { Ic: BookOpen, color: '#F87171' },
  focus: { Ic: Briefcase, color: '#F87171' },
};

// Top of every page except Home: the section's name, then its pages as equal tabs across the width;
// the open one is white.
export function TopBar({ tab, onTab, onMenu }: { tab: Tab; onTab: (t: Tab) => void; onMenu: () => void }) {
  const insets = useSafeAreaInsets();
  const g = groupOf(tab);
  const row = TAB_ROW[g];
  return (
    <View style={[styles.top, { paddingTop: insets.top + 10 }]}>
      <View style={styles.titleRow}>
        <Txt size={28} font="head" style={{ flex: 1 }}>{content.navShort[g]}</Txt>
        <MenuButton onPress={onMenu} />
      </View>
      {row.length ? <View style={styles.tabs}>
        {row.map((p) => {
          const on = p === tab;
          const ic = TAB_ICON[p];
          return (
            <Press key={p} to={0.95} onPress={() => onTab(p)} style={styles.tabCard} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={content.tabShort[p]}>
              {/* the white fill is its own rounded view, so it stays round while the button animates */}
              <View pointerEvents="none" style={[styles.tabFill, { opacity: on ? 1 : 0 }]} />
              {ic ? <ic.Ic size={17} color={on ? '#0A0A0A' : ic.color} strokeWidth={2.2} /> : null}
              <Txt size={13} font="semibold" color={on ? '#0A0A0A' : colors.fg}>{content.tabShort[p]}</Txt>
            </Press>
          );
        })}
      </View> : null}
    </View>
  );
}

const N = content.navShort;
const NAV: { id: Group; Ic: IconC; label: string }[] = [
  { id: 'home', Ic: House, label: N.home },
  { id: 'workout', Ic: Dumbbell, label: N.workout },
  { id: 'calm', Ic: MeditateIcon, label: N.calm },
  { id: 'pomodoro', Ic: Briefcase, label: N.pomodoro },
  { id: 'track', Ic: Apple, label: N.track },
];

// The round menu button (two lines) at the top right of every screen; it opens the settings menu.
export function MenuButton({ onPress }: { onPress: () => void }) {
  return (
    <Press onPress={onPress} to={0.9} hitSlop={6} style={styles.menuBtn} accessibilityLabel={N.settings}>
      <Icon name="menu2" size={20} color={colors.fg} width={2.2} />
    </Press>
  );
}

// A floating capsule across the bottom with an icon per section; the open one sits on a white pill.
// Settings lives at the top right of each screen. The violet add button floats above the capsule on
// screens that can add something.
// bar={false}: only the + button, low in the corner (Home, which has the Explore chip instead of the nav).
export function BottomNav({ tab, onGroup, add, bar = true }: { tab: Tab; onGroup: (g: Group) => void; add?: { label: string; icon: string; run: () => void; lift?: number } | null; bar?: boolean }) {
  const insets = useSafeAreaInsets();
  const g = groupOf(tab);
  return (
    <View style={[styles.navWrap, { paddingBottom: insets.bottom + 12 }]} pointerEvents="box-none">
      {bar ? <>
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 10 10">
        <Defs>
          <LinearGradient id="navFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000" stopOpacity="0" />
            <Stop offset="0.5" stopColor="#000" stopOpacity="0.8" />
            <Stop offset="1" stopColor="#000" stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect width="10" height="10" fill="url(#navFade)" />
      </Svg>
      <View style={styles.navBar}>
        <Grad radius={29} stops={['#1C1C20', '#0E0E11', '#08080A']} x1={0} y1={0} x2={0} y2={1} />
        {NAV.map(({ id, Ic, label }) => {
          const on = id === g;
          return (
            <Press key={id} to={0.92} onPress={() => onGroup(id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label} style={styles.tab}>
              <View style={styles.pill}>
                {/* the white fill is always there and only fades in, so Android draws it round from the start */}
                <View pointerEvents="none" style={[styles.pillFill, { opacity: on ? 1 : 0 }]} />
                <Ic size={22} color={on ? '#0A0A0A' : 'rgba(245,245,247,0.75)'} strokeWidth={on ? 2.4 : 2} />
              </View>
            </Press>
          );
        })}
      </View>
      </> : null}
      {add && add.icon === 'plus' ? (
        bar ? (
          <Press to={0.9} buzz onPress={add.run} accessibilityLabel={add.label} style={[styles.plusBtn, { bottom: insets.bottom + 12 + 58 + 14 + (add.lift || 0) }]}>
            <Grad radius={30} stops={VIOLET} />
            <Shine radius={30} alpha={0.4} />
            <Icon name="plus" size={28} color="#FFFFFF" width={2.8} />
          </Press>
        ) : (
          // Home: a bigger rounded square, lifted clear of the Explore apps chip below it
          <Press to={0.9} buzz onPress={add.run} accessibilityLabel={add.label} style={[styles.plusSq, { bottom: insets.bottom + 14 + 40 + 16 }]}>
            <Grad radius={22} stops={BTN_VIOLET} x1={0} y1={0} x2={1} y2={1} />
            <Shine radius={22} alpha={0.35} />
            <Icon name="plus" size={32} color="#FFFFFF" width={2.8} />
          </Press>
        )
      ) : null}
    </View>
  );
}

// The round add button, bottom right above the nav.
export function Fab({ label, onPress }: { label: string; onPress: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Press onPress={onPress} buzz to={0.9} accessibilityLabel={label} style={[styles.fab, { bottom: insets.bottom + NAV_H + 4 }]}>
      <Grad radius={24} stops={VIOLET} />
      <Shine radius={24} alpha={0.4} />
      <Icon name="plus" size={30} color="#FFFFFF" width={2.8} />
    </Press>
  );
}

// The screen background: pure obsidian black.
export function Backdrop() {
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]} />;
}

const styles = StyleSheet.create({
  top: { gap: 12, paddingHorizontal: 20, paddingBottom: 12 },
  tabs: { flexDirection: 'row', gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  tabCard: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, paddingHorizontal: 10, borderRadius: 16, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  tabFill: { ...StyleSheet.absoluteFillObject, borderRadius: 15, backgroundColor: '#F5F5F7' },
  navWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 34, alignItems: 'center', zIndex: 20, elevation: 20 },
  navBar: { flexDirection: 'row', alignItems: 'center', gap: 2, height: 58, paddingHorizontal: 6, borderRadius: 29, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.13)', boxShadow: '0px 18px 40px -12px rgba(0,0,0,0.95)' },
  tab: { width: 56, height: 46, alignItems: 'center', justifyContent: 'center' },
  pill: { width: 50, height: 40, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  pillFill: { ...StyleSheet.absoluteFillObject, borderRadius: 20, backgroundColor: '#F5F5F7' },
  plusSq: { position: 'absolute', right: 20, width: 66, height: 66, borderRadius: 22, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(216,180,254,0.5)', boxShadow: '0px 16px 34px -12px rgba(124,58,237,0.85)' },
  plusBtn: { position: 'absolute', right: 20, width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', boxShadow: '0px 0px 28px 2px rgba(124,58,237,0.55)' },
  fab: { position: 'absolute', right: 18, width: 66, height: 66, borderRadius: 24, alignItems: 'center', justifyContent: 'center', zIndex: 21, elevation: 21, boxShadow: '0px 14px 32px -10px rgba(229,229,229,0.43)' },
});
