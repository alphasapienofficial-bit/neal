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
import { SetupLoader } from './components/SetupLoader';
import { useBack } from './components/useBack';
import { content } from './constants/content';
import { Tab } from './constants/types';
import { FoodScreen, GoalSheet, goalReady, Onboarding } from './screens/Food';
import { ChevronRight, Target, UserRound } from 'lucide-react-native';
import { Press } from './components/Press';
import { Txt } from './components/Txt';
import { Icon } from './components/Icon';
import { colors } from './constants/theme';
import { Menu } from './screens/Menu';
import { RoundsScreen } from './rounds/RoundsScreen';
import { StoreProvider, useStore } from './store';

const lastTab: { v: Tab; seen?: boolean } = { v: 'workout' }; // kept across the rebuild when switching light and dark

function Main() {
  const { ready, profile, prefs } = useStore();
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
  const [goalOpen, setGoalOpen] = useState(false);
  const perWeek = profile.loseKg && profile.weeks ? Math.round((profile.loseKg / profile.weeks) * 10) / 10 : 0; // the Your goal sheet, from the goal card on home
  const asked = useRef(false);
  useEffect(() => { if (ready && !splash && !asked.current) { asked.current = true; if (!goalReady(profile) && !prefs.onboarded) setDetails(true); } }, [ready, splash, profile, prefs.onboarded]); // first time: Before we start
  const [settingUp, setSettingUp] = useState(false); // the short loader after Let's set you up
  // while you're being set up, nothing of the app shows behind: no screens, no nav, no chip
  const gate = details || settingUp || (ready && !prefs.onboarded && !goalReady(profile));
  const [histOpen, setHistOpen] = useState(0); // the stats button top right on Workout opens your history

  const bottom = NAV_H + insets.bottom + 24; // room for the nav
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
  useBack(() => setTab(tab === 'recipes' ? 'food' : 'workout'), ready && tab !== 'workout');

  const page = (t: Tab) => [styles.page, tab !== t && styles.hidden];
  // hidden screens: not touchable, and screen readers skip them
  const pe = (t: Tab) => (tab === t ? 'auto' : 'none') as 'auto' | 'none';
  const ax = (t: Tab) => (tab === t ? {} : { importantForAccessibility: 'no-hide-descendants' as const, accessibilityElementsHidden: true });

  return (
    <View style={styles.root}>
      <SystemBars style={isLight() ? 'dark' : 'light'} hidden={{ statusBar: true, navigationBar: false }} />
      <Backdrop />
      {ready && !gate ? (
        <>
          {setupFull && tab === 'workout' ? null : <TopBar tab={tab} onTab={go} onMenu={() => go('settings')} />}
          <Animated.View style={styles.body}>
            <View style={page('workout')} pointerEvents={pe('workout')} {...ax('workout')}><RoundsScreen play={workoutPlay} bottom={setupFull ? insets.bottom + 16 : insets.bottom + 12 + 56 + 12 + 40 + 14} onDetails={() => setGoalOpen(true)} history={histOpen} onTab={go} onFull={setSetupFull} /></View>
            <View style={page('food')} pointerEvents={pe('food')} {...ax('food')}><FoodScreen mode="calories" add={foodAdd} budget={budgetOpen} visible={tab === 'food'} bottom={insets.bottom + 12 + 56 + 12 + 44 + 18} onWorkout={() => setTab('workout')} /></View>
            <View style={page('recipes')} pointerEvents={pe('recipes')} {...ax('recipes')}><FoodScreen mode="recipes" add={0} bottom={bottom} /></View>
            <View style={page('settings')} pointerEvents={pe('settings')} {...ax('settings')}><Menu page bottom={bottom} onClose={() => setTab('workout')} /></View>
          </Animated.View>
          {/* your goal and details, as a small chip hovering over the nav on Home */}
          {tab === 'workout' && !setupFull ? (
            <View pointerEvents="box-none" style={[styles.chipWrap, { bottom: insets.bottom + 12 + 56 + 12 }]}>
              <Press onPress={() => setGoalOpen(true)} to={0.95} style={styles.goalChip} accessibilityLabel={goalReady(profile) ? content.cal.goalChipA11y(String(perWeek)) : content.cal.goalChipSet}>
                <Target size={17} color="#FF6A2E" strokeWidth={2.4} />
                <Txt size={14} font="semibold">{goalReady(profile) ? content.cal.goalChip(String(perWeek)) : content.cal.goalChipSet}</Txt>
                <View style={styles.goalChipSep} />
                <UserRound size={15} color="rgba(245,245,247,0.7)" strokeWidth={2} />
                <Txt size={13} color="rgba(245,245,247,0.7)">{content.cal.goalChipDetails}</Txt>
                <ChevronRight size={15} color="rgba(245,245,247,0.7)" strokeWidth={2.2} />
              </Press>
            </View>
          ) : null}
          {/* Calories: Explore Recipes, as a green pill hovering over the nav */}
          {tab === 'food' ? (
            <View pointerEvents="box-none" style={[styles.chipWrap, { bottom: insets.bottom + 12 + 56 + 12 }]}>
              <Press onPress={() => setTab('recipes')} to={0.95} style={styles.recipeChip} accessibilityLabel={content.cal.bhExplore}>
                <Icon name="bowl" size={19} color="#3DDC6B" />
                <Txt size={15} font="head" style={{ flex: 1 }} center>{content.cal.bhExplore}</Txt>
                <ChevronRight size={18} color={colors.fg} strokeWidth={2.4} />
              </Press>
            </View>
          ) : null}
          {(setupFull && tab === 'workout') || tab === 'settings' ? null : <BottomNav tab={tab} onGroup={onGroup} add={tab === 'workout' ? null : fab} onCenter={() => { go('workout'); setWorkoutPlay((n) => n + 1); }} />}

        </>
      ) : null}
      {details && ready ? <Onboarding onDone={() => { setSettingUp(true); setDetails(false); }} /> : null}
      {settingUp ? <SetupLoader onDone={() => setSettingUp(false)} /> : null}
      {goalOpen && ready ? <GoalSheet onClose={() => setGoalOpen(false)} /> : null}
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
  goalChip: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: 'rgba(10,8,7,0.96)', borderWidth: 1, borderColor: 'rgba(255,106,46,0.38)', boxShadow: '0px 8px 24px rgba(0,0,0,0.5)' },
  recipeChip: { flexDirection: 'row', alignItems: 'center', gap: 10, width: 280, height: 44, paddingHorizontal: 20, borderRadius: 22, backgroundColor: 'rgba(6,10,7,0.96)', borderWidth: 1.2, borderColor: '#3DDC6B', boxShadow: '0px 8px 24px rgba(0,0,0,0.5)' },
  goalChipSep: { width: 1, height: 18, backgroundColor: 'rgba(255,255,255,0.16)', marginHorizontal: 4 },
  chipWrap: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 8, zIndex: 30, elevation: 30 },
  recipesChip: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 42, paddingHorizontal: 16, borderRadius: 99, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(52,211,153,0.45)', boxShadow: '0px 12px 28px -10px rgba(0,0,0,0.9)' },
  hidden: { opacity: 0, transform: [{ translateX: 100000 }] },
});
