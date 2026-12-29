// Revybe, a fitness app: Workout (the home screen), Calories (with Recipes) and Settings.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, useColorScheme, View } from 'react-native';
import { isLight, setLight } from './theme/mode';
import { SystemBars } from 'react-native-edge-to-edge';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop, BottomNav, Group, GROUPS, NAV_H, TopBar } from './components/Chrome';
import { useAutoBackup } from './components/useBackup';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Confetti, ConfirmDialog, SuccessDialog, Toast } from './components/Overlays';
import { PortalHost } from './components/Portal';
import { Splash } from './components/Splash';
import { useBack } from './components/useBack';
import { content } from './constants/content';
import { Tab } from './constants/types';
import { DetailsSheet, FoodScreen, goalReady } from './screens/Food';
import { Info, UserRound } from 'lucide-react-native';
import { Press } from './components/Press';
import { Txt } from './components/Txt';
import { Icon } from './components/Icon';
import { colors } from './constants/theme';
import { Menu } from './screens/Menu';
import { RoundsScreen } from './rounds/RoundsScreen';
import { StoreProvider, useStore } from './store';

const lastTab: { v: Tab; seen?: boolean } = { v: 'workout' }; // kept across the rebuild when switching light and dark

function Main() {
  const { ready, profile } = useStore();
  useAutoBackup(); // backs up quietly when the app goes to the background (Pro, signed in)
  const insets = useSafeAreaInsets();
  const [splash, setSplash] = useState(!lastTab.seen);
  lastTab.seen = true;
  const [tab, setTab] = useState<Tab>(lastTab.v);
  lastTab.v = tab;
  const [foodAdd, setFoodAdd] = useState(0);
  const [workoutPlay, setWorkoutPlay] = useState(0);
  const [setupFull, setSetupFull] = useState(false); // workout setup takes the whole screen, without the nav
  const [budgetOpen, setBudgetOpen] = useState(0); // opens the Daily budget sheet on Calories
  // The last page open in each section, so the nav returns you there.
  const [lastIn, setLastIn] = useState<Record<Group, Tab>>({ workout: 'workout', track: 'food', settings: 'settings' });
  const done = useCallback(() => setSplash(false), []);
  // Your details: asked once when the app opens without them, then changed from the chip above the nav
  const [details, setDetails] = useState(false);
  const asked = useRef(false);
  useEffect(() => { if (ready && !splash && !asked.current) { asked.current = true; if (!goalReady(profile)) setDetails(true); } }, [ready, splash, profile]);
  const chips = (tab === 'workout' && !setupFull) || tab === 'food';
  const chipSpace = chips ? 52 : 0;

  const bottom = NAV_H + insets.bottom + 24; // room for the nav
  const navSpace = NAV_H + insets.bottom + 12;
  const go = (t: Tab) => {
    // Steps is a sheet, not a screen
    setTab(t);
    const g = (Object.keys(GROUPS) as Group[]).find((k) => GROUPS[k].includes(t));
    if (g) setLastIn((l) => ({ ...l, [g]: t }));
  };
  // each section returns to the page last open in it
  const onGroup = (g: Group) => setTab(lastIn[g]);

  // The round button beside the nav: play on Workout; + on Calories logs food.
  const fab = (() => {
    if (tab === 'food') return null; // Calories logs from its own button
    if (tab === 'workout') return { label: content.fab.startWorkout, icon: 'play', run: () => setWorkoutPlay((n) => n + 1) };
    return null;
  })();



  // Back on any other tab returns to Workout, the home screen.
  useBack(() => setTab('workout'), ready && tab !== 'workout');

  const page = (t: Tab) => [styles.page, tab !== t && styles.hidden];
  // hidden screens: not touchable, and screen readers skip them
  const pe = (t: Tab) => (tab === t ? 'auto' : 'none') as 'auto' | 'none';
  const ax = (t: Tab) => (tab === t ? {} : { importantForAccessibility: 'no-hide-descendants' as const, accessibilityElementsHidden: true });

  return (
    <View style={styles.root}>
      <SystemBars style={isLight() ? 'dark' : 'light'} hidden={{ statusBar: true, navigationBar: false }} />
      <Backdrop />
      {ready ? (
        <>
          {setupFull && tab === 'workout' ? null : <TopBar tab={tab} onTab={go} />}
          <Animated.View style={styles.body}>
            <View style={page('workout')} pointerEvents={pe('workout')} {...ax('workout')}><RoundsScreen play={workoutPlay} bottom={setupFull ? insets.bottom + 16 : navSpace + chipSpace} onTab={go} onFull={setSetupFull} /></View>
            <View style={page('food')} pointerEvents={pe('food')} {...ax('food')}><FoodScreen mode="calories" add={foodAdd} budget={budgetOpen} visible={tab === 'food'} bottom={bottom + 50} onWorkout={() => setTab('workout')} /></View>
            <View style={page('recipes')} pointerEvents={pe('recipes')} {...ax('recipes')}><FoodScreen mode="recipes" add={0} bottom={bottom} /></View>
            <View style={page('settings')} pointerEvents={pe('settings')} {...ax('settings')}><Menu page bottom={bottom} onClose={() => setTab('workout')} /></View>
          </Animated.View>
          {/* Just above the nav: Your details (Workout and Calories), and on Calories how the deficit is worked out */}
          {chips ? (
            <View pointerEvents="box-none" style={[styles.chipWrap, { bottom: NAV_H + insets.bottom + 10 }]}>
              <Press onPress={() => setDetails(true)} to={0.95} style={[styles.recipesChip, styles.detailsChip]} accessibilityLabel={content.cal.detailsChip}>
                <UserRound size={16} color={tab === 'food' ? '#34D399' : '#FF5B2E'} strokeWidth={2.4} />
                <Txt size={13.5} font="semibold">{content.cal.detailsChip}</Txt>
              </Press>
              {tab === 'food' && goalReady(profile) ? (
                <Press onPress={() => setBudgetOpen((n) => n + 1)} to={0.95} style={styles.recipesChip} accessibilityLabel={content.cal.howChip}>
                  <Info size={16} color="#34D399" strokeWidth={2.4} />
                  <Txt size={13.5} font="semibold">{content.cal.howChipShort}</Txt>
                  <Icon name="chev" size={14} color={colors.muted} />
                </Press>
              ) : null}
            </View>
          ) : null}
          {setupFull && tab === 'workout' ? null : <BottomNav tab={tab} onGroup={onGroup} add={fab} />}

        </>
      ) : null}
      {details && ready ? <DetailsSheet onClose={() => setDetails(false)} /> : null}
      {splash ? <Splash onDone={done} /> : null}
    </View>
  );
}

// Dark, light or the phone's setting. Switching rebuilds the screens so every colour follows.
function Themed() {
  const { prefs } = useStore();
  const scheme = useColorScheme();
  const want = prefs.mode === 'light' || (prefs.mode === 'system' && scheme === 'light');
  setLight(want); // before anything below renders
  return (
    <PortalHost key={want ? 'light' : 'dark'} tail={<><ConfirmDialog /><SuccessDialog /><Toast /><Confetti /></>}>
      <ErrorBoundary><Main /></ErrorBoundary>
    </PortalHost>
  );
}

export default function App() {
  return (
    <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
      <SafeAreaProvider>
        <StoreProvider>
          <Themed />
        </StoreProvider>
      </SafeAreaProvider>
    </KeyboardProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  body: { flex: 1 },
  page: { ...StyleSheet.absoluteFillObject },
  chipWrap: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 8, zIndex: 20 },
  detailsChip: { borderColor: 'rgba(255,255,255,0.16)' },
  recipesChip: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 42, paddingHorizontal: 16, borderRadius: 99, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(52,211,153,0.45)', boxShadow: '0px 12px 28px -10px rgba(0,0,0,0.9)' },
  hidden: { opacity: 0, transform: [{ translateX: 100000 }] },
});
