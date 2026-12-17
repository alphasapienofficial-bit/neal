// Revybe: Home (what to do today), Habits, To-do, Focus, Workout and Food.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { SystemBars } from 'react-native-edge-to-edge';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop, BottomNav, Group, GROUPS, NAV_H, TopBar } from './components/Chrome';
import { FocusPill } from './components/FocusPill';
import { useAutoBackup } from './components/useBackup';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Dialog } from './components/Dialog';
import { Icon } from './components/Icon';
import { Press } from './components/Press';
import { Txt } from './components/Txt';
import { colors } from './constants/theme';
import { FREE_ITEMS, HabitSheet } from './components/HabitSheet';
import { GoalSheet } from './components/GoalSheet';
import { Confetti, ConfirmDialog, SuccessDialog, Toast } from './components/Overlays';
import { PortalHost } from './components/Portal';
import { Splash } from './components/Splash';
import { MoodCheck } from './components/MoodCheck';
import { useBack } from './components/useBack';
import { today } from './helpers/dates';
import { content } from './constants/content';
import { Habit, Tab } from './constants/types';
import { isTask } from './helpers/habits';
import { FocusScreen } from './screens/Focus';
import { FoodScreen } from './screens/Food';
import { SleepLogDialog } from './screens/Sleep';
import { StepsSheet } from './screens/Steps';
import { TodoScreen } from './screens/Todo';
import { CaloriesSheet, LogChip, LogKind } from './components/LogChips';
import { StudyScreen } from './screens/Study';
import { NotesScreen } from './screens/Notes';
import { Seg } from './components/ui';
import { BreatheScreen } from './screens/Breathe';
import { MeditateScreen } from './screens/Meditate';
import { HomeScreen } from './screens/Home';
import { Menu } from './screens/Menu';
import { WorkoutScreen } from './screens/Workout';
import { StoreProvider, useStore } from './store';

