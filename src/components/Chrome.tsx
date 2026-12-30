// The top bar, the bottom navigation with its centre action button, and the screen background.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { content } from '../constants/content';
import { ACCENT, colors, VIOLET } from '../constants/theme';
import { Tab } from '../constants/types';
import { BookOpen, Dumbbell, House, Flame, Footprints, Moon, Settings, Wind } from 'lucide-react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useStore } from '../store';
import { burntOn } from '../helpers/gym';
import { fmtK, longDay, today } from '../helpers/dates';
import { Fab } from './Fab';
import { Grad, Shine } from './Grad';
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
export type Group = 'workout' | 'track' | 'settings';
export const GROUPS: Record<Group, Tab[]> = {
  workout: ['workout'],
  track: ['food', 'recipes'],
  settings: ['settings'],
};
const TAB_ROW: Record<Group, Tab[]> = {
  workout: [],
  track: [], // Recipes opens from the Explore recipes button top right
  settings: [],
};
export const groupOf = (t: Tab): Group => (Object.keys(GROUPS) as Group[]).find((g) => GROUPS[g].includes(t)) || 'workout';

type IconC = React.ComponentType<{ size?: number; color: string; strokeWidth?: number }>;
const TAB_ICON: Partial<Record<Tab, { Ic: IconC; color: string }>> = {
  workout: { Ic: Dumbbell, color: '#FF5B2E' },
  food: { Ic: Flame, color: '#34D399' },
  sleep: { Ic: Moon, color: '#22D3EE' },
  steps: { Ic: Footprints, color: '#34D399' },
  recipes: { Ic: BookOpen, color: '#34D399' },
};

