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

export const NAV_H = 80; // nav height plus its gap above the screen edge

// The Revybe mark: a white spark, like an app glyph.
export function Mark() {
  return <Icon name="spark" size={30} color={colors.white} />;
}

// Top of every tab: the mark and the menu, then a big mono title and a quiet line under it.
export function TopBar({ title, sub, onMenu }: { title: string; sub?: string; onMenu: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
      <View style={styles.topRow}>
        <Mark />
        <Press onPress={onMenu} to={0.9} style={styles.round} accessibilityLabel="Menu">
          <Icon name="menu" size={19} color={colors.fg} />
        </Press>
      </View>
      {title ? (
        <View style={{ gap: 2 }}>
          <Txt size={26} lh={1.2} font="display" spacing={-0.03} numberOfLines={1}>{title}</Txt>
          {sub ? <Txt size={13} color={colors.muted} numberOfLines={1}>{sub}</Txt> : null}
        </View>
      ) : null}
    </View>
  );
}

const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'home', icon: 'home', label: content.nav.home },
  { id: 'habits', icon: 'flame', label: content.nav.habits },
  { id: 'todo', icon: 'check', label: content.nav.todo },
  { id: 'focus', icon: 'timer', label: content.nav.focus },
  { id: 'workout', icon: 'dumbbell', label: content.nav.workout },
  { id: 'food', icon: 'bowl', label: content.nav.food },
];

// A dark bar of round icon buttons (the open tab is a white circle). On pages where you can add
// something, a separate gradient + button sits to its right, outside the bar.
export function BottomNav({ tab, onTab, add }: { tab: Tab; onTab: (t: Tab) => void; add?: { label: string; icon: string; run: () => void } | null }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const gaps = 5 * 5 + 12 + (add ? 10 : 0);
  const size = Math.min(56, Math.floor((width - 28 - gaps) / (TABS.length + (add ? 1.15 : 0))));
  const plus = Math.round(size * 1.15);
  return (
    <View style={[styles.navWrap, { bottom: insets.bottom + 10 }]} pointerEvents="box-none">
      <View style={styles.nav}>
        {TABS.map((t) => {
          const on = t.id === tab;
          return (
            <Press key={t.id} to={0.9} onPress={() => onTab(t.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.label} style={[styles.tab, { width: size, height: size, borderRadius: size / 2 }, on && styles.tabOn]}>
              <Icon name={t.icon} size={Math.round(size * 0.48)} color={on ? '#0B0816' : colors.fg} width={on ? 2.3 : 1.9} />
            </Press>
          );
        })}
      </View>
      {add ? (
        <Press to={0.9} buzz onPress={add.run} accessibilityLabel={add.label} style={[styles.plusBtn, { width: plus, height: plus, borderRadius: plus / 2 }]}>
          <Grad radius={plus / 2} />
          <Shine radius={plus / 2} alpha={0.5} />
          <Icon name={add.icon} size={Math.round(plus * (add.icon === 'play' ? 0.38 : 0.48))} color={colors.onAccent} width={2.8} />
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
        <Glow spots={[{ x: 50, y: 50, r: 50, color: '#5B3FE0', a: 0.26 }]} />
      </View>
      <View style={{ position: 'absolute', top: height * 0.45, right: -width * 0.7, width: width * 1.4, height: width * 1.4 }}>
        <Glow spots={[{ x: 50, y: 50, r: 50, color: '#B13FE0', a: 0.16 }]} />
      </View>
      <View style={{ position: 'absolute', bottom: -width * 0.75, left: -width * 0.3, width: width * 1.6, height: width * 1.2 }}>
        <Glow spots={[{ x: 50, y: 50, r: 50, color: '#6A4CF0', a: 0.24 }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { gap: 14, paddingHorizontal: 20, paddingBottom: 12 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  round: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  navWrap: { position: 'absolute', left: 14, right: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, zIndex: 20, elevation: 20 },
  nav: { flexDirection: 'row', alignItems: 'center', gap: 5, padding: 6, borderRadius: 99, backgroundColor: 'rgba(14,13,20,0.92)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderTopColor: 'rgba(255,255,255,0.16)', boxShadow: '0px 16px 40px rgba(0,0,0,0.75)' },
  tab: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  tabOn: { backgroundColor: '#FFFFFF' },
  plusBtn: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', boxShadow: '0px 12px 28px -8px rgba(106,76,240,0.95)' },
  fab: { position: 'absolute', right: 18, width: 66, height: 66, borderRadius: 24, alignItems: 'center', justifyContent: 'center', zIndex: 21, elevation: 21, boxShadow: '0px 14px 32px -10px rgba(106,76,240,0.95)' },
});