function Main() {
  const st = useStore();
  const { ready, openPro, mood } = st;
  useAutoBackup(); // backs up quietly when the app goes to the background (Pro, signed in)
  const [moodDone, setMoodDone] = useState(false);
  const insets = useSafeAreaInsets();
  const [splash, setSplash] = useState(true);
  const [tab, setTab] = useState<Tab>('home');
  const [adding, setAdding] = useState<'' | 'habit' | 'task'>('');
  const [manual, setManual] = useState(false);
  const [menu, setMenu] = useState(false);
  const [menuEdit, setMenuEdit] = useState<Habit | null>(null);
  const [burn, setBurn] = useState(false);
  const [recipeAdd, setRecipeAdd] = useState(0);
  const [focusAsk, setFocusAsk] = useState(0);
  const [workoutPlay, setWorkoutPlay] = useState(0);
  const [workoutPlan, setWorkoutPlan] = useState(0);
  const [calmPlay, setCalmPlay] = useState(0);
  const [breathePlay, setBreathePlay] = useState(0);
  const [todoAdd, setTodoAdd] = useState(0);
  const [logOpen, setLogOpen] = useState<LogKind | ''>(''); // the Sleep, Calories or Steps sheet
  const [cardAdd, setCardAdd] = useState(0);
  const [studyView, setStudyView] = useState<'pomo' | 'cards'>('pomo');
  const [workView, setWorkView] = useState<'timer' | 'notes'>('timer');
  const desk_ = tab === 'study' || tab === 'focus';
  const timerOn = (tab === 'study' && studyView === 'pomo') || (tab === 'focus' && workView === 'timer');
  // The last page open in each section, so the nav returns you there.
  const [lastIn, setLastIn] = useState<Record<Group, Tab>>({ home: 'home', workout: 'workout', calm: 'meditate', pomodoro: 'focus', track: 'recipes' });
  const done = useCallback(() => setSplash(false), []);

  const bottom = NAV_H + insets.bottom + 24; // room for the nav
  const navSpace = NAV_H + insets.bottom + 12;
  const DOCK = 50; // Home's Explore chip sits just above the nav
  const go = (t: Tab) => {
    // Sleep, Calories and Steps are sheets now, not screens
    if (t === 'sleep' || t === 'food' || t === 'steps') { setLogOpen(t); return; }
    setTab(t);
    const g = (Object.keys(GROUPS) as Group[]).find((k) => GROUPS[k].includes(t));
    if (g) setLastIn((l) => ({ ...l, [g]: t }));
  };
  // Home always opens Home itself; the others return to the page last open in them.
  const onGroup = (g: Group) => setTab(g === 'home' ? 'home' : lastIn[g]);

  // The add button on Habits, To-do and Food. Workout starts from its orb, Focus from its play button.
  const [habitAsk, setHabitAsk] = useState(0); // the nav's habits button: add one, or choose add or edit
  const addItem = (task: boolean) => {
    const count = st.habits.habits.filter((h) => isTask(h) === task).length;
    if (!st.pro && count >= FREE_ITEMS) openPro(task ? content.pro.taskLimit : content.pro.habitLimit);
    else setAdding(task ? 'task' : 'habit');
  };
  // The round button beside the nav: + where you can add something, play on Focus and Workout,
  // and on Home a + that offers habit, to-do, workout plan or recipe.
  const fab = (() => {
    // Home with habits: a + that adds one, or offers Add a habit / Edit habits
    if (tab === 'home') return st.habits.habits.some((h) => !isTask(h)) ? { label: content.nav.habit, icon: 'plus', run: () => setHabitAsk((n) => n + 1) } : null;
    if (tab === 'todo') return { label: content.essentials.addTodo, icon: 'plus', run: () => setTodoAdd((n) => n + 1) };
    if (tab === 'study' || tab === 'focus') return { label: content.fab.startFocus, icon: 'play', run: () => setFocusAsk((n) => n + 1) };
    if (tab === 'workout') return { label: content.fab.startWorkout, icon: 'play', run: () => setWorkoutPlay((n) => n + 1) };
    if (tab === 'recipes') return { label: content.fab.addRecipe, icon: 'plus', run: () => setRecipeAdd((n) => n + 1) };
    if (tab === 'meditate') return { label: content.fab.startMeditate, icon: 'play', run: () => setCalmPlay((n) => n + 1) };
    if (tab === 'breathe') return { label: content.fab.startMeditate, icon: 'play', run: () => setBreathePlay((n) => n + 1) };
    return null;
  })();



  // The log chip above the nav: Steps on Workout, Sleep on Calm, Calories on Nutrition
  const chipFor: LogKind | null = tab === 'workout' ? 'steps' : tab === 'meditate' || tab === 'breathe' ? 'sleep' : tab === 'recipes' ? 'food' : null;

  // With no nav on Home, the back button on any other tab returns there.
  useBack(() => setTab('home'), ready && tab !== 'home');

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
          {tab !== 'home' ? <TopBar tab={tab} onTab={go} onMenu={() => setMenu(true)} /> : null}
          <Animated.View style={styles.body}>
            <View style={page('home')} pointerEvents={pe('home')} {...ax('home')}><HomeScreen onOpen={go} onLog={setLogOpen} onMenu={() => setMenu(true)} onAddHabit={() => addItem(false)} habitAsk={habitAsk} top={insets.top + 10} bottom={bottom} /></View>
            <View style={page('focus')} pointerEvents={pe('focus')} {...ax('focus')}><FocusScreen visible={tab === 'focus'} bottom={navSpace} ask={focusAsk} /></View>
            <View style={page('todo')} pointerEvents={pe('todo')} {...ax('todo')}><TodoScreen add={todoAdd} bottom={bottom} /></View>
            <View style={page('workout')} pointerEvents={pe('workout')} {...ax('workout')}><WorkoutScreen play={workoutPlay} plan={workoutPlan} burn={burn} setBurn={setBurn} bottom={navSpace} /></View>
            <View style={page('meditate')} pointerEvents={pe('meditate')} {...ax('meditate')}><MeditateScreen play={calmPlay} bottom={navSpace} visible={tab === 'meditate'} onTab={go} /></View>
            <View style={page('breathe')} pointerEvents={pe('breathe')} {...ax('breathe')}><BreatheScreen play={breathePlay} bottom={navSpace} visible={tab === 'breathe'} onTab={go} /></View>
            <View style={page('recipes')} pointerEvents={pe('recipes')} {...ax('recipes')}><FoodScreen mode="recipes" add={recipeAdd} bottom={bottom} /></View>
          </Animated.View>
          <FocusPill show={tab !== 'focus'} onOpen={() => go('focus')} lift={tab === 'home' ? insets.bottom + 14 + DOCK : NAV_H + 14 + (chipFor ? 54 : 0)} />
          {chipFor ? <LogChip kind={chipFor} variant="pill" onPress={() => setLogOpen(chipFor)} bottom={NAV_H + insets.bottom + 6} /> : null}
          <BottomNav tab={tab} onGroup={onGroup} add={fab} bar={tab !== 'home'} />
          {logOpen === 'sleep' ? <SleepLogDialog onClose={() => setLogOpen('')} /> : null}
          {logOpen === 'steps' ? <StepsSheet onClose={() => setLogOpen('')} /> : null}
          {logOpen === 'food' ? <CaloriesSheet onClose={() => setLogOpen('')} /> : null}
          {/* adding a habit: pick a goal, or make one by hand */}
          {adding === 'habit' ? <GoalSheet onClose={() => setAdding('')} onManual={() => setManual(true)} /> : null}
          {manual ? <HabitSheet habit={null} task={false} onClose={() => setManual(false)} /> : null}
          {menu ? <Menu onClose={() => setMenu(false)} onEditHabit={setMenuEdit} /> : null}
          {menuEdit ? <HabitSheet key={menuEdit.id} habit={menuEdit} task={isTask(menuEdit)} onClose={() => setMenuEdit(null)} /> : null}
        </>
      ) : null}
      {ready && !splash && !moodDone && !mood[today()] ? <MoodCheck onDone={() => setMoodDone(true)} /> : null}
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
  hidden: { opacity: 0, transform: [{ translateX: 100000 }] },
});