// Top of every page except Home: the section's name, then its pages as equal tabs across the width;
// the open one is white.
export function TopBar({ tab, onTab, onMenu }: { tab: Tab; onTab: (t: Tab) => void; onMenu?: () => void }) {
  const insets = useSafeAreaInsets();
  const { gym } = useStore();
  const [w, setW] = useState(0);
  const g = groupOf(tab);
  const row = TAB_ROW[g];
  const accent: string | undefined = g === 'settings' ? undefined : (ACCENT as Record<string, string>)[tab];
  // top right: Explore recipes on Calories, back to Calories on Recipes, the stats button on Workout
  const glowH = insets.top + 190;
  return (
    <View style={[styles.top, { paddingTop: insets.top + 12 }]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {/* a soft glow of the screen's accent from the top-left corner, fading down into the page */}
      {accent && w ? (
        <Svg pointerEvents="none" width={w} height={glowH} style={{ position: 'absolute', top: 0, left: 0 }}>
          <Defs>
            <RadialGradient id="topGlow" gradientUnits="userSpaceOnUse" cx={w * 0.12} cy={-glowH * 0.15} r={Math.max(w * 0.75, glowH)}>
              <Stop offset="0" stopColor={accent} stopOpacity={0.26} /><Stop offset="0.45" stopColor={accent} stopOpacity={0.07} /><Stop offset="1" stopColor={accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={w} height={glowH} fill="url(#topGlow)" />
        </Svg>
      ) : null}
      <View style={styles.titleRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size={12.5} font="medium" color={colors.muted} spacing={0.04}>{longDay()}</Txt>
          <View style={styles.word}>
            <Txt size={26} font="head">{g === 'workout' ? content.appName : tab === 'recipes' ? content.cal.recipesTitle : content.navShort[g]}</Txt>
            <View style={[styles.wordDot, { backgroundColor: accent || colors.fg }]} />
          </View>
        </View>
        {tab === 'food' ? (
          <Press onPress={() => onTab('recipes')} to={0.95} style={styles.exploreBtn} accessibilityLabel={content.cal.explore}>
            <Icon name="bowl" size={16} color="#4ADE80" />
            <Txt size={13} font="semibold">{content.cal.exploreShort}</Txt>
          </Press>
        ) : tab === 'recipes' ? (
          <Press onPress={() => onTab('food')} to={0.95} style={styles.exploreBtn} accessibilityLabel={content.cal.backToCal}>
            <Icon name="back" size={16} color={colors.fg} />
            <Txt size={13} font="semibold">{content.cal.backToCal}</Txt>
          </Press>
        ) : g === 'workout' && onMenu ? (
          <View style={styles.menuBig}><MenuButton onPress={onMenu} /></View>
        ) : null}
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
  { id: 'workout', Ic: House, label: N.home },
  { id: 'track', Ic: Flame, label: N.track },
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
// the curved gauge in the nav: a half circle over the top
const GW = 112, GH = 60, GR = 42;
const ARC = `M ${GW / 2 - GR} ${GH - 4} A ${GR} ${GR} 0 0 1 ${GW / 2 + GR} ${GH - 4}`;
const ARC_LEN = Math.PI * GR;
// Home on the left, Calories on the right, and in the middle a curved gauge: calories burnt today against
// the daily burn goal. Tapping it starts a workout. Settings sits behind the menu button, top right.
export function BottomNav({ tab, onGroup, add, bar = true, onCenter }: { tab: Tab; onGroup: (g: Group) => void; add?: { label: string; icon: string; run: () => void; lift?: number } | null; bar?: boolean; onCenter?: () => void }) {
  const insets = useSafeAreaInsets();
  const g = groupOf(tab);
  const { gym } = useStore();
  const burnt = Math.round(burntOn(gym, today()));
  const goal = Math.max(1, gym.rounds?.cfg?.g || 150);
  const pct = Math.min(1, burnt / goal);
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
        <Grad radius={32} stops={['#1C1C20', '#0E0E11', '#08080A']} x1={0} y1={0} x2={0} y2={1} />
        {NAV.map(({ id, Ic, label }, i) => {
          const on = id === g;
          return (
            <React.Fragment key={id}>
              {i === 1 ? (
                // calories burnt today: a curved gauge that sits inside the bar; tap to start a workout
                <Press onPress={onCenter} to={0.94} style={styles.gauge} accessibilityLabel={content.rounds.goalBurnLine(fmtK(burnt), fmtK(goal))}>
                  <Svg width={GW} height={GH} style={StyleSheet.absoluteFill} pointerEvents="none">
                    <Path d={ARC} stroke="rgba(255,255,255,0.1)" strokeWidth={6} fill="none" strokeLinecap="round" />
                    {pct > 0 ? <Path d={ARC} stroke={ACCENT.workout} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={`${ARC_LEN * pct} ${ARC_LEN}`} /> : null}
                  </Svg>
                  <View style={{ alignItems: 'center', marginTop: 14 }}>
                    <Flame size={14} color={ACCENT.workout} strokeWidth={2.4} />
                    <Txt size={12.5} font="head" numberOfLines={1}>{`${fmtK(burnt)} kcal`}</Txt>
                  </View>
                </Press>
              ) : null}
              <Press to={0.92} onPress={() => onGroup(id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label} style={styles.tab}>
                <View style={styles.pill}>
                  <View pointerEvents="none" style={[styles.pillFill, { opacity: on ? 1 : 0, backgroundColor: ACCENT[tab as keyof typeof ACCENT] || '#F5F5F7' }]} />
                  <Ic size={24} color={on ? '#0A0A0A' : 'rgba(245,245,247,0.8)'} strokeWidth={on ? 2.4 : 2} />
                </View>
              </Press>
            </React.Fragment>
          );
        })}
      </View>
      </> : null}
      {add && add.icon === 'plus' ? (
        // above the nav; on Home (no nav) it sits clear of the Explore apps chip
        <Fab label={add.label} onPress={add.run} style={[styles.fabAt, { bottom: bar ? insets.bottom + 12 + 64 + 14 + (add.lift || 0) : insets.bottom + 16 + 44 + 14 }]} />
      ) : null}
    </View>
  );
}

export { Fab } from './Fab';

// The screen background: pure obsidian black.
export function Backdrop() {
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]} />;
}

const styles = StyleSheet.create({
  exploreBtn: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: 'rgba(74,222,128,0.08)', borderWidth: 1, borderColor: 'rgba(74,222,128,0.4)' },
  menuBig: { transform: [{ scale: 1.25 }], marginRight: 4 },
  statsBtn: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  top: { gap: 12, paddingHorizontal: 20, paddingBottom: 12 },
  tabs: { flexDirection: 'row', gap: 8 },
  word: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  wordDot: { width: 7, height: 7, borderRadius: 4, marginBottom: 7 },
  kcal: { alignItems: 'flex-end', gap: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  tabCard: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, paddingHorizontal: 10, borderRadius: 16, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  tabFill: { ...StyleSheet.absoluteFillObject, borderRadius: 15, backgroundColor: '#F5F5F7' },
  navWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 34, alignItems: 'center', zIndex: 20, elevation: 20 },
  gauge: { width: GW, height: GH, alignItems: 'center', justifyContent: 'flex-start' },
  ring: { position: 'absolute', alignSelf: 'center', width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', boxShadow: '0px 10px 30px rgba(0,0,0,0.6)' },
  navBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', alignSelf: 'stretch', marginHorizontal: 20, height: 64, paddingHorizontal: 24, borderRadius: 32, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.13)', boxShadow: '0px 18px 40px -12px rgba(0,0,0,0.95)' },
  tab: { width: 70, height: 52, alignItems: 'center', justifyContent: 'center' },
  pill: { width: 66, height: 48, borderRadius: 24, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  pillFill: { ...StyleSheet.absoluteFillObject, borderRadius: 24, backgroundColor: '#F5F5F7' },
  fabAt: { position: 'absolute', right: 20 },
});
