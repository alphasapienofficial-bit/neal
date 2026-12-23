// One store for the whole app. Each part is saved on change; the UI channels (toast, confirm,
// Pro sheet, confetti) live here too so any screen can use them.
import notifee, { EventType } from '@notifee/react-native';
import React, { ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { applyAction, syncReminders } from '../api/notifications';
import { restorePurchases, showPaywall, startPurchases } from '../api/purchases';
import { content } from '../constants/content';
import { BoardItem, Desk, FlashCard, Note, SleepLog, FocusData, FoodData, GymData, HabitsData, MoodLog, MyRecipes, Prefs, Profile, CalmLog } from '../constants/types';
import { emptyFood, readFood } from '../helpers/food';
import { readFocus } from '../helpers/focus';
import { emptyGym, readGym } from '../helpers/gym';
import { emptyHabits, readHabits, tidy } from '../helpers/habits';
import { registerMine } from '../constants/exercises';
import { loadAll, save, StoreKey, wipeAll } from './storage';

export type Confirm = { title: string; text?: string; ok: string; danger?: boolean; onOk: () => void };
export type Success = { title: string; text?: string; ok?: string; alt?: { label: string; run: () => void }; dismiss?: boolean }; // dismiss: only a text Dismiss button
type Mut<T> = (draft: T) => T | void;

type Store = {
  ready: boolean;
  pro: boolean;
  habits: HabitsData;
  focus: FocusData;
  gym: GymData;
  food: FoodData;
  profile: Profile;
  recipes: MyRecipes;
  prefs: Prefs;
  setHabits: (fn: Mut<HabitsData>) => void;
  setFocus: (fn: Mut<FocusData>) => void;
  setGym: (fn: Mut<GymData>) => void;
  setFood: (fn: Mut<FoodData>) => void;
  setProfile: (fn: Mut<Profile>) => void;
  setRecipes: (fn: Mut<MyRecipes>) => void;
  mood: MoodLog;
  setMood: (fn: Mut<MoodLog>) => void;
  sleep: SleepLog;
  calm: CalmLog;
  setCalm: (fn: Mut<CalmLog>) => void;
  cards: FlashCard[];
  notes: Note[];
  setNotes: (fn: Mut<Note[]>) => void;
  setCards: (fn: Mut<FlashCard[]>) => void;
  setSleep: (fn: Mut<SleepLog>) => void;
  desk: Desk;
  setDesk: (fn: Mut<Desk>) => void;
  board: BoardItem[];
  setBoard: (fn: Mut<BoardItem[]>) => void;
  setPrefs: (fn: Mut<Prefs>) => void;
  wipe: () => Promise<void>;
  // UI channels
  toastMsg: { text: string; id: number; kind?: 'good' } | null;
  toast: (text: string, kind?: 'good') => void;
  confirmBox: Confirm | null;
  confirm: (c: Confirm) => void;
  closeConfirm: () => void;
  successBox: Success | null; // a centred "done" card with a tick, for things like a new plan
  success: (s: Success) => void;
  closeSuccess: () => void;
  openPro: (why?: string) => void; // opens RevenueCat's paywall straight away
  restore: () => void;
  party: number;
  celebrate: () => void;
};

// The store is shared through a small subscription instead of a context, so a component only redraws when
// a part of the store it read while drawing changes (ticking a habit no longer redraws every screen).
// Each component draws from its own snapshot of the store, kept in React state. It moves to the newest
// store only through that state, so React always knows when what a component read has changed. (Reading
// the shared store directly while drawing broke React's bookkeeping: a draw React threw away could leave
// effects believing they had already seen new values, which froze timers.)
let current: Store | null = null;
const subs = new Set<() => void>();
export function useStore(): Store {
  const [snap, setSnap] = useState<Store | null>(current);
  const snapRef = useRef(snap);
  snapRef.current = snap;
  const used = useRef(new Set<string>()); // what the last committed draw read
  const reading = useRef(new Set<string>()); // filled during the current draw
  const tracking = useRef(true);
  tracking.current = true;
  reading.current = new Set();
  // Moves to the newest store if anything this component reads has changed.
  const sync = useRef(() => {});
  sync.current = () => {
    const next = current, prev = snapRef.current;
    if (!next || prev === next) return;
    for (const k of used.current) if ((prev as any)?.[k] !== (next as any)[k]) { setSnap(next); return; } // eslint-disable-line @typescript-eslint/no-explicit-any
  };
  useLayoutEffect(() => {
    tracking.current = false; // reads in event handlers are not tracked
    used.current = reading.current;
    sync.current();
  });
  useEffect(() => {
    const check = () => sync.current();
    subs.add(check);
    return () => { subs.delete(check); };
  }, []);
  return useMemo(() => new Proxy({} as Store, {
    // while drawing: this component's snapshot; anywhere else (taps, timers): the newest store
    get: (_, k: string | symbol) => {
      if (tracking.current) { reading.current.add(String(k)); return ((snapRef.current ?? current) as any)?.[k]; } // eslint-disable-line @typescript-eslint/no-explicit-any
      return (current as any)?.[k]; // eslint-disable-line @typescript-eslint/no-explicit-any
    },
  }), []);
}

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const defaultPrefs: Prefs = { pro: false, asked: false, sound: true };
const emptyDesk = (): Desk => ({ view: 'study', what: '', why: '', list: [] });
const readDesk = (o: any): Desk => (o && typeof o === 'object' && Array.isArray(o.list) ? { ...emptyDesk(), ...o } : emptyDesk());

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [habits, _setHabits] = useState<HabitsData>(emptyHabits());
  const [focus, _setFocus] = useState<FocusData>(readFocus(null, false));
  const [gym, _setGym] = useState<GymData>(emptyGym());
  registerMine(gym.mine); // your own exercises' muscle groups, for partOf
  const [food, _setFood] = useState<FoodData>(emptyFood());
  const [profile, _setProfile] = useState<Profile>({});
  const [recipes, _setRecipes] = useState<MyRecipes>({ add: [], del: [] });
  const [mood, _setMood] = useState<MoodLog>({});
  const [desk, _setDesk] = useState<Desk>(emptyDesk());
  const [sleep, _setSleep] = useState<SleepLog>({});
  const [calm, _setCalm] = useState<CalmLog>({});
  const [cards, _setCards] = useState<FlashCard[]>([]);
  const [notes, _setNotes] = useState<Note[]>([]);
  const [board, _setBoard] = useState<BoardItem[]>([]);
  const [prefs, _setPrefs] = useState<Prefs>(defaultPrefs);
  const [toastMsg, setToast] = useState<Store['toastMsg']>(null);
  const [confirmBox, setConfirm] = useState<Confirm | null>(null);
  const [successBox, setSuccess] = useState<Success | null>(null);
  const [party, setParty] = useState(0);

  // A setter that clones, applies the change and saves.
  const make = <T,>(k: StoreKey, set: React.Dispatch<React.SetStateAction<T>>) => (fn: Mut<T>) =>
    set((prev) => {
      const draft = clone(prev);
      const next = (fn(draft) as T) || draft;
      save(k, next);
      return next;
    });
  const setHabits = useCallback(make<HabitsData>('habits', _setHabits), []); // eslint-disable-line react-hooks/exhaustive-deps
  const setFocus = useCallback(make<FocusData>('focus', _setFocus), []); // eslint-disable-line react-hooks/exhaustive-deps
  const setGym = useCallback(make<GymData>('gym', _setGym), []); // eslint-disable-line react-hooks/exhaustive-deps
  const setFood = useCallback(make<FoodData>('food', _setFood), []); // eslint-disable-line react-hooks/exhaustive-deps
  const setProfile = useCallback(make<Profile>('profile', _setProfile), []); // eslint-disable-line react-hooks/exhaustive-deps
  const setRecipes = useCallback(make<MyRecipes>('recipes', _setRecipes), []); // eslint-disable-line react-hooks/exhaustive-deps
  const setMood = useCallback(make<MoodLog>('mood', _setMood), []); // eslint-disable-line react-hooks/exhaustive-deps
  const setNotes = useCallback(make<Note[]>('notes', _setNotes), []); // eslint-disable-line react-hooks/exhaustive-deps
  const setCards = useCallback(make<FlashCard[]>('cards', _setCards), []); // eslint-disable-line react-hooks/exhaustive-deps
  const setSleep = useCallback(make<SleepLog>('sleep', _setSleep), []); // eslint-disable-line react-hooks/exhaustive-deps
  const setCalm = useCallback(make<CalmLog>('calm', _setCalm), []); // eslint-disable-line react-hooks/exhaustive-deps
  const setDesk = useCallback(make<Desk>('desk', _setDesk), []); // eslint-disable-line react-hooks/exhaustive-deps
  const setBoard = useCallback(make<BoardItem[]>('board', _setBoard), []); // eslint-disable-line react-hooks/exhaustive-deps
  const setPrefs = useCallback(make<Prefs>('prefs', _setPrefs), []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load once.
  useEffect(() => {
    loadAll().then((all) => {
      const p: Prefs = { ...defaultPrefs, ...(all.prefs || {}) };
      const h = readHabits(all.habits);
      tidy(h);
      _setHabits(h);
      _setFocus(readFocus(all.focus, p.pro));
      _setGym(readGym(all.gym));
      _setFood(readFood(all.food));
      _setProfile(all.profile && typeof all.profile === 'object' ? all.profile : {});
      _setMood(all.mood && typeof all.mood === 'object' ? all.mood : {});
      _setDesk(readDesk(all.desk));
      _setSleep(all.sleep && typeof all.sleep === 'object' ? all.sleep : {});
      _setCalm(all.calm && typeof all.calm === 'object' ? all.calm : {});
      _setCards(Array.isArray(all.cards) ? all.cards : []);
      _setNotes(Array.isArray(all.notes) ? all.notes : []);
      _setBoard(Array.isArray(all.board) ? all.board : []);
      _setRecipes(all.recipes && Array.isArray(all.recipes.add) ? { add: all.recipes.add, del: all.recipes.del || [] } : { add: [], del: [] });
      _setPrefs(p);
      setReady(true);
      // Pro follows RevenueCat. A new install (no prefs yet) or a phone that had Pro looks for past purchases once.
      startPurchases((on) => setPrefs((d) => { d.pro = on; }), !all.prefs || p.pro);
    });
  }, [setPrefs]);

  // Reminders follow the habits.
  const firstSync = useRef(true);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => syncReminders(habits), firstSync.current ? 1500 : 600);
    firstSync.current = false;
    return () => clearTimeout(t);
  }, [habits, ready]);

  // Done or Snooze pressed on a notification while the app is open.
  useEffect(() => notifee.onForegroundEvent(async ({ type, detail }) => {
    if (type !== EventType.ACTION_PRESS) return;
    const data = await applyAction(detail);
    if (data) _setHabits(data);
  }), []);

  // Coming back to the app: reload habits (a notification may have changed them) and drop old to-dos.
  useEffect(() => {
    const sub = AppState.addEventListener('change', async (s) => {
      if (s !== 'active') return;
      const all = await loadAll();
      const h = readHabits(all.habits);
      tidy(h);
      _setHabits(h);
    });
    return () => sub.remove();
  }, []);

  const toastId = useRef(0);
  const toast = useCallback((text: string, kind?: 'good') => setToast({ text, id: ++toastId.current, kind }), []);
  const confirm = useCallback((c: Confirm) => setConfirm(c), []);
  const closeConfirm = useCallback(() => setConfirm(null), []);
  const success = useCallback((x: Success) => setSuccess(x), []);
  const closeSuccess = useCallback(() => setSuccess(null), []);
  // Every Unlock Pro tap goes straight to the RevenueCat paywall for the default offering.
  const paywallOpen = useRef(false);
  const unlocked = useCallback(() => {
    setPrefs((p) => { p.pro = true; });
    setParty((n) => n + 1);
    toast(content.pro.welcome);
  }, [setPrefs, toast]);
  const openPro = useCallback(async (_why?: string) => {
    if (paywallOpen.current) return;
    paywallOpen.current = true;
    try {
      if (await showPaywall()) unlocked();
    } catch (e) {
      toast(content.pro.failed);
    }
    paywallOpen.current = false;
  }, [toast, unlocked]);
  const restore = useCallback(async () => {
    try {
      if (await restorePurchases()) unlocked(); else toast(content.pro.notFound);
    } catch (e) {
      toast(content.pro.failed);
    }
  }, [toast, unlocked]);
  const celebrate = useCallback(() => setParty((n) => n + 1), []);

  const wipe = useCallback(async () => {
    await wipeAll();
    _setHabits(emptyHabits());
    _setGym(emptyGym());
    _setFood(emptyFood());
    _setProfile({});
    _setRecipes({ add: [], del: [] });
    _setMood({});
    _setCalm({});
    _setDesk(emptyDesk());
    _setSleep({});
    _setCards([]);
    _setNotes([]);
    _setBoard([]);
    _setFocus(readFocus(null, false));
  }, []);

  const value = useMemo<Store>(() => ({
    ready, pro: prefs.pro, habits, focus, gym, food, profile, recipes, prefs,
    setHabits, setFocus, setGym, setFood, setProfile, setRecipes, setPrefs, wipe, mood, setMood, sleep, setSleep, calm, setCalm, cards, setCards, notes, setNotes, desk, setDesk, board, setBoard,
    toastMsg, toast, confirmBox, confirm, closeConfirm, successBox, success, closeSuccess, openPro, restore, party, celebrate,
  }), [ready, prefs, habits, focus, gym, food, profile, recipes, mood, setMood, sleep, setSleep, calm, setCalm, cards, setCards, notes, setNotes, desk, setDesk, board, setBoard, toastMsg, confirmBox, successBox, party, setHabits, setFocus, setGym, setFood, setProfile, setRecipes, setPrefs, wipe, toast, confirm, closeConfirm, success, closeSuccess, openPro, restore, celebrate]);

  current = value; // children drawn in this pass read the new values
  useLayoutEffect(() => { subs.forEach((f) => f()); }, [value]);
  return <>{children}</>;
}
