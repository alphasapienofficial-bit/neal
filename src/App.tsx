// Revybe: Home (what to do today), Habits, To-do, Focus, Workout and Food.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { SystemBars } from 'react-native-edge-to-edge';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop, BottomNav, Group, GROUPS, NAV_H, TopBar } from './components/Chrome';
import { Dialog } from './components/Dialog';
import { Loader } from './components/Loader';
import { Icon } from './components/Icon';
import { Press } from './components/Press';
import { Txt } from './components/Txt';
import { colors, th } from './constants/theme';
import { FREE_ITEMS, HabitSheet } from './components/HabitSheet';
import { Confetti, ConfirmDialog, Toast } from './components/Overlays';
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
import { SleepScreen } from './screens/Sleep';
import { StudyScreen } from './screens/Study';
import { NotesScreen } from './screens/Notes';
import { Seg } from './components/ui';
import { HabitsScreen } from './screens/Habits';
import { BreatheScreen, MeditateScreen } from './screens/Meditate';
import { HomeScreen, StartAction } from './screens/Home';
import { Menu } from './screens/Menu';
import { WorkoutScreen } from './screens/Workout';
import { StoreProvider, useStore } from './store';

function Main() {
  const { ready, habits, pro, openPro, mood } = useStore();
  const [moodDone, setMoodDone] = useState(false);
  const insets = useSafeAreaInsets();
  const [splash, setSplash] = useState(true);
  const [tab, setTab] = useState<Tab>('home');
  const [adding, setAdding] = useState<'' | 'habit' | 'task'>('');
  const [menu, setMenu] = useState(false);
  const [menuEdit, setMenuEdit] = useState<Habit | null>(null);
  const [burn, setBurn] = useState(false);
  const [foodAdd, setFoodAdd] = useState(0);
  const [recipeAdd, setRecipeAdd] = useState(0);
  const [focusAsk, setFocusAsk] = useState(0);
  const [workoutPlay, setWorkoutPlay] = useState(0);
  const [workoutPlan, setWorkoutPlan] = useState(0);
  const [addMenu, setAddMenu] = useState(false);
  const [sleepLog, setSleepLog] = useState(0);
  const [calmPlay, setCalmPlay] = useState(0);
  const [breathePlay, setBreathePlay] = useState(0);
  const [cardAdd, setCardAdd] = useState(0);
  const [studyView, setStudyView] = useState<'pomo' | 'cards'>('pomo');
  const [workView, setWorkView] = useState<'timer' | 'notes'>('timer');
  const desk_ = tab === 'study' || tab === 'focus';
  const timerOn = (tab === 'study' && studyView === 'pomo') || (tab === 'focus' && workView === 'timer');
  // The last page open in each section, so the nav returns you there.
  const [lastIn, setLastIn] = useState<Record<Group, Tab>>({ home: 'home', habits: 'habits', workout: 'workout', pomodoro: 'study', meditate: 'meditate', food: 'food', recipes: 'recipes', sleep: 'sleep' });
  const done = useCallback(() => setSplash(false), []);

  const bottom = NAV_H + insets.bottom + 24; // room for the nav
  const navSpace = NAV_H + insets.bottom + 12;
  const title = content.titles[tab];
  const go = (t: Tab) => {
    setTab(t);
    const g = (Object.keys(GROUPS) as Group[]).find((k) => GROUPS[k].includes(t));
    if (g) setLastIn((l) => ({ ...l, [g]: t }));
  };
  const onGroup = (g: Group) => setTab(lastIn[g]);

  // The add button on Habits, To-do and Food. Workout starts from its orb, Focus from its play button.
  const addItem = (task: boolean) => {
    const count = habits.habits.filter((h) => isTask(h) === task).length;
    if (!pro && count >= FREE_ITEMS) openPro(task ? content.pro.taskLimit : content.pro.habitLimit);
    else setAdding(task ? 'task' : 'habit');
  };
  // The round button beside the nav: + where you can add something, play on Focus and Workout,
  // and on Home a + that offers habit, to-do, workout plan or recipe.
  const fab = (() => {
    if (tab === 'home') return { label: content.start.addTitle, icon: 'plus', run: () => setAddMenu(true) };
    if (tab === 'study' && studyView === 'cards') return { label: content.flash.add, icon: 'plus', run: () => setCardAdd((n) => n + 1) };
    if (tab === 'focus' && workView === 'notes') return null;
    if (tab === 'study' || tab === 'focus') return { label: content.fab.startFocus, icon: 'play', run: () => setFocusAsk((n) => n + 1) };
    if (tab === 'workout') return { label: content.fab.startWorkout, icon: 'play', run: () => setWorkoutPlay((n) => n + 1) };
    if (tab === 'food') return { label: content.fab.addFood, icon: 'plus', run: () => setFoodAdd((n) => n + 1) };
    if (tab === 'recipes') return { label: content.fab.addRecipe, icon: 'plus', run: () => setRecipeAdd((n) => n + 1) };
    if (tab === 'meditate') return { label: content.fab.startMeditate, icon: 'play', run: () => setCalmPlay((n) => n + 1) };
    if (tab === 'breathe') return { label: content.fab.startMeditate, icon: 'play', run: () => setBreathePlay((n) => n + 1) };
    if (tab === 'sleep') return { label: content.sleep.logLast, icon: 'plus', run: () => setSleepLog((n) => n + 1) };
    if (tab !== 'habits' && tab !== 'todo') return null;
    const task = tab === 'todo';
    return { label: task ? content.fab.addTask : content.fab.addHabit, icon: 'plus', run: () => addItem(task) };
  })();

  // Where each Home choice leads.
  const start = (a: StartAction) => {
    if (a === 'habit') { go('habits'); setTimeout(() => setAdding('habit'), 1050); }
    else if (a === 'track') go('habits');
    else if (a === 'sleep') go('sleep');
    else if (a === 'meditate') go('meditate');
    else if (a === 'pomodoro') { setStudyView('pomo'); go('study'); }
    else if (a === 'todo') { go('todo'); setTimeout(() => setAdding('task'), 1050); }
    else if (a === 'workout') go('workout');
    else if (a === 'calories') go('food');
    else if (a === 'cook') go('recipes');
    else if (a === 'study') { setStudyView('pomo'); go('study'); }
    else { setWorkView('timer'); go('focus'); setTimeout(() => setFocusAsk((n) => n + 1), 1050); }
  };

  // With no nav on Home, the back button on any other tab returns there.
  useBack(() => setTab('home'), ready && tab !== 'home');

  const page = (t: Tab) => [styles.page, tab !== t && styles.hidden];
  // Each screen fades and rises in a little when it opens.
  const fade = useRef(new Animated.Value(1)).current;
  const [loader, setLoader] = useState(0); // a new loader each time the screen changes
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false; else setLoader((n) => n + 1);
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 280, delay: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [tab, fade]);

  return (
    <View style={styles.root}>
      <SystemBars style="light" hidden={{ statusBar: true, navigationBar: false }} />
      <Backdrop />
      {ready ? (
        <>
          {tab !== 'home' ? <Animated.View style={{ opacity: fade }}><TopBar title={title} sub={content.subs[tab]} tab={tab} onTab={go} /></Animated.View> : null}
          <Animated.View style={[styles.body, { opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>
            <View style={page('home')}><HomeScreen onGo={start} onMenu={() => setMenu(true)} onRecipes={() => go('recipes')} top={insets.top + 44} bottom={bottom} /></View>
            <View style={page('habits')}><HabitsScreen task={false} adding={adding} setAdding={setAdding} bottom={bottom} /></View>
            <View style={page('todo')}><HabitsScreen task adding={adding} setAdding={setAdding} bottom={bottom} /></View>
            {/* Study (Pomodoro | Flashcards) and Work (Focus time | Notes) share one timer */}
            <View style={[styles.page, !desk_ && styles.hidden]}>
              <View style={appStyles.inner}>
                {tab === 'study' ? (
                  <Seg<'pomo' | 'cards'> value={studyView} onChange={setStudyView} items={[{ id: 'pomo', label: content.desk2.pomodoro }, { id: 'cards', label: content.desk2.flashcards }]} />
                ) : (
                  <Seg<'timer' | 'notes'> value={workView} onChange={setWorkView} items={[{ id: 'timer', label: content.desk2.focusTime }, { id: 'notes', label: content.desk2.notes }]} />
                )}
              </View>
              <View style={[appStyles.sub, !timerOn && styles.hidden]}><FocusScreen visible={timerOn} mode={tab === 'study' ? 'study' : 'work'} bottom={navSpace} ask={focusAsk} /></View>
              <View style={[appStyles.sub, !(tab === 'study' && studyView === 'cards') && styles.hidden]}><StudyScreen add={cardAdd} bottom={bottom} /></View>
              <View style={[appStyles.sub, !(tab === 'focus' && workView === 'notes') && styles.hidden]}><NotesScreen bottom={bottom} /></View>
            </View>
            <View style={page('workout')}><WorkoutScreen play={workoutPlay} plan={workoutPlan} burn={burn} setBurn={setBurn} bottom={navSpace} /></View>
            <View style={page('sleep')}><SleepScreen log={sleepLog} bottom={bottom} /></View>
            <View style={page('meditate')}><MeditateScreen play={calmPlay} bottom={bottom} /></View>
            <View style={page('breathe')}><BreatheScreen play={breathePlay} bottom={bottom} /></View>
            <View style={page('food')}><FoodScreen mode="calories" add={foodAdd} bottom={bottom} /></View>
            <View style={page('recipes')}><FoodScreen mode="recipes" add={recipeAdd} bottom={bottom} /></View>
          </Animated.View>
          <BottomNav tab={tab} onGroup={onGroup} add={fab} />
          {addMenu ? (
            <Dialog onClose={() => setAddMenu(false)} eyebrow={content.start.eyebrow} title={content.start.addTitle}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {([['habit', 'flame'], ['todo', 'check'], ['plan', 'dumbbell'], ['recipe', 'bowl']] as const).map(([k, ic]) => (
                  <Press key={k} to={0.95} style={appStyles.addTile} onPress={() => {
                    setAddMenu(false);
                    setTimeout(() => {
                      if (k === 'habit') { go('habits'); setTimeout(() => addItem(false), 1050); }
                      else if (k === 'todo') { go('todo'); setTimeout(() => addItem(true), 1050); }
                      else if (k === 'plan') { go('workout'); setTimeout(() => setWorkoutPlan((n) => n + 1), 1050); }
                      else { go('recipes'); setTimeout(() => setRecipeAdd((n) => n + 1), 1050); }
                    }, 220);
                  }} accessibilityLabel={content.start.add[k]}>
                    <View style={appStyles.addIc}><Icon name={ic} size={20} color={({ habit: '#4ADE80', todo: '#60A5FA', plan: '#FB923C' } as Record<string, string>)[k] || '#F87171'} /></View>
                    <Txt size={14} font="bold">{content.start.add[k]}</Txt>
                  </Press>
                ))}
              </View>
            </Dialog>
          ) : null}
          {loader ? <Loader key={loader} onDone={() => setLoader(0)} /> : null}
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
          <PortalHost tail={<><ConfirmDialog /><Toast /><Confetti /></>}>
            <Main />
          </PortalHost>
        </StoreProvider>
      </SafeAreaProvider>
    </KeyboardProvider>
  );
}

const appStyles = StyleSheet.create({
  inner: { paddingHorizontal: 20, paddingBottom: 12 },
  sub: { flex: 1 },
  addTile: { width: '47%', flexGrow: 1, gap: 10, padding: 16, borderRadius: 20, backgroundColor: th('rgba(255,255,255,0.05)'), borderWidth: 1, borderColor: th('rgba(255,255,255,0.1)') },
  addIc: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#050505', borderWidth: 1, borderColor: 'rgba(192,192,192,0.16)' },
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  body: { flex: 1 },
  page: { ...StyleSheet.absoluteFillObject },
  hidden: { display: 'none' },
});
