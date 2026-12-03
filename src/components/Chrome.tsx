// The top bar, the bottom navigation with its centre action button, and the screen background.
import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { Tab } from '../constants/types';
import { Glow, Grad, Shine } from './Grad';
import { Icon } from './Icon';
import { Press } from './Press';
import { Txt } from './Txt';

export const NAV_H = 74;

export function TopBar({ title, onMenu }: { title: string; onMenu: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
      <View style={{ flex: 1 }}>
        <Txt size={11} font="bold" spacing={0.2} color={colors.muted}>{content.app.eyebrow}</Txt>
        <Txt size={26} lh={1.2} font="display" spacing={-0.02} numberOfLines={1}>{title}</Txt>
      </View>
      <Press onPress={onMenu} style={styles.menuBtn} accessibilityLabel="Menu">
        <Icon name="menu" size={20} color={colors.fg} />
      </Press>
    </View>
  );
}

const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'home', icon: 'home', label: content.nav.home },
  { id: 'focus', icon: 'timer', label: content.nav.focus },
  { id: 'workout', icon: 'dumbbell', label: content.nav.workout },
  { id: 'food', icon: 'bowl', label: content.nav.food },
];

// The centre button changes with the screen: + to add, or play and pause on Focus and Workout.
export function BottomNav({ tab, onTab, fabIcon, fabLabel, onFab }: { tab: Tab; onTab: (t: Tab) => void; fabIcon: 'plus' | 'play' | 'pause'; fabLabel: string; onFab: () => void }) {
  const insets = useSafeAreaInsets();
  const item = (t: (typeof TABS)[number]) => {
    const on = t.id === tab;
    return (
      <Press key={t.id} onPress={() => onTab(t.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.label} style={[styles.tab, on && styles.tabOn]}>
        <Icon name={t.icon} size={21} color={on ? colors.accentSoft : colors.muted} width={on ? 2.2 : 1.9} />
        <Txt size={10.5} font={on ? 'bold' : 'semibold'} color={on ? colors.fg : colors.muted}>{t.label}</Txt>
      </Press>
    );
  };
  return (
    <View style={[styles.nav, { paddingBottom: insets.bottom + 6 }]}>
      {TABS.slice(0, 2).map(item)}
      <View style={styles.fabSlot}>
        <Press onPress={onFab} buzz to={0.9} accessibilityLabel={fabLabel} style={styles.fab}>
          <Grad radius={22} />
          <Shine radius={22} alpha={0.5} />
          <Icon name={fabIcon} size={fabIcon === 'plus' ? 26 : 24} color={colors.onAccent} width={2.8} />
        </Press>
      </View>
      {TABS.slice(2).map(item)}
    </View>
  );
}

// The quiet violet light at the top of every screen.
export function Backdrop() {
  const { width } = useWindowDimensions();
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]}>
      <View style={{ position: 'absolute', top: -width * 0.55, left: -width * 0.25, width: width * 1.5, height: width * 1.2 }}>
        <Glow spots={[{ x: 50, y: 50, r: 50, color: '#5B3FE0', a: 0.22 }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingBottom: 10 },
  menuBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  nav: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'flex-end', paddingTop: 8, paddingHorizontal: 8, backgroundColor: '#050506', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.09)', zIndex: 20, elevation: 20 },
  tab: { flex: 1, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabOn: { backgroundColor: '#15151A' },
  fabSlot: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: 54 },
  fab: { width: 60, height: 60, borderRadius: 22, marginBottom: 8, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 0px 0px 4px #050506, 0px 12px 30px -8px rgba(106,76,240,0.9)' },
});
