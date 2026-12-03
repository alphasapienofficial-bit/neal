// Revybe: Home (habits and to-dos), Focus, Workout and Food, with a centre button that follows the screen.
import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SystemBars } from 'react-native-edge-to-edge';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop, BottomNav, NAV_H, TopBar } from './components/Chrome';
import { FREE_ITEMS, HabitSheet } from './components/HabitSheet';
import { Confetti, ConfirmDialog, Toast } from './components/Overlays';
import { PortalHost } from './components/Portal';
import { Splash } from './components/Splash';
import { content } from './constants/content';
import { Habit, Tab } from './constants/types';
import { greeting } from './helpers/dates';
import { isTask } from './helpers/habits';
import { FocusBar, FocusScreen, isIdle, useFocusActions } from './screens/Focus';
import { FoodScreen, FoodTab } from './screens/Food';
import { HomeScreen, HomeTab } from './screens/Home';
import { Menu } from './screens/Menu';
import { ProSheet } from './screens/Pro';
import { WorkoutScreen } from './screens/Workout';
import { StoreProvider, useStore } from './store';

function Main() {
  const { ready, habits, pro, openPro, focus } = useStore();
  const insets = useSafeAreaInsets();
  const [splash, setSplash] = useState(true);
  const [tab, setTab] = useState<Tab>('home');
  const [homeSub, setHomeSub] = useState<HomeTab>('habits');
  const [foodSub, setFoodSub] = useState<FoodTab>('recipes');
  const [adding, setAdding] = useState<'' | 'habit' | 'task'>('');
  const [menu, setMenu] = useState(false);
  const [menuEdit, setMenuEdit] = useState<Habit | null>(null);
  const [burn, setBurn] = useState(false);
  const [play, setPlay] = useState(0);
  const [foodAdd, setFoodAdd] = useState(0);
  const [picking, setPicking] = useState(false);
  const focusAct = useFocusActions();
  const done = useCallback(() => setSplash(false), []);

  const bottom = NAV_H + insets.bottom + 28;
  const title = tab === 'home' ? content.greet[greeting()] : content.titles[tab];

  // What the centre button shows and does on each screen.
  const running = !!focus.end;
  const fab = (() => {
    if (tab === 'focus') return { icon: running ? 'pause' : 'play', label: running ? content.fab.pause : content.fab.start, run: () => (isIdle(focus) ? setPicking(true) : focusAct.toggle()) } as const;
    if (tab === 'workout') return { icon: 'play', label: content.fab.startWorkout, run: () => setPlay((n) => n + 1) } as const;
    if (tab === 'food') return { icon: 'plus', label: foodSub === 'recipes' ? content.fab.addRecipe : content.fab.addFood, run: () => setFoodAdd((n) => n + 1) } as const;
    const task = homeSub === 'todo';
    return {
      icon: 'plus', label: task ? content.fab.addTask : content.fab.addHabit,
      run: () => {
        const count = habits.habits.filter((h) => isTask(h) === task).length;
        if (!pro && count >= FREE_ITEMS) openPro(task ? content.pro.taskLimit : content.pro.habitLimit);
        else setAdding(task ? 'task' : 'habit');
      },
    } as const;
  })();

  const page = (t: Tab) => [styles.page, tab !== t && styles.hidden];

  return (
    <View style={styles.root}>
      <SystemBars style="light" />
      <Backdrop />
      {ready ? (
        <>
          <TopBar title={title} onMenu={() => setMenu(true)} />
          <View style={styles.body}>
            <View style={page('home')}>
              <HomeScreen sub={homeSub} setSub={setHomeSub} adding={adding} setAdding={setAdding} bottom={bottom}
                go={(t) => setTab(t)} openBurn={() => { setTab('workout'); setBurn(true); }} />
            </View>
            <View style={page('focus')}><FocusScreen visible={tab === 'focus'} bottom={bottom} picking={picking} setPicking={setPicking} /></View>
            <View style={page('workout')}><WorkoutScreen play={play} burn={burn} setBurn={setBurn} bottom={bottom} /></View>
            <View style={page('food')}><FoodScreen sub={foodSub} setSub={setFoodSub} add={foodAdd} bottom={bottom} /></View>
          </View>
          {tab === 'focus' && !isIdle(focus) ? <FocusBar onHome={() => setTab('home')} /> : <BottomNav tab={tab} onTab={setTab} fabIcon={fab.icon} fabLabel={fab.label} onFab={fab.run} />}
          {menu ? <Menu onClose={() => setMenu(false)} onEditHabit={setMenuEdit} /> : null}
          {menuEdit ? <HabitSheet key={menuEdit.id} habit={menuEdit} task={isTask(menuEdit)} onClose={() => setMenuEdit(null)} /> : null}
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
          <PortalHost tail={<><ProSheet /><ConfirmDialog /><Toast /><Confetti /></>}>
            <Main />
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
  hidden: { display: 'none' },
});
