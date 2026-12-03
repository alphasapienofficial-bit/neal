// Revybe: Home (habits and to-dos), Focus, Workout and Food, with a centre button that follows the screen.
import React, { useCallback, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SystemBars } from 'react-native-edge-to-edge';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop, BottomNav, Fab, NAV_H, TopBar } from './components/Chrome';
import { FREE_ITEMS, HabitSheet } from './components/HabitSheet';
import { Confetti, ConfirmDialog, Toast } from './components/Overlays';
import { PortalHost } from './components/Portal';
import { Splash } from './components/Splash';
import { content } from './constants/content';
import { Habit, Tab } from './constants/types';
import { greeting } from './helpers/dates';
import { isTask } from './helpers/habits';
import { FocusScreen } from './screens/Focus';
import { FoodScreen } from './screens/Food';
import { HomeScreen, HomeTab } from './screens/Home';
import { Menu } from './screens/Menu';
import { ProSheet } from './screens/Pro';
import { WorkoutScreen } from './screens/Workout';
import { StoreProvider, useStore } from './store';

const ORDER: Tab[] = ['home', 'focus', 'workout', 'food'];

function Main() {
  const { ready, habits, pro, openPro } = useStore();
  const insets = useSafeAreaInsets();
  const [splash, setSplash] = useState(true);
  const [tab, setTabNow] = useState<Tab>('home');
  const { width } = useWindowDimensions();
  // Tabs slide: the new one comes in from the side of its nav position, the old one slides out.
  const xs = useRef(Object.fromEntries(ORDER.map((t) => [t, new Animated.Value(0)])) as Record<Tab, Animated.Value>).current;
  const [shown, setShown] = useState<Tab[]>(['home']);
  const setTab = (t: Tab) => {
    if (t === tab) return;
    const d = ORDER.indexOf(t) > ORDER.indexOf(tab) ? 1 : -1, from = tab;
    xs[t].setValue(d * width);
    setShown([from, t]);
    setTabNow(t);
    const ease = Easing.bezier(0.25, 0.8, 0.25, 1);
    Animated.parallel([
      Animated.timing(xs[from], { toValue: -d * width * 0.35, duration: 300, easing: ease, useNativeDriver: true }),
      Animated.timing(xs[t], { toValue: 0, duration: 300, easing: ease, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (!finished) return;
      setShown([t]);
      xs[from].setValue(0);
    });
  };
  const [homeSub, setHomeSub] = useState<HomeTab>('habits');
  const [adding, setAdding] = useState<'' | 'habit' | 'task'>('');
  const [menu, setMenu] = useState(false);
  const [menuEdit, setMenuEdit] = useState<Habit | null>(null);
  const [burn, setBurn] = useState(false);
  const [foodAdd, setFoodAdd] = useState(0);
  const done = useCallback(() => setSplash(false), []);

  const bottom = NAV_H + insets.bottom + 90; // room for the nav and the add button
  const navSpace = NAV_H + insets.bottom + 12;
  const title = tab === 'home' ? content.greet[greeting()] : content.titles[tab];

  // The add button on Home (habits or to-dos) and Food. Workout starts from its orb, Focus from its play button.
  const fab = (() => {
    if (tab === 'food') return { label: content.fab.addFood, run: () => setFoodAdd((n) => n + 1) };
    if (tab !== 'home') return null;
    const task = homeSub === 'todo';
    return {
      label: task ? content.fab.addTask : content.fab.addHabit,
      run: () => {
        const count = habits.habits.filter((h) => isTask(h) === task).length;
        if (!pro && count >= FREE_ITEMS) openPro(task ? content.pro.taskLimit : content.pro.habitLimit);
        else setAdding(task ? 'task' : 'habit');
      },
    };
  })();

  const page = (t: Tab) => [styles.page, !shown.includes(t) && styles.hidden, { transform: [{ translateX: xs[t] }] }, t === tab && { zIndex: 1 }];

  return (
    <View style={styles.root}>
      <SystemBars style="light" />
      <Backdrop />
      {ready ? (
        <>
          <TopBar title={title} onMenu={() => setMenu(true)} />
          <View style={styles.body}>
            <Animated.View style={page('home')}>
              <HomeScreen sub={homeSub} setSub={setHomeSub} adding={adding} setAdding={setAdding} bottom={bottom}
                go={(t) => setTab(t)} openBurn={() => { setTab('workout'); setBurn(true); }} />
            </Animated.View>
            <Animated.View style={page('focus')}><FocusScreen visible={tab === 'focus'} bottom={navSpace} /></Animated.View>
            <Animated.View style={page('workout')}><WorkoutScreen play={0} burn={burn} setBurn={setBurn} bottom={navSpace} /></Animated.View>
            <Animated.View style={page('food')}><FoodScreen add={foodAdd} bottom={bottom} /></Animated.View>
          </View>
          {fab ? <Fab label={fab.label} onPress={fab.run} /> : null}
          <BottomNav tab={tab} onTab={setTab} />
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
  body: { flex: 1, overflow: 'hidden' },
  page: { ...StyleSheet.absoluteFillObject },
  hidden: { display: 'none' },
});
