// Revybe: Home (what to do today), Habits, To-do, Focus, Workout and Food.
import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SystemBars } from 'react-native-edge-to-edge';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop, BottomNav, Fab, NAV_H, TopBar } from './components/Chrome';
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
import { FoodScreen, FoodTab } from './screens/Food';
import { HabitsScreen } from './screens/Habits';
import { HomeScreen, StartAction } from './screens/Home';
import { Menu } from './screens/Menu';
import { WorkoutScreen } from './screens/Workout';
import { StoreProvider, useStore } from './store';

function Main() {
  const { ready, habits, pro, openPro, mood, setDesk } = useStore();
  const [moodDone, setMoodDone] = useState(false);
  const insets = useSafeAreaInsets();
  const [splash, setSplash] = useState(true);
  const [tab, setTab] = useState<Tab>('home');
  const [adding, setAdding] = useState<'' | 'habit' | 'task'>('');
  const [menu, setMenu] = useState(false);
  const [menuEdit, setMenuEdit] = useState<Habit | null>(null);
  const [burn, setBurn] = useState(false);
  const [foodAdd, setFoodAdd] = useState(0);
  const [focusAsk, setFocusAsk] = useState(0);
  const [foodTab, setFoodTab] = useState<FoodTab>('tracker');
  const done = useCallback(() => setSplash(false), []);

  const bottom = NAV_H + insets.bottom + 90; // room for the nav and the add button
  const navSpace = NAV_H + insets.bottom + 12;
  const title = content.titles[tab];

  // The add button on Habits, To-do and Food. Workout starts from its orb, Focus from its play button.
  const fab = (() => {
    if (tab === 'food') return { label: content.fab.addFood, run: () => setFoodAdd((n) => n + 1) };
    if (tab !== 'habits' && tab !== 'todo') return null;
    const task = tab === 'todo';
    return {
      label: task ? content.fab.addTask : content.fab.addHabit,
      run: () => {
        const count = habits.habits.filter((h) => isTask(h) === task).length;
        if (!pro && count >= FREE_ITEMS) openPro(task ? content.pro.taskLimit : content.pro.habitLimit);
        else setAdding(task ? 'task' : 'habit');
      },
    };
  })();

  // Where each Home choice leads.
  const start = (a: StartAction) => {
    if (a === 'habit') { setTab('habits'); setTimeout(() => setAdding('habit'), 250); }
    else if (a === 'track') setTab('habits');
    else if (a === 'todo') { setTab('todo'); setTimeout(() => setAdding('task'), 250); }
    else if (a === 'workout') setTab('workout');
    else if (a === 'calories') { setFoodTab('tracker'); setTab('food'); }
    else if (a === 'cook') { setFoodTab('recipes'); setTab('food'); }
    else { setDesk((d) => { d.view = a === 'work' ? 'work' : 'study'; }); setTab('focus'); setTimeout(() => setFocusAsk((n) => n + 1), 250); }
  };

  // With no nav on Home, the back button on any other tab returns there.
  useBack(() => setTab('home'), ready && tab !== 'home');

  const page = (t: Tab) => [styles.page, tab !== t && styles.hidden];

  return (
    <View style={styles.root}>
      <SystemBars style="light" />
      <Backdrop />
      {ready ? (
        <>
          {tab !== 'home' ? <TopBar title={title} sub={(content.subs as Record<string, string>)[tab]} onMenu={() => setMenu(true)} /> : null}
          <View style={styles.body}>
            <View style={page('home')}><HomeScreen onGo={start} onMenu={() => setMenu(true)} top={insets.top + 12} bottom={insets.bottom + 24} /></View>
            <View style={page('habits')}><HabitsScreen task={false} adding={adding} setAdding={setAdding} bottom={bottom} /></View>
            <View style={page('todo')}><HabitsScreen task adding={adding} setAdding={setAdding} bottom={bottom} /></View>
            <View style={page('focus')}><FocusScreen visible={tab === 'focus'} bottom={navSpace} ask={focusAsk} /></View>
            <View style={page('workout')}><WorkoutScreen play={0} burn={burn} setBurn={setBurn} bottom={navSpace} /></View>
            <View style={page('food')}><FoodScreen add={foodAdd} tab={foodTab} setTab={setFoodTab} bottom={bottom} /></View>
          </View>
          {fab ? <Fab label={fab.label} onPress={fab.run} /> : null}
          {tab !== 'home' ? <BottomNav tab={tab} onTab={setTab} /> : null}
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

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  body: { flex: 1 },
  page: { ...StyleSheet.absoluteFillObject },
  hidden: { display: 'none' },
});
