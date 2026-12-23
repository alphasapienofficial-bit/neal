// Revybe, a fitness app: Workout (the home screen), Calm (Meditate, Breathe), Calories (with recipes) and Settings.
import React, { useCallback, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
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
import { FoodScreen, RecipesPage } from './screens/Food';
import { Press } from './components/Press';
import { Txt } from './components/Txt';
import { Icon } from './components/Icon';
import { colors } from './constants/theme';
import { StepsSheet } from './screens/Steps';
import { BreatheScreen } from './screens/Breathe';
import { MeditateScreen } from './screens/Meditate';
import { Menu } from './screens/Menu';
import { WorkoutScreen } from './screens/Workout';
import { StoreProvider, useStore } from './store';

function Main() {
  const { ready } = useStore();
  useAutoBackup(); // backs up quietly when the app goes to the background (Pro, signed in)
  const insets = useSafeAreaInsets();
  const [splash, setSplash] = useState(true);
  const [tab, setTab] = useState<Tab>('workout');
  const [foodAdd, setFoodAdd] = useState(0);
  const [burn, setBurn] = useState(false);
  const [workoutPlay, setWorkoutPlay] = useState(0);
  const [workoutPlan] = useState(0);
  const [calmPlay, setCalmPlay] = useState(0);
  const [breathePlay, setBreathePlay] = useState(0);
  const [steps, setSteps] = useState(false); // the Log steps sheet
  const [recipes, setRecipes] = useState(false); // the Recipes page, from Calories
  // The last page open in each section, so the nav returns you there.
  const [lastIn, setLastIn] = useState<Record<Group, Tab>>({ workout: 'workout', calm: 'meditate', track: 'food', settings: 'settings' });
  const done = useCallback(() => setSplash(false), []);

  const bottom = NAV_H + insets.bottom + 24; // room for the nav
  const navSpace = NAV_H + insets.bottom + 12;
  const go = (t: Tab) => {
    // Steps is a sheet, not a screen
    if (t === 'steps') { setSteps(true); return; }
    setTab(t);
    const g = (Object.keys(GROUPS) as Group[]).find((k) => GROUPS[k].includes(t));
    if (g) setLastIn((l) => ({ ...l, [g]: t }));
  };
  // each section returns to the page last open in it
  const onGroup = (g: Group) => setTab(lastIn[g]);

  // The round button beside the nav: play on Workout, Meditate and Breathe; + on Calories logs food.
  const fab = (() => {
    if (tab === 'food') return { label: content.fab.addFood, icon: 'plus', run: () => setFoodAdd((n) => n + 1) };
    if (tab === 'workout') return { label: content.fab.startWorkout, icon: 'play', run: () => setWorkoutPlay((n) => n + 1) };
    if (tab === 'meditate') return { label: content.fab.startMeditate, icon: 'play', run: () => setCalmPlay((n) => n + 1) };
    if (tab === 'breathe') return { label: content.fab.startMeditate, icon: 'play', run: () => setBreathePlay((n) => n + 1) };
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
      <SystemBars style="light" hidden={{ statusBar: true, navigationBar: false }} />
      <Backdrop />
      {ready ? (
        <>
          <TopBar tab={tab} onTab={go} />
          <Animated.View style={styles.body}>
            <View style={page('workout')} pointerEvents={pe('workout')} {...ax('workout')}><WorkoutScreen play={workoutPlay} plan={workoutPlan} burn={burn} setBurn={setBurn} bottom={navSpace} /></View>
            <View style={page('meditate')} pointerEvents={pe('meditate')} {...ax('meditate')}><MeditateScreen play={calmPlay} bottom={navSpace} visible={tab === 'meditate'} onTab={go} /></View>
            <View style={page('breathe')} pointerEvents={pe('breathe')} {...ax('breathe')}><BreatheScreen play={breathePlay} bottom={navSpace} visible={tab === 'breathe'} onTab={go} /></View>
            <View style={page('food')} pointerEvents={pe('food')} {...ax('food')}><FoodScreen mode="calories" add={foodAdd} bottom={bottom + 50} /></View>
            <View style={page('settings')} pointerEvents={pe('settings')} {...ax('settings')}><Menu page bottom={bottom} onClose={() => setTab('workout')} /></View>
          </Animated.View>
          {/* Calories: a chip just above the nav that opens the Recipes page */}
          {tab === 'food' ? (
            <View pointerEvents="box-none" style={[styles.chipWrap, { bottom: NAV_H + insets.bottom + 10 }]}>
              <Press onPress={() => setRecipes(true)} to={0.95} style={styles.recipesChip} accessibilityLabel={content.cal.exploreChip}>
                <Icon name="bowl" size={16} color="#4ADE80" />
                <Txt size={13.5} font="semibold">{content.cal.exploreChip}</Txt>
                <Icon name="chev" size={14} color={colors.muted} />
              </Press>
            </View>
          ) : null}
          <BottomNav tab={tab} onGroup={onGroup} add={fab} />
          {recipes ? <RecipesPage onClose={() => setRecipes(false)} /> : null}
          {steps ? <StepsSheet onClose={() => setSteps(false)} /> : null}

        </>
      ) : null}
      {splash ? <Splash onDone={done} /> : null}
    </View>
  );
}

export default function App() {
  return (
    <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
      <SafeAreaProvider>
        <StoreProvider>
          <PortalHost tail={<><ConfirmDialog /><SuccessDialog /><Toast /><Confetti /></>}>
            <ErrorBoundary><Main /></ErrorBoundary>
          </PortalHost>
        </StoreProvider>
      </SafeAreaProvider>
    </KeyboardProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  body: { flex: 1 },
  page: { ...StyleSheet.absoluteFillObject },
  chipWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 20 },
  recipesChip: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 42, paddingHorizontal: 16, borderRadius: 99, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(74,222,128,0.4)', boxShadow: '0px 12px 28px -10px rgba(0,0,0,0.9)' },
  hidden: { opacity: 0, transform: [{ translateX: 100000 }] },
});
