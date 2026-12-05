// The top bar, the bottom navigation with its centre action button, and the screen background.
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { Tab } from '../constants/types';
import { Glow, Grad, Shine } from './Grad';
import { Icon } from './Icon';
import { Press } from './Press';
import { Txt } from './Txt';

export const NAV_H = 62; // nav height plus its gap above the screen edge

export function TopBar({ title, onMenu }: { title: string; onMenu: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
      <View style={{ flex: 1 }}>
        {title ? <>
          <Txt size={11} font="bold" spacing={0.2} color={colors.muted}>{content.app.eyebrow}</Txt>
          <Txt size={26} lh={1.2} font="display" spacing={-0.02} numberOfLines={1}>{title}</Txt>
        </> : null}
      </View>
      <Press onPress={onMenu} style={styles.menuBtn} accessibilityLabel="Menu">
        <Icon name="menu" size={20} color={colors.fg} />
      </Press>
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

// A floating capsule with equal tabs. The violet pill slides to the open tab.
// Icon-only tabs; the selected one widens to show its name inside the sliding gradient pill.
const TAB_W = 46, ON_W = 104;
export function BottomNav({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const insets = useSafeAreaInsets();
  const i = TABS.findIndex((t) => t.id === tab);
  const x = useRef(new Animated.Value(i * TAB_W)).current;
  useEffect(() => {
    Animated.spring(x, { toValue: i * TAB_W, useNativeDriver: false, speed: 18, bounciness: 6 }).start();
  }, [i, x]);
  return (
    <View style={[styles.navWrap, { bottom: insets.bottom + 10 }]} pointerEvents="box-none">
      <View style={styles.nav}>
        <Animated.View pointerEvents="none" style={[styles.pill, { width: ON_W, left: Animated.add(x, 4) }]}>
          <Grad radius={21} />
          <Shine radius={21} alpha={0.45} />
        </Animated.View>
        {TABS.map((t) => {
          const on = t.id === tab;
          return (
            <Press key={t.id} to={0.92} onPress={() => onTab(t.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.label} style={[styles.tab, { width: on ? ON_W : TAB_W }]}>
              <Icon name={t.icon} size={on ? 18 : 20} color={on ? colors.onAccent : colors.muted} width={on ? 2.4 : 1.9} />
              {on ? <Txt size={12.5} font="bold" color={colors.onAccent} numberOfLines={1}>{t.label}</Txt> : null}
            </Press>
          );
        })}
      </View>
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
  navWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 20, elevation: 20 },
  nav: { flexDirection: 'row', alignItems: 'center', padding: 4, borderRadius: 25, backgroundColor: 'rgba(18,18,23,0.97)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderTopColor: 'rgba(255,255,255,0.16)', boxShadow: '0px 16px 40px rgba(0,0,0,0.75)' },
  tab: { height: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  pill: { position: 'absolute', top: 4, height: 42, borderRadius: 21, boxShadow: '0px 8px 22px -8px rgba(106,76,240,0.9)' },
  fab: { position: 'absolute', right: 18, width: 66, height: 66, borderRadius: 24, alignItems: 'center', justifyContent: 'center', zIndex: 21, elevation: 21, boxShadow: '0px 14px 32px -10px rgba(106,76,240,0.95)' },
});
