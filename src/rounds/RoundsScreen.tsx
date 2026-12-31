// Workout: Rounds. The glossy black orb starts it; the card flips over to ask what you'll use, a level and
// how many calories to burn, which sets the rounds. Each round runs four exercises back to back with a
// moving figure, a countdown (or a rep counter for weighted moves) and a calorie bar. The mix changes after
// every round. Change Mode holds the plan, level, exercise times and settings; the count chip opens history.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, AppState, Easing, FlatList, Image, NativeModules, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { ArrowLeft, ArrowRight, CalendarDays, Lock, Play, Check, ChevronRight, Clock, Dumbbell, Flame, Footprints, Layers, Repeat, Shuffle, Sparkles, Target, Timer, Trash2, Zap } from 'lucide-react-native';
import { goalReady } from '../screens/Food';
import { CURATED, CuratedPlan, FOCUS_TINT, planLocked, REST_MET, schedule, sessEst, Session } from './plans';
import { PlanScreen } from './PlanScreen';
import { MyPlanScreen, OwnPlan } from './MyPlanScreen';
import { Loader } from '../components/Loader';
import { WarmUp } from './WarmUp';
import { planCut, planPhoto } from './planImages';
import { PhotoTop } from './PhotoTop';
import { ART, BottomFade, Cutout, PlanBg } from './PlanArt';
import { fitSize } from './fit';
import { WalkScreen } from '../components/workout/Walk';
import { burntOn, manualOn, roundsKcal, roundsOn, walksKcal, walksOn } from '../helpers/gym';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { fmtK, MON, today, weekKeys, WEEK } from '../helpers/dates';
import { useStore } from '../store';
import { Icon } from '../components/Icon';
import { Portal } from '../components/Portal';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { Button } from '../components/Button';
import { BELOW_H, GlossOrb, OrbCount, startOrbSize } from '../components/StartFlow';
import { Tab } from '../constants/types';
import { Txt } from '../components/Txt';
import { useBack } from '../components/useBack';
import { NAV_H } from '../components/Chrome';
import {
  burn, Cfg, CUES, cur, LIB, perRound, suggestGoal, MyPlan, Quick, QUICK_MAX, quickEst, quickRound, dayTotals, dur, ease, emptyRounds, hasKit, KITS, kitOf, LIGHT, MET, PLANS, resetT, roundsWord, RoundsData, setT, shuffle, SWAP, target, WEIGHT,
} from './data';
import { Bar, EMBER, Figure, Ring, Slider } from './ui';

const R_ = content.rounds;
const Voice = NativeModules.Voice as undefined | { prepare: () => void; say: (t: string) => void; hush: () => void; beep: (f: number, ms: number) => void; keepAwake: (on: boolean) => void };
const READY = 5000; // a black screen counting 5 to 1 before each round; then each exercise is shown, and Next starts it
const COUNT = 0;
const FREE_LEVELS = 2; // levels 3 to 5 and the weights are Pro

type Run = { t: number[]; goal: number[]; ex: string[]; rest?: number; re?: number; resting?: number; ready: number; demo?: boolean; i: number; ms: number; secs: number; kcal: number; paused: boolean; sw?: number };
type Sess = { goal: number; rounds: number; done: number; kcal: number };

const PILL_H = 88;
// one curated plan: tinted by its focus, with its icon, name, and weeks · level
// Text over photos: a warm white, so light mode leaves it light
const ON_PHOTO = '#FFF4E8';

function CuratedCard({ p, i, w, onPress }: { p: CuratedPlan; i: number; w?: number; onPress: () => void }) {
  const { profile, pro } = useStore();
  const lock = planLocked(p, pro) ? <View style={styles.proBadge}><Lock size={11} color="#000000" strokeWidth={2.8} /><Txt size={10} font="bold" color="#000000">PRO</Txt></View> : null;
  const Ic = p.focus === 'strength' ? Dumbbell : p.focus === 'fat' ? Flame : Zap;
  const glow = ART[p.focus][2];
  const idx = CURATED.indexOf(p);
  const cut = planCut(idx, profile.sex), photo = planPhoto(idx, profile.sex);
  const words = (big: boolean) => (
    <View style={{ gap: 4 }}>
      <Txt size={fitSize(p.name, big ? (w || 300) * 0.55 : 124, big ? 19 : 16)} font="head" lh={1.2} numberOfLines={3} color={ON_PHOTO}>{p.name}</Txt>
      <Txt size={big ? 13 : 12} color="rgba(255,244,232,0.78)" numberOfLines={1}>{R_.planMeta(p.weeks, p.level) + (p.db ? ' · ' + R_.kitDb : '')}</Txt>
    </View>
  );
  if (w) { // View all: words on the left, the person on the right
    const H = 132;
    return (
      <Press onPress={onPress} to={0.97} style={[styles.planWide, { borderColor: glow + '66', width: w, height: H }]} accessibilityLabel={`${p.name}, ${R_.planMeta(p.weeks, p.level)}`}>
        <PlanBg focus={p.focus} id={`pw${i}`} w={w} h={H} />
        {cut ? <Cutout source={cut} h={H + 22} style={{ right: 4, top: 4 }} />
          : photo ? <PhotoTop source={photo} w={110} h={H} style={{ position: 'absolute', right: 0, top: 0 }} /> : null}
        <View style={{ flex: 1, gap: 10, maxWidth: '60%', justifyContent: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Ic size={24} color={glow} strokeWidth={2.4} />{lock}</View>
          {words(true)}
        </View>
      </Press>
    );
  }
  const CW = 150, CH = 212;
  return (
    <Press onPress={onPress} to={0.97} style={[styles.planCard, { borderColor: glow + '55' }]} accessibilityLabel={`${p.name}, ${R_.planMeta(p.weeks, p.level)}`}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: ART[p.focus][1] }]} />
      {/* the person fills the card over the plan's colour (or the photo, where there's no cut-out) */}
      {cut ? (
        <>
          <PlanBg focus={p.focus} id={`ph${i}`} w={CW} h={CH} />
          <Image source={cut} resizeMode="cover" style={{ position: 'absolute', left: 0, top: CH - Math.round((CW * 4) / 3) + 2, width: CW, height: Math.round((CW * 4) / 3) }} />
        </>
      ) : photo ? <PhotoTop source={photo} w={CW} h={CH} style={StyleSheet.absoluteFill} /> : null}
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id={`pf${i}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.35" stopColor="#000000" stopOpacity="0" />
            <Stop offset="0.68" stopColor="#000000" stopOpacity="0.6" />
            <Stop offset="1" stopColor="#000000" stopOpacity="0.95" />
          </LinearGradient>
          <LinearGradient id={`pt${i}`} x1="0" y1="0" x2="1" y2="0.6"><Stop offset="0" stopColor={glow} stopOpacity="0.22" /><Stop offset="0.6" stopColor={glow} stopOpacity="0" /></LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#pt${i})`} />
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#pf${i})`} />
      </Svg>
      <View style={[styles.planIcBadge, { borderColor: glow + '55' }]}><Ic size={15} color={glow} strokeWidth={2.4} /></View>
      {lock ? <View style={{ position: 'absolute', top: 12, right: 10 }}>{lock}</View> : null}
      <View style={{ flex: 1, justifyContent: 'flex-end', padding: 12 }}>{words(false)}</View>
    </Press>
  );
}

// The plan card's scene: the plan's colour deepening downwards, a warm sun setting behind a ridge at the
// top right, and an ember glow rising behind the button.
function HeroScene({ w, h, tint }: { w: number; h: number; tint: [string, string, string] }) {
  const sx = w * 0.82, sy = 108, r = Math.min(46, w * 0.13);
  const ridge = `M ${w * 0.42} ${sy + 78} C ${w * 0.56} ${sy + 64}, ${w * 0.66} ${sy + 40}, ${w * 0.78} ${sy - 2} L ${w * 0.84} ${sy + 4} C ${w * 0.9} ${sy + 14}, ${w * 0.96} ${sy + 18}, ${w + 2} ${sy + 22} L ${w + 2} ${sy + 150} L ${w * 0.42} ${sy + 150} Z`;
  return (
    <Svg width={w} height={h}>
      <Defs>
        <LinearGradient id="hsBg" x1="0" y1="0" x2="0.6" y2="1">
          <Stop offset="0" stopColor={tint[0]} stopOpacity="0.95" /><Stop offset="0.5" stopColor={tint[1]} /><Stop offset="1" stopColor="#0A0710" />
        </LinearGradient>
        <RadialGradient id="hsSunGlow" gradientUnits="userSpaceOnUse" cx={sx} cy={sy} r={r * 3.2}>
          <Stop offset="0" stopColor="#FF7A3D" stopOpacity="0.55" /><Stop offset="0.5" stopColor="#FF5B2E" stopOpacity="0.15" /><Stop offset="1" stopColor="#FF5B2E" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="hsSun" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFD27A" /><Stop offset="0.6" stopColor="#FF9A45" /><Stop offset="1" stopColor="#FF5B2E" /></LinearGradient>
        <LinearGradient id="hsRidge" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={tint[0]} /><Stop offset="0.55" stopColor={tint[1]} stopOpacity="0.85" /><Stop offset="1" stopColor={tint[1]} stopOpacity="0" /></LinearGradient>
        <LinearGradient id="hsEdge" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#FF8A4C" stopOpacity="0" /><Stop offset="0.75" stopColor="#FF8A4C" stopOpacity="0.9" /><Stop offset="1" stopColor="#FF8A4C" stopOpacity="0.2" /></LinearGradient>
        <RadialGradient id="hsLow" cx="50%" cy="100%" rx="65%" ry="38%"><Stop offset="0" stopColor="#FF5B2E" stopOpacity="0.32" /><Stop offset="1" stopColor="#FF5B2E" stopOpacity="0" /></RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={w} height={h} fill="url(#hsBg)" />
      <Rect x={0} y={0} width={w} height={h} fill="url(#hsSunGlow)" />
      <Circle cx={sx} cy={sy} r={r} fill="url(#hsSun)" />
      <Path d={ridge} fill="url(#hsRidge)" />
      <Path d={`M ${w * 0.42} ${sy + 78} C ${w * 0.56} ${sy + 64}, ${w * 0.66} ${sy + 40}, ${w * 0.78} ${sy - 2} L ${w * 0.84} ${sy + 4} C ${w * 0.9} ${sy + 14}, ${w * 0.96} ${sy + 18}, ${w + 2} ${sy + 22}`} stroke="url(#hsEdge)" strokeWidth={1.4} fill="none" />
      <Rect x={0} y={0} width={w} height={h} fill="url(#hsLow)" />
    </Svg>
  );
}

// Curated Plans, full screen: back, the title, No equipment / Dumbbells tabs, then the plans of that tab
// the first card in Curated Plans: create your own plan, or open the one you made
function OwnCard({ plan, following, onPress }: { plan: { name: string; days: string[][] } | null; following: boolean; onPress: () => void }) {
  return (
    <Press onPress={onPress} to={0.98} style={styles.ownCard} accessibilityLabel={plan ? R_.ypEditA11y(plan.name) : R_.ypCreate}>
      <View style={styles.ownIc}>{plan ? <Layers size={22} color="#6EE69A" strokeWidth={2.2} /> : <Icon name="plus" size={22} color={EMBER} />}</View>
      <View style={{ flex: 1, gap: 3, minWidth: 0 }}>
        <Txt size={12} font="head" color={plan ? '#6EE69A' : EMBER} spacing={0.12}>{plan ? (following ? R_.ypFollowing : R_.ypEyebrow) : R_.ypCreate.toUpperCase()}</Txt>
        <Txt size={17} font="head" numberOfLines={1}>{plan ? plan.name : R_.ypCreate}</Txt>
        <Txt size={13} color={colors.muted} numberOfLines={1}>{plan ? R_.ypCard(plan.days.length) : R_.ypCreateSub}</Txt>
      </View>
      <ChevronRight size={20} color={colors.muted} strokeWidth={2.2} />
    </Press>
  );
}

function PlansList({ db, onTab, onClose, card, top }: { db: boolean; onTab: (db: boolean) => void; onClose: () => void; card: (p: CuratedPlan, i: number, w: number) => React.ReactNode; top?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  useBack(onClose, true);
  const list = CURATED.filter((p) => !!p.db === db);
  const w = Math.min(width, 560) - 40;
  return (
    <Portal>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]}>
        <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 20, gap: 16, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
          <Press onPress={onClose} hitSlop={10} style={styles.plansBack} accessibilityLabel={R_.planBack}>
            <ArrowLeft size={22} color={colors.fg} strokeWidth={2.2} />
          </Press>
          <View style={{ gap: 4 }}>
            <Txt size={12} font="head" color={EMBER} spacing={0.2}>{R_.plansCount(list.length)}</Txt>
            <Txt size={30} font="head" spacing={-0.02}>{R_.curated}</Txt>
          </View>
          <View style={styles.modeRow} accessibilityRole="tablist">
            {[false, true].map((d) => (
              <Press key={String(d)} onPress={() => onTab(d)} style={[styles.modeOpt, db === d && styles.modeOnW, { flexDirection: 'row', gap: 8 }]} accessibilityRole="tab" accessibilityState={{ selected: db === d }} accessibilityLabel={d ? R_.tabDb : R_.tabNone}>
                {d ? <Dumbbell size={16} color={db === d ? '#000000' : colors.fg} strokeWidth={2.2} /> : <Zap size={16} color={db === d ? '#000000' : colors.fg} strokeWidth={2.2} />}
                <Txt size={14.5} font="semibold" color={db === d ? '#000000' : colors.fg}>{d ? R_.tabDb : R_.tabNone}</Txt>
              </Press>
            ))}
          </View>
        </View>
        <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 16, paddingBottom: insets.bottom + 32, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' }} showsVerticalScrollIndicator={false}>
          {top}
          {list.map((p, i) => card(p, i, w))}
        </ScrollView>
      </View>
    </Portal>
  );
}

// Start Workout breathes: a slow swell in size and glow
function Breathe({ children }: { children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <View style={{ width: '100%' }}>
      <Animated.View pointerEvents="none" style={[styles.breatheGlow, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.85] }), transform: [{ scaleX: v.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.03] }) }, { scaleY: v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.08] }) }] }]} />
      <Animated.View style={{ transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) }] }}>{children}</Animated.View>
    </View>
  );
}

export function RoundsScreen({ play, bottom, onTab, onFull, onDetails, history = 0 }: { play: number; bottom: number; onTab: (t: Tab) => void; onFull?: (on: boolean) => void; onDetails?: () => void; history?: number }) {
  const { gym, setGym, profile, pro, openPro, prefs, setPrefs, toast } = useStore();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const data: RoundsData = gym.rounds || emptyRounds();
  const c = data.cfg, kg = profile.weightKg || 70;
  const sound = c.sound !== false;
  const edit = (fn: (c: Cfg) => void) => setGym((g) => { g.rounds = g.rounds || emptyRounds(); fn(g.rounds.cfg); });
  const now = dayTotals(data, today());
  const [back, setBack] = useState(false); // the setup side of the card
  const [walk, setWalk] = useState(false); // Go for a walk
  const [warm, setWarm] = useState(false); // the warm-up before a workout
  const [picker, setPicker] = useState(false); // the plan picker
  const [shine, setShine] = useState(0); // shimmers the plan card after a change
  const [hist, setHist] = useState(false);
  const [view, setView] = useState<'home' | 'run' | 'done'>('home');
  const [, force] = useState(0);
  useEffect(() => { if (c.p !== 1 || (c.e !== 0 && !(c.e === 2 && pro))) edit((x) => { x.p = 1; x.e = 0; x.b = 0; ease(x, kg); shuffle(x); }); }, []); // only none or dumbbells (Pro) now // eslint-disable-line react-hooks/exhaustive-deps
  const custom = useRef<Quick | null>(null); // a Quick workout under way (null: the plan)
  const [mode, setMode] = useState<'quick' | 'plans' | 'walk'>('plans');
  const [walkKind, setWalkKind] = useState<'walk' | 'run'>('walk');
  // when the walk tracker closes after a plan's walk day, tick the day off if a walk was saved
  useEffect(() => {
    if (walk || !planWalk.current) return;
    const pw = planWalk.current; planWalk.current = null;
    if (walksOn(gym, today()).length > pw.before) setPrefs((pr) => { if (pr.plan) pr.plan.done[pw.key] = today(); });
  }, [walk]); // eslint-disable-line react-hooks/exhaustive-deps
  const [goalOpen, setGoalOpen] = useState(false);
  const [libOpen, setLibOpen] = useState(false); // Quick: the library sheet
  const [sessW, setSessW] = useState(320);
  const [sessShine, setSessShine] = useState(0);
  const sessKey = useRef('');
  const run = useRef<Run | null>(null), sess = useRef<Sess | null>(null), last = useRef(0), fin = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [stop, setStop] = useState(false);
  const shown = useRef('');
  const rot = useRef(new Animated.Value(0)).current;
  const turning = useRef(false);
  const orb = startOrbSize(width, height);

  // ---------- sound ----------
  const beep = (f: number, len = 0.12) => { if (sound) Voice?.beep(f, len * 1000); };
  const say = (t: string) => { if (sound) Voice?.say(t); };
  useEffect(() => { Voice?.prepare(); }, []);

  // ---------- the card flip ----------
  const flip = (toBack: boolean, m: 'plans' | 'quick' | 'walk' = 'plans') => {
    if (turning.current) return;
    if (toBack) setMode(m);
    turning.current = true;
    const d = toBack ? 1 : -1;
    rot.setValue(0);
    Animated.timing(rot, { toValue: 90 * d, duration: 230, easing: Easing.in(Easing.ease), useNativeDriver: true }).start(() => {
      setBack(toBack);
      rot.setValue(-90 * d);
      Animated.timing(rot, { toValue: 0, duration: 230, easing: Easing.out(Easing.ease), useNativeDriver: true }).start(() => { turning.current = false; });
    });
  };
  useEffect(() => { if (play && view === 'home') setSessOpen(true); }, [play]); // the ring in the nav: start a workout // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- the workout ----------
  const kitPro = (e: number) => e > 0 && !pro;
  const levelPro = (l: number) => l > FREE_LEVELS && !pro;
  const R = run.current, Q = sess.current;
  const waiting = () => (run.current?.ready || 0) > 0 || !!run.current?.demo || (run.current?.resting || 0) > 0;
  const call = () => { const r = run.current!; say(r.ex[r.i] + (r.goal[r.i] ? ', ' + r.goal[r.i] + ' reps' : '')); };
  // every workout starts with the warm-up; when it's done (or skipped) the workout itself begins
  const begin = () => { setWarm(true); };
  const beginRun = () => {
    const w = custom.current ? quickRound(custom.current) : cur(c);
    run.current = { t: [...w.secs], goal: [...w.goal], ex: w.ex, rest: custom.current ? undefined : cur(c).rest, re: custom.current?.re, ready: READY, i: 0, ms: 0, secs: 0, kcal: 0, paused: false };
    last.current = Date.now(); shown.current = '';
    setStop(false); setView('run'); Voice?.keepAwake(true);
    say(R_.getReadySay);
    force((n) => n + 1);
  };
  const retarget = () => { // rounds still needed to reach the daily target from what's burnt today
    const q = sess.current;
    if (!q) return;
    const per = perRound(c, kg), left = Math.max(0, q.goal - q.kcal);
    q.rounds = q.done + Math.max(1, Math.ceil((left || per.kcal) / Math.max(1, per.kcal) - 0.15));
  };
  const restart = useRef(false);
  useEffect(() => { if (restart.current && view === 'run') { restart.current = false; retarget(); beginRun(); } }, [c.l, c.k]); // eslint-disable-line react-hooks/exhaustive-deps
  const runShuffle = () => { restart.current = true; edit((x) => shuffle(x)); };
  const [sessOpen, setSessOpen] = useState(false); // "How much do you want to burn?"
  const startSession = () => setSessOpen(true);
  const sessRounds = (l: number, st: number) => Math.min(60, Math.max(1, Math.ceil(st / Math.max(1, perRound({ ...c, l }, kg).kcal) - 0.15)));
  const goSession = (chosen?: number) => {
    if (levelPro(c.l)) { openPro(R_.proWhy); return; }
    const st = chosen || c.st || 100;
    if (chosen && chosen !== c.st) edit((x) => { x.st = chosen; });
    custom.current = null; planKey.current = null;
    sess.current = { goal: st, rounds: sessRounds(c.l, st), done: 0, kcal: 0 };
    setSessOpen(false);
    begin();
  };
  const startQuick = () => { // your own pick from the library
    const q = c.q;
    if (!q || !q.ex.length) return;
    if (!pro && q.ex.some((e) => WEIGHT[e])) { openPro(R_.proWhy); return; }
    custom.current = { ...q, ex: [...q.ex] }; planKey.current = null;
    sess.current = { goal: Math.max(1, quickEst(q, kg).kcal), rounds: q.n, done: 0, kcal: 0 };
    begin();
  };
  const addRound = (secs: number, kcal: number) => setGym((g) => {
    g.rounds = g.rounds || emptyRounds();
    const d = today(), list = (g.rounds.days[d] = g.rounds.days[d] || []);
    list.push({ at: Date.now(), secs: Math.round(secs), kcal: Math.round(kcal * 100) / 100 });
    shuffle(g.rounds.cfg);
  });
  const advance = () => { // to the next exercise, or the end of the round
    const r = run.current!;
    const ms = Math.min(r.ms, r.t[r.i] * 1000);
    r.secs += ms / 1000; r.kcal += burn(MET[r.ex[r.i]] || 3.5, ms, kg); r.ms = 0; r.i++;
    if (r.i < r.ex.length) {
      if (r.re) { r.resting = r.re * 1000; shown.current = ''; beep(880, 0.3); say(R_.restSay(r.ex[r.i])); return; } // a timed rest, then the next move
      showHow(R_.nextSay(r.ex[r.i])); beep(880, 0.3); return;
    }
    const s = r.secs, k = r.kcal; run.current = null; Voice?.keepAwake(false);
    const q = (sess.current = sess.current || { goal: Math.max(1, Math.round(k)), rounds: 1, done: 0, kcal: 0 });
    q.done++; q.kcal += k; addRound(s, k);
    const full = q.done >= q.rounds;
    if (full && planKey.current) {
      const k = planKey.current; planKey.current = null;
      setPrefs((pr) => {
        if (!pr.plan) return;
        pr.plan.done[k] = today();
        if (pr.plan.mine && pr.myPlan && pr.myPlan.days.every((_, i) => pr.plan!.done['0-' + i])) pr.plan.done = {}; // your own plan goes round again
      });
    }
    setView('done');
    [660, 880, 1175].forEach((f, i) => setTimeout(() => beep(f, 0.3), i * 150));
    say(full ? 'Target reached. Well done.' : r.rest || custom.current?.rr ? 'Round done. Take a rest.' : 'Round done. Go again?');
  };
  const showHow = (lead: string) => { // the exercise, shown and read out; it starts when you tap Next
    const r = run.current!; r.ready = 0; r.demo = true; r.ms = 0; shown.current = '';
    say(lead + (r.goal[r.i] ? ', ' + r.goal[r.i] + ' reps. ' : '. ') + (CUES[r.ex[r.i]] || ''));
  };
  const go1 = () => { const r = run.current!; r.ready = 0; r.demo = false; r.ms = 0; shown.current = ''; beep(990, 0.4); say('Go'); force((n) => n + 1); };
  const tick = () => {
    const t = Date.now(), dt = t - last.current; last.current = t;
    const r = run.current;
    if (!r || r.paused) return;
    if (r.demo) return; // waiting for Next
    if ((r.resting || 0) > 0) { // resting between moves; rest burns a little too
      const d = Math.min(dt, r.resting!);
      r.resting! -= dt; r.secs += d / 1000; r.kcal += burn(REST_MET, d, kg);
      const n = Math.ceil(r.resting! / 1000);
      if (r.resting! <= 0) { r.resting = 0; go1(); }
      else if (shown.current !== 'z' + n) { shown.current = 'z' + n; if (n <= 3) beep(520); }
      return;
    }
    if (r.ready > 0) {
      r.ready -= dt;
      const n = Math.ceil(r.ready / 1000);
      if (r.ready <= 0) { beep(990, 0.4); showHow(r.ex[r.i]); }
      else if (shown.current !== 'r' + n) { shown.current = 'r' + n; beep(520); say(String(n)); }
      return;
    }
    if (r.goal[r.i]) return; // reps wait for the counter, not the clock
    r.ms += dt;
    while (run.current && run.current.ms >= run.current.t[run.current.i] * 1000) {
      const over = run.current.ms - run.current.t[run.current.i] * 1000;
      advance();
      if (run.current) run.current.ms = run.current.goal[run.current.i] ? 0 : over;
    }
    const q = run.current;
    if (!q) return;
    const left = Math.ceil(q.t[q.i] - q.ms / 1000), k = q.i + ':' + left;
    if (k !== shown.current) { shown.current = k; if (left <= 3 && left > 0) beep(520); }
    if (!q.goal[q.i] && q.sw !== q.i && SWAP[q.ex[q.i]] && q.ms >= q.t[q.i] * 500) { q.sw = q.i; beep(700, 0.25); say(SWAP[q.ex[q.i]]); }
  };
  useEffect(() => {
    if (view !== 'run') return;
    const id = setInterval(() => { tick(); force((n) => n + 1); }, 100);
    return () => clearInterval(id);
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps
  // leaving the app pauses a round
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st !== 'active' && run.current && !run.current.paused) pause(true); });
    return () => sub?.remove?.();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const one = () => { const r = run.current!; return WEIGHT[r.ex[r.i]][1] * 1000; };
  const count = () => Math.round(run.current!.ms / one());
  const finish = () => { // all reps done
    if (fin.current) clearTimeout(fin.current);
    const r = run.current;
    if (!r || !r.goal[r.i] || r.paused || waiting()) return;
    r.ms = r.goal[r.i] * one(); advance(); force((n) => n + 1);
  };
  const rep = (d: number) => {
    const r = run.current;
    if (!r || !r.goal[r.i] || r.paused || waiting()) return;
    const g = r.goal[r.i], n = Math.min(g, Math.max(0, count() + d));
    if (n === count()) return;
    if (fin.current) clearTimeout(fin.current);
    r.ms = n * one(); if (d > 0) beep(n === g ? 990 : 620, 0.07);
    if (SWAP[r.ex[r.i]] && d > 0 && g > 1 && n === Math.floor(g / 2)) say(SWAP[r.ex[r.i]]);
    if (n === g) fin.current = setTimeout(finish, 800);
    force((x) => x + 1);
  };
  const pause = (p: boolean) => {
    if (!run.current) return;
    tick();
    if (!run.current) return;
    run.current.paused = p; last.current = Date.now(); shown.current = '';
    Voice?.keepAwake(!p); if (p) Voice?.hush();
    force((n) => n + 1);
  };
  const skip = () => {
    if (fin.current) clearTimeout(fin.current);
    tick();
    const r = run.current;
    if (!r) return;
    if (r.ready > 0) { r.paused = false; showHow(r.ex[r.i]); force((n) => n + 1); return; }
    if ((r.resting || 0) > 0) { r.paused = false; r.resting = 0; go1(); return; } // skip the rest
    if (r.demo) { r.paused = false; r.demo = false; r.ms = 0; }
    advance(); if (run.current) run.current.ms = 0; force((n) => n + 1);
  };
  const leave = () => { run.current = null; sess.current = null; Voice?.keepAwake(false); Voice?.hush(); setStop(false); setView('home'); if (back) flip(false); };
  const endAsk = () => { if (fin.current) clearTimeout(fin.current); pause(true); if (run.current) setStop(true); };
  useBack(() => { if (stop) { setStop(false); pause(false); } else endAsk(); }, view === 'run');
  useBack(leave, view === 'done');
  useBack(() => flip(false), view === 'home' && back && !hist && !picker && !libOpen && !sessOpen);

  // ---------- home ----------
  const w = cur(c), t = target(c, kg), kit = kitOf(c);
  const mins = Math.max(1, Math.round((t.rounds * t.secs) / 60));
  const burntNow = Math.round(burntOn(gym, today()));
  const per = perRound(c, kg);
  const plan = (() => {
    const left = Math.max(0, c.g - burntNow);
    const rounds = Math.min(12, Math.max(1, Math.ceil((left || per.kcal) / Math.max(1, per.kcal) - 0.15)));
    return { burnt: burntNow, left, rounds, mins: Math.max(1, Math.round((rounds * (per.secs + (w.ex.length * READY) / 1000)) / 60)), kcal: Math.round(rounds * per.kcal) }; // time includes the how-to and countdown before each exercise
  })();
  const sugg = suggestGoal(gym, c.g);
  useEffect(() => { const k = `${plan.rounds}-${plan.mins}`; if (sessKey.current && sessKey.current !== k) setSessShine((n) => n + 1); sessKey.current = k; });
  const hint = (kit ? R_.startLight(LIGHT[kit][c.p]?.[c.l - 1] || '', kit === 2) : '') + (t.rounds > t.hi ? R_.moreThan(w.aim) : R_.suggests(w.aim));
  const rotY = rot.interpolate({ inputRange: [-90, 90], outputRange: ['-90deg', '90deg'] });
  const navBottom = NAV_H + insets.bottom + 10;
  const perWeek = profile.loseKg && profile.weeks ? Math.round((profile.loseKg / profile.weeks) * 10) / 10 : 0;
  const goalTxt = goalReady(profile) ? R_.losePerWeek(String(perWeek)) : R_.setGoal;
  useEffect(() => { if (history) setHist(true); }, [history]);
  const [plansAll, setPlansAll] = useState(false);
  const [weekOpen, setWeekOpen] = useState(false);
  const shownPlans = CURATED.filter((p) => !!p.db === !!prefs.planDb); // the tab last picked in Curated Plans: No equipment or Dumbbells // this week's days, from the chip on home
  const innerW = Math.min(width - 40, 520) - 40; // inside the plan card
  const [heroBox, setHeroBox] = useState({ w: 0, h: 0 });
  const weekDone = weekKeys().filter((k) => roundsOn(gym, k).length > 0 || walksOn(gym, k).length > 0).length;
  const [openPlan, setOpenPlan] = useState<CuratedPlan | null>(null);
  const [loading, setLoading] = useState(false);
  // opening a plan: a short full-screen loader, then the plan screen
  const [ownOpen, setOwnOpen] = useState(false); // your own plan: create or edit
  const showPlan = (p: CuratedPlan) => { if (p.mine) { setOwnOpen(true); return; } setLoading(true); setTimeout(() => { setOpenPlan(p); setTimeout(() => setLoading(false), 120); }, 650); };
  useEffect(() => { onFull?.(back || !!openPlan || plansAll || warm || ownOpen); }, [back, openPlan, plansAll, warm, ownOpen, onFull]); // full screen (no nav) for plan screens
  const planKey = useRef<string | null>(null);
  const planWalk = useRef<{ key: string; before: number } | null>(null); // a plan's walk day under way // the curated session under way, ticked off when all its rounds are done
  // your own plan, shaped like a curated one so the home card, the session sheet and the run all treat it the same
  const own: CuratedPlan | null = prefs.myPlan ? { name: prefs.myPlan.name, weeks: 1, level: 'Intermediate', focus: 'both', mine: prefs.myPlan.days, kcal: c.st || 100 } : null;
  const followed = prefs.plan?.mine ? own : CURATED.find((p) => p.name === prefs.plan?.name) || null;
  const saveOwn = (p: OwnPlan, follow: boolean) => {
    setPrefs((pr) => {
      pr.myPlan = { name: p.name, days: p.days.map((d) => [...d]) };
      if (pr.plan?.mine) { pr.plan.name = p.name; for (const k of Object.keys(pr.plan.done)) if (+k.split('-')[1] >= p.days.length) delete pr.plan.done[k]; }
      else if (follow) pr.plan = { name: p.name, at: Date.now(), done: {}, mine: true };
    });
    setOwnOpen(false); setPlansAll(false);
    toast(follow || prefs.plan?.mine ? R_.ypNowFollowing(p.name) : R_.ypSaved);
  };
  const deleteOwn = () => { setPrefs((pr) => { delete pr.myPlan; if (pr.plan?.mine) delete pr.plan; }); setOwnOpen(false); };
  const heroTint = ART[followed?.focus || 'fat']; // the plan card takes the colour of the plan you follow (violet when none)
  const nextUp = followed ? schedule(followed, kg).flat().find((x) => !prefs.plan!.done[x.key]) || null : null;
  const startPlan = (p: CuratedPlan, x: Session) => {
    if (planLocked(p, pro) || (!pro && x.ex.some((e) => WEIGHT[e]))) { openPro(R_.proPlans); return; }
    setPrefs((pr) => { if (pr.plan?.name !== p.name || !!pr.plan.mine !== !!p.mine) pr.plan = { name: p.name, at: Date.now(), done: {}, ...(p.mine ? { mine: true } : {}) }; });
    if (x.walk) { // a walk day: open the walk tracker; it's ticked off when you save a walk
      planWalk.current = { key: x.key, before: walksOn(gym, today()).length };
      setOpenPlan(null); setWalkKind('walk'); setWalk(true);
      return;
    }
    const q = { ex: [...x.ex], s: x.s, n: x.n, re: x.re, rr: x.rr };
    custom.current = q; planKey.current = x.key;
    sess.current = { goal: Math.max(1, sessEst(x, kg).kcal), rounds: q.n, done: 0, kcal: 0 };
    setOpenPlan(null);
    begin();
  };

  const home = (
    <View style={[styles.wrap, { paddingBottom: back ? bottom : 0 }, !back && styles.wrapHome]}>
      <Animated.View style={[{ width: '100%', alignItems: 'center', transform: [{ perspective: 1100 }, { rotateY: rotY }] }, back && { flex: 1 }]}>
        {!back ? null : (
          <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center', paddingTop: insets.top + 6, paddingBottom: mode === 'walk' ? 16 : 110 }} showsVerticalScrollIndicator={false}>
          <View style={styles.setup}>
            <View style={styles.bk}>
              <Press onPress={() => flip(false)} style={styles.backBtn} accessibilityLabel={R_.back}><Icon name="back" size={22} /></Press>
              <Txt size={22} font="headMed" style={{ flex: 1, marginLeft: 6 }} numberOfLines={1}>{mode === 'walk' ? R_.walk : mode === 'quick' ? R_.mQuickLong : R_.mWorkout}</Txt>
            </View>
            {/* three ways to work out: your own Quick pick, a Plan (the default), or a walk or run */}
            <View style={styles.modes}>
              {([['plans', R_.mWorkout, Dumbbell], ['quick', R_.mQuick, Zap], ['walk', R_.mWalk, Footprints]] as const).map(([m, label, Ic]) => {
                const on = mode === m;
                return (
                  <Press key={m} onPress={() => setMode(m)} to={0.96} style={[styles.modeBtn, on && styles.modeOn]} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label}>
                    <Ic size={16} color={on ? '#000000' : colors.fg} strokeWidth={2.2} />
                    <Txt size={14} font="semibold" color={on ? '#000000' : colors.fg}>{label}</Txt>
                  </Press>
                );
              })}
            </View>
            {mode === 'quick' ? (
              <QuickPane q={c.q || { ex: [], s: 30, n: 2 }} mine={c.mine || []} pro={pro} kg={kg} openPro={() => openPro(R_.proWhy)} onAdd={() => setLibOpen(true)}
                onChange={(q) => edit((x) => { x.q = q; })} onSave={(q) => edit((x) => { x.mine = [...(x.mine || []), { ...q, name: R_.myPlanN((x.mine || []).length + 1) }].slice(-12); })}
                onDelete={(i) => edit((x) => { x.mine = (x.mine || []).filter((_, j) => j !== i); })} />
            ) : mode === 'walk' ? (
              <WalkPane onPick={(k) => { setWalkKind(k); setWalk(true); }} />
            ) : (<>
            {/* today: calories burnt against your target, which you change right here */}
            <View style={styles.today}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Txt size={12} font="headMed" color={colors.muted} spacing={0.1}>{R_.todayLbl}</Txt>
                <Txt size={13} color={colors.muted}>{plan.left > 0 ? R_.leftToGo(plan.left) : R_.goalHitShort}</Txt>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                <Txt size={40} font="light">{String(plan.burnt)}</Txt>
                <Txt size={15} color={colors.muted}>{`/ ${c.g} kcal`}</Txt>
              </View>
              <GlowBar frac={c.g ? plan.burnt / c.g : 0} />
              <View style={styles.tgtRow}>
                <View style={{ flex: 1 }}>
                  <Txt size={14.5} font="medium">{R_.targetLbl}</Txt>
                  <Txt size={12} color={colors.muted}>{R_.targetSub}</Txt>
                </View>
                <Press onPress={() => edit((x) => { x.g = Math.max(50, x.g - 10); })} hitSlop={4} style={styles.exStep} accessibilityLabel={R_.goalLess}><Txt size={18}>−</Txt></Press>
                <Txt size={17} font="headMed" center style={{ minWidth: 52 }}>{String(c.g)}</Txt>
                <Press onPress={() => edit((x) => { x.g = Math.min(1000, x.g + 10); })} hitSlop={4} style={styles.exStep} accessibilityLabel={R_.goalMore}><Txt size={18}>+</Txt></Press>
              </View>
              {sugg ? (
                <Press onPress={() => edit((x) => { x.g = sugg; })} to={0.98} style={styles.sugg} accessibilityLabel={R_.suggA(sugg)}>
                  <Sparkles size={15} color={EMBER} strokeWidth={2.2} />
                  <Txt size={13} style={{ flex: 1 }} lh={1.35}>{R_.suggLine(sugg)}</Txt>
                  <Txt size={13} font="semibold" color={EMBER}>{R_.use}</Txt>
                </Press>
              ) : null}
            </View>
            <View style={styles.sec}>
              <Txt size={12} font="headMed" color={colors.muted} spacing={0.1}>{R_.levelLbl}</Txt>
              <View style={styles.bar}>
                {[1, 2, 3, 4, 5].map((l) => {
                  const on = c.l === l;
                  return (
                    <Press key={l} onPress={() => (levelPro(l) ? openPro(R_.proWhy) : edit((x) => { if (x.l !== l) { x.l = l; x.b = 0; shuffle(x); } }))} style={[styles.barBtn, on && styles.barOn]} accessibilityState={{ selected: on }} accessibilityLabel={`Level ${l}`}>
                      <Txt size={16} font="headReg" color={on ? '#000000' : colors.muted}>{String(l)}</Txt>
                      {levelPro(l) && !on ? <View style={styles.proDot} /> : null}
                    </Press>
                  );
                })}
              </View>
            </View>
            {/* this round's exercises, with Shuffle */}
            <View style={styles.sec}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Txt size={12} font="headMed" color={colors.muted} spacing={0.1}>{R_.exLbl}</Txt>
                <Press onPress={() => edit((x) => shuffle(x))} to={0.95} hitSlop={6} style={styles.shuf} accessibilityLabel={R_.shuffle}>
                  <Shuffle size={15} color={EMBER} strokeWidth={2.2} />
                  <Txt size={13} font="semibold">{R_.shuffle}</Txt>
                </Press>
              </View>
              <FlatList data={w.ex} horizontal showsHorizontalScrollIndicator={false} keyExtractor={(e, i) => e + i} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -20 }} ListHeaderComponent={<View style={{ width: 12 }} />} ListFooterComponent={<View style={{ width: 12 }} />}
                renderItem={({ item: e, index: i }) => (
                  <View style={styles.exChip} accessibilityLabel={`${i + 1}. ${e}, ${WEIGHT[e] ? `${w.t[i]} reps` : `${w.t[i]} seconds`}`}>
                    <View style={styles.exNo}><Txt size={11.5} font="headMed" color={EMBER}>{String(i + 1)}</Txt></View>
                    <Txt size={14} font="medium">{e}</Txt>
                    <Txt size={13} color={colors.muted}>{WEIGHT[e] ? `${w.t[i]} reps` : `${w.t[i]}s`}</Txt>
                  </View>
                )} />
            </View>
            {/* what this session will be; shimmers when it changes */}
            <View style={styles.sec}>
              <Txt size={12} font="headMed" color={colors.muted} spacing={0.1}>{R_.sessLbl}</Txt>
              <View style={styles.sessCard} onLayout={(e) => setSessW(e.nativeEvent.layout.width)}>
                {[[<Repeat key="r" size={18} color={EMBER} strokeWidth={2.4} />, String(plan.rounds), plan.rounds === 1 ? R_.roundW : R_.roundsW],
                  [<Clock key="c" size={18} color={EMBER} strokeWidth={2.4} />, String(plan.mins), R_.minW],
                  [<Flame key="f" size={18} color={EMBER} strokeWidth={2.4} />, String(plan.kcal), 'kcal']].map(([ic, v, u], i) => (
                  <React.Fragment key={i}>
                    {i ? <View style={styles.sessRule} /> : null}
                    <View style={styles.sessCell}>
                      {ic}
                      <Txt size={22} font="headMed">{v as string}</Txt>
                      <Txt size={12} color={colors.muted}>{u as string}</Txt>
                    </View>
                  </React.Fragment>
                ))}
                <Sweep run={sessShine} color={EMBER} width={sessW} />
              </View>
              <Txt size={12.5} color={colors.faint} lh={1.45}>{plan.left > 0 ? R_.sessLine(plan.rounds) : R_.sessDone}</Txt>
            </View>
            </>)}
          </View>
          </ScrollView>
        )}
        {/* Start stays at the bottom, over the page */}
        {back && mode !== 'walk' ? (
          <View style={[styles.foot, { paddingBottom: insets.bottom + 12 }]}>
            {mode === 'quick' && !c.q?.ex.length
              ? <Press onPress={() => setLibOpen(true)} to={0.97} style={[styles.goBtn, { backgroundColor: '#FFFFFF' }]} accessibilityLabel={R_.addEx}><Icon name="plus" size={20} color="#000000" /><Txt size={18} font="headMed" color="#000000">{R_.addEx}</Txt></Press>
              : <StartButton label={R_.go} onPress={mode === 'quick' ? startQuick : startSession} />}
          </View>
        ) : null}
      </Animated.View>
      {/* home, top to bottom: today's three figures, the Start Workout button under a glowing arc,
          curated plans (empty for now), then your goal. Kept outside the flipping view so nothing warps. */}
      {!back ? (
        <ScrollView style={{ flex: 1, width: '100%' }} contentContainerStyle={[styles.homeList, { paddingBottom: bottom + 8 }]} showsVerticalScrollIndicator={false}>
          {/* the plan card: the plan you follow and what's next, with Start Workout inside it
              (Select a plan when you aren't following one) */}
          <View style={[styles.hero, { borderColor: heroTint[2] + '66' }]} onLayout={(e) => setHeroBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
            {/* the scene: the plan's colour, a setting sun behind a ridge at the top right, an ember glow below */}
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 25, overflow: 'hidden' }]}>
              {heroBox.w ? <HeroScene w={heroBox.w} h={heroBox.h} tint={heroTint} /> : null}
            </View>
            <Press onPress={() => (followed ? showPlan(followed) : setPlansAll(true))} to={0.99} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }} accessibilityLabel={followed ? `${R_.openPlan}: ${followed.name}` : R_.choosePlan}>
              <View style={{ flex: 1, gap: 10, minWidth: 0 }}>
                <View style={[styles.planPill, { borderColor: heroTint[2] + '40', backgroundColor: heroTint[2] + '1F' }]}>
                  <Layers size={15} color={heroTint[2]} strokeWidth={2.4} />
                  <Txt size={11.5} font="head" color={heroTint[2]} spacing={0.12}>{R_.heroEyebrow}</Txt>
                </View>
                <Txt size={fitSize(followed ? followed.name : R_.noPlan, innerW, 26)} font="head" numberOfLines={2} lh={1.15} spacing={-0.02} style={{ maxWidth: '92%' }}>{followed ? followed.name : R_.noPlan}</Txt>
                {followed ? (
                  <View style={styles.nextChip}>
                    {nextUp ? <Play size={11} color={EMBER} fill={EMBER} /> : <Check size={12} color={EMBER} strokeWidth={3} />}
                    <Txt size={12} font="semibold" color={EMBER}>{nextUp ? R_.nextUpWord : R_.heroDone}</Txt>
                    {nextUp ? <Txt size={12} font="semibold">{followed.mine ? R_.planDayN(nextUp.day) : R_.nextUpWhen(nextUp.week, nextUp.day)}</Txt> : null}
                  </View>
                ) : <Txt size={13} color={colors.muted} numberOfLines={1}>{R_.noPlanSub}</Txt>}
              </View>
            </Press>
            {/* today's calories burnt against the daily burn goal */}
            <View style={{ gap: 10, marginTop: 8 }} accessible accessibilityLabel={R_.goalBurnLine(fmtK(burntNow), fmtK(c.g))}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Flame size={22} color={EMBER} strokeWidth={2.2} style={{ marginRight: 8 }} />
                <Txt size={18} font="head" lh={1.1}>{fmtK(burntNow)}</Txt>
                <Txt size={14} color={colors.muted} style={{ flex: 1, marginLeft: 6, marginBottom: 1 }}>{`/ ${fmtK(c.g)} kcal`}</Txt>
                <Txt size={14} font="semibold">{`${Math.round(Math.min(1, burntNow / Math.max(1, c.g)) * 100)}%`}</Txt>
              </View>
              <View style={styles.heroBar}>
                <View style={[styles.heroFill, { width: `${Math.min(1, burntNow / Math.max(1, c.g)) * 100}%` }]} />
              </View>
            </View>
            <View style={[styles.startWrap, { width: innerW }]}>
              <Breathe>
                <Press onPress={followed ? startSession : () => setPlansAll(true)} to={0.97} style={styles.startPill} accessibilityLabel={followed ? R_.start : R_.selectPlan}>
              <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
                <Defs>
                  <LinearGradient id="hPill" x1="0" y1="0" x2="1" y2="1">
                    <Stop offset="0" stopColor="#FFA05C" /><Stop offset="0.55" stopColor="#FF6A2E" /><Stop offset="1" stopColor="#F2481F" />
                  </LinearGradient>
                  <RadialGradient id="hPillShine" cx="50%" cy="100%" rx="45%" ry="40%">
                    <Stop offset="0" stopColor="#FFE2C7" stopOpacity="0.55" /><Stop offset="1" stopColor="#FFE2C7" stopOpacity="0" />
                  </RadialGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" rx={PILL_H / 2} fill="url(#hPill)" />
                <Rect x="0" y="0" width="100%" height="100%" rx={PILL_H / 2} fill="url(#hPillShine)" />
                <Rect x="0.75" y="0.75" width="99.6%" height="98.5%" rx={PILL_H / 2} fill="none" stroke="#FFD2B0" strokeOpacity={0.55} strokeWidth={1.5} />
              </Svg>
                  <View style={styles.playDot}>{followed ? <Icon name="play" size={22} color={EMBER} /> : <Layers size={20} color={EMBER} strokeWidth={2.4} />}</View>
                  <View style={styles.pillSep} />
                  <Txt size={Math.min(24, innerW * 0.07)} font="head" color="#000000" style={{ flex: 1 }} center numberOfLines={1}>{followed ? R_.startCap : R_.selectPlan}</Txt>
                  <ChevronRight size={24} color="#000000" strokeWidth={2.6} style={{ marginRight: 6 }} />
                </Press>
              </Breathe>
            </View>
          </View>

          {/* curated plans: empty cards for now, to be filled later */}
          <View style={styles.plansHead}>
            <Txt size={20} font="head">{R_.curated}</Txt>
            <Press onPress={() => setPlansAll(true)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessibilityLabel={R_.viewAllPlans}>
              <Txt size={14} font="semibold" color={EMBER}>{R_.viewAll}</Txt>
              <ArrowRight size={16} color={EMBER} strokeWidth={2.4} />
            </Press>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }} style={{ marginHorizontal: -20, flexGrow: 0 }}>
            {shownPlans.slice(0, 6).map((p, i) => <CuratedCard key={p.name} p={p} i={i} onPress={() => showPlan(p)} />)}
          </ScrollView>

        </ScrollView>
      ) : null}
    </View>
  );

  return (
    <>
      {home}
      {!back && view === 'home' ? (
        <View pointerEvents="box-none" style={[styles.modeWrap, { bottom: navBottom }]}>
        </View>
      ) : null}
      {picker ? <PlanPicker c={c} kit={kit} pro={kitPro} onPro={() => openPro(R_.proWhy)} onClose={(changed) => { setPicker(false); if (changed) setTimeout(() => setShine((n) => n + 1), 280); }}
        onPlan={(i) => edit((x) => { if (x.p !== i) { x.p = i; x.l = 1; x.b = 0; ease(x, kg); shuffle(x); } })} onKit={(i) => edit((x) => { if (x.e !== i) { x.e = i; ease(x, kg); shuffle(x); } })} /> : null}
      {walk ? <WalkScreen initial={walkKind} onClose={() => setWalk(false)} /> : null}
      {sessOpen ? <SessionSheet st={c.st || 100} level={c.l} rounds={sessRounds} mins={(l, st) => Math.max(1, Math.round((sessRounds(l, st) * perRound({ ...c, l }, kg).secs) / 60))} isPro={levelPro}
        kit={kitOf(c)} kitPro={!pro} onKit={(k) => (k && !pro ? openPro(R_.proWhy) : edit((x) => { if (x.e !== k) { x.e = k; x.b = 0; shuffle(x); } }))}
        onSt={(v) => edit((x) => { x.st = v; })} onLevel={(l) => (levelPro(l) ? openPro(R_.proWhy) : edit((x) => { if (x.l !== l) { x.l = l; x.b = 0; shuffle(x); } }))}
        onNext={goSession} onWalk={() => { setSessOpen(false); setWalk(true); }} onClose={() => setSessOpen(false)}
        plan={followed} done={prefs.plan?.done || {}} kg={kg} onPlan={(x) => { setSessOpen(false); if (followed) startPlan(followed, x); }} onPick={() => { setSessOpen(false); setTimeout(() => setPlansAll(true), 250); }} onCreate={() => { setSessOpen(false); setTimeout(() => setOwnOpen(true), 250); }} /> : null}
      {libOpen ? <LibrarySheet q={c.q || { ex: [], s: 30, n: 2 }} pro={pro} openPro={() => openPro(R_.proWhy)} onChange={(q) => edit((x) => { x.q = q; })} onClose={() => setLibOpen(false)} /> : null}
      {goalOpen ? <GoalSheet goal={c.g} onGoal={(g) => edit((x) => { x.g = g; })} onClose={() => setGoalOpen(false)} onHistory={() => { setGoalOpen(false); setHist(true); }} /> : null}
      {view === 'run' && R ? <RunView R={R} Q={Q} kg={kg} todayK={now.k} goalDay={c.g} stop={stop} waiting={waiting()} count={R.goal[R.i] ? count() : 0}
        onPause={() => (R.goal[R.i] && !waiting() ? finish() : pause(!R.paused))} onSkip={skip} onEnd={endAsk} onKeep={() => { setStop(false); pause(false); }} onQuit={leave}
        onRep={rep} roundNo={(Q ? Q.done : now.n) + 1} onShuffle={runShuffle} onNext={() => { go1(); }} goal={Q ? Q.goal : c.st || 100} /> : null}
      {view === 'done' && Q ? <DoneView Q={Q} rest={!!w.rest || !!custom.current?.rr} pause={custom.current?.rr || 0} onAgain={beginRun} onDone={leave} /> : null}
      {hist ? <HistorySheet data={data} onClose={() => setHist(false)} /> : null}
      {ownOpen ? <MyPlanScreen initial={prefs.myPlan || null} following={!!prefs.plan?.mine} pro={pro} openPro={() => openPro(R_.proWhy)} onSave={saveOwn} onDelete={deleteOwn} onClose={() => setOwnOpen(false)} /> : null}
      {openPlan ? <PlanScreen plan={openPlan} kg={kg} locked={planLocked(openPlan, pro)} onClose={() => setOpenPlan(null)} onStart={(x) => startPlan(openPlan, x)} /> : null}
      {loading ? <Loader label={R_.loadingPlan} /> : null}
      {warm ? <WarmUp say={say} beep={beep} onDone={() => { setWarm(false); beginRun(); }} onSkip={() => { setWarm(false); beginRun(); }} /> : null}
      {weekOpen ? (
        <Sheet onClose={() => setWeekOpen(false)} eyebrow={R_.weekDays(weekDone).toUpperCase()} title={R_.thisWeekWord}>
          {(close: () => void) => (
            <View style={{ gap: 18 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {weekKeys().map((k) => {
                  const did = roundsOn(gym, k).length > 0 || walksOn(gym, k).length > 0, isToday = k === today(), future = k > today();
                  const d = new Date(k + 'T12:00:00');
                  return (
                    <View key={k} style={[styles.dayPill, isToday && styles.dayToday, future && { opacity: 0.45 }]} accessible accessibilityLabel={`${WEEK[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}${did ? ', ' + R_.workedOut : ''}`}>
                      <Txt size={10.5} font="semibold" color={isToday ? EMBER : colors.muted}>{WEEK[d.getDay()]}</Txt>
                      <Txt size={16} font="head">{String(d.getDate())}</Txt>
                      <Txt size={10} color={colors.faint}>{MON[d.getMonth()]}</Txt>
                      <View style={[styles.dayRing, did && styles.dayRingDone]}>{did ? <Check size={11} color="#000000" strokeWidth={3.4} /> : null}</View>
                    </View>
                  );
                })}
              </View>
              <Press onPress={() => { close(); setTimeout(() => setHist(true), 280); }} style={{ alignSelf: 'center', paddingVertical: 6 }} accessibilityLabel={R_.history}>
                <Txt size={13.5} font="semibold" color={colors.muted} style={{ textDecorationLine: 'underline' }}>{R_.seeHistory}</Txt>
              </Press>
            </View>
          )}
        </Sheet>
      ) : null}
      {plansAll ? (
        <PlansList db={!!prefs.planDb} onTab={(db) => setPrefs((pr) => { pr.planDb = db; })} onClose={() => setPlansAll(false)}
          top={<OwnCard plan={prefs.myPlan || null} following={!!prefs.plan?.mine} onPress={() => setOwnOpen(true)} />}
          card={(p, i, w) => <CuratedCard key={p.name} p={p} i={100 + i} w={w} onPress={() => showPlan(p)} />} />
      ) : null}
    </>
  );
}

// ---------- a round under way ----------
function RunView({ R, Q, kg, stop, waiting, count, onPause, onSkip, onEnd, onKeep, onQuit, onRep, roundNo, onShuffle, onNext, goal }: {
  R: Run; Q: Sess | null; kg: number; todayK: number; goalDay: number; stop: boolean; waiting: boolean; count: number;
  onPause: () => void; onSkip: () => void; onEnd: () => void; onKeep: () => void; onQuit: () => void; onRep: (d: number) => void; roundNo: number;
  onShuffle: () => void; onNext: () => void; goal: number;
}) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const dial = Math.max(180, Math.min(width * 0.8, height * 0.34, 400));
  const reps = !waiting && !!R.goal[R.i];
  const ex = R.ex[R.i];
  const demo = !!R.demo; // the exercise shown before it starts; Next starts it
  const counting = R.ready > 0; // the black 5 to 1
  const live = R.kcal + burn(MET[ex] || 3.5, R.ms, kg);
  const sessK = (Q ? Q.kcal : 0) + live;
  const left = Math.ceil(R.t[R.i] - R.ms / 1000);
  const doneSecs = R.t.slice(0, R.i).reduce((a, b) => a + b, 0) + R.ms / 1000;
  const half = R.sw === R.i && R.ms < R.t[R.i] * 500 + 3000 && left > 2;
  const soon = half || (left <= 5 && R.t[R.i] >= 10);
  const cue = waiting ? (CUES[ex] || '') + (R.goal[R.i] ? ` ${R.goal[R.i]} reps.` : '')
    : reps ? (SWAP[ex] && R.goal[R.i] > 1 && count === Math.floor(R.goal[R.i] / 2) ? SWAP[ex] + ' now' : count === R.goal[R.i] ? 'Done' : R.goal[R.i] - count <= 2 && R.goal[R.i] > 4 ? (R.i < R.ex.length - 1 ? R_.next(R.ex[R.i + 1].toLowerCase()) : R_.lastOne) : CUES[ex])
      : half ? SWAP[ex] + ' now' : soon ? (R.i < R.ex.length - 1 ? R_.next(R.ex[R.i + 1].toLowerCase()) : R_.lastOne) : CUES[ex] || '';
  const strong = waiting || soon || (reps && R.goal[R.i] - count <= 2);
  return (
    <Portal>
      <View style={[StyleSheet.absoluteFill, styles.view, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 14 }]}>
        <View style={{ alignItems: 'center' }}>
          <View style={styles.rn}><Txt size={13} font="headMed" color="#000000">{R_.roundOf(roundNo, Q && Q.done < Q.rounds ? Q.rounds : 0)}</Txt></View>
          {demo ? <Txt size={11.5} font="headMed" color={EMBER} spacing={0.12} style={{ marginTop: 12 }}>{R_.howTo}</Txt> : null}
          <Txt size={22} font="headMed" center style={{ marginTop: waiting ? 4 : 10, paddingHorizontal: 12 }}>{ex}</Txt>
          <Txt size={15} color={strong ? '#FFFFFF' : colors.muted} center style={{ marginTop: 6, maxWidth: 320, minHeight: 42 }}>{cue}</Txt>
        </View>
        <View style={{ width: dial, height: dial }}>
          {demo ? null : <Ring size={dial} t={R.t} done={doneSecs} />}
          <View style={[styles.dialIn, { opacity: R.paused ? 0.4 : 1 }]}>
            <Figure name={ex} size={dial * (demo ? 0.62 : reps ? 0.32 : 0.4)} paused={R.paused} />
            <View style={styles.cnt}>
              {reps ? <Press onPress={() => onRep(-1)} disabled={!count} style={[styles.cntBtn, !count && { opacity: 0.35 }]} accessibilityLabel={R_.repLess}><Txt size={26} font="medium">−</Txt></Press> : null}
              <View style={{ alignItems: 'center', minWidth: 70 }}>
                {demo ? null : <Txt size={Math.min(64, dial * 0.15)} font="light" color={waiting ? EMBER : '#FFFFFF'}>{String(waiting ? Math.max(1, Math.ceil(R.ready / 1000)) : reps ? count : Math.max(0, left))}</Txt>}
                {reps ? <Txt size={13} color={colors.muted}>{R_.ofReps(R.goal[R.i])}</Txt> : null}
              </View>
              {reps ? <Press onPress={() => onRep(1)} style={[styles.cntBtn, { backgroundColor: '#FFFFFF' }]} accessibilityLabel={R_.repMore}><Txt size={26} font="medium" color="#000000">+</Txt></Press> : null}
            </View>
          </View>
        </View>
        <Press onPress={onShuffle} to={0.95} hitSlop={8} style={styles.runShuf} accessibilityLabel={R_.shuffleRound}>
          <Shuffle size={14} color={EMBER} strokeWidth={2.2} />
          <Txt size={12.5} font="semibold">{R_.shuffle}</Txt>
        </Press>
        {/* this session's calories against the target you chose for it */}
        <View style={styles.runBar}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <Flame size={14} color={EMBER} fill={EMBER} strokeWidth={1.6} />
            <Txt size={15} font="headMed">{String(Math.round(sessK))}</Txt>
            <Txt size={12.5} color={colors.muted} style={{ flex: 1 }}>{R_.ofSession(goal)}</Txt>
          </View>
          <GlowBar frac={goal ? sessK / goal : 0} />
        </View>
        <View style={styles.ctl}>
          <Press onPress={onEnd} style={styles.ctlBtn} accessibilityLabel={R_.end}><View style={styles.ctlIc}><Icon name="close" size={22} /></View><Txt size={13} color={colors.muted}>{R_.end}</Txt></Press>
          {demo ? (
            <Press onPress={onNext} style={styles.ctlBtn} accessibilityLabel={R_.nextBtn}>
              <View style={[styles.ctlIc, styles.ctlMain]}><Icon name="play" size={30} color="#000000" /></View>
              <Txt size={13} font="medium">{R_.nextBtn}</Txt>
            </Press>
          ) : <Press onPress={onPause} style={styles.ctlBtn} accessibilityLabel={reps ? R_.allReps : R.paused ? R_.resume : R_.pause}>
            <View style={[styles.ctlIc, styles.ctlMain]}><Icon name={reps ? 'check' : R.paused ? 'play' : 'pause'} size={30} color="#000000" width={reps ? 3.4 : 2.6} /></View>
            <Txt size={13} font="medium">{reps ? R_.allReps : R.paused ? R_.resume : R_.pause}</Txt>
          </Press>}
          <Press onPress={onSkip} style={styles.ctlBtn} accessibilityLabel={R_.skip}><View style={styles.ctlIc}><Icon name="skip" size={22} /></View><Txt size={13} color={colors.muted}>{R_.skip}</Txt></Press>
        </View>
        {(R.resting || 0) > 0 ? (
          <View style={[StyleSheet.absoluteFill, styles.black]} accessibilityLiveRegion="polite">
            <Txt size={13} font="headMed" color={colors.muted} spacing={0.12}>{R_.restCaps}</Txt>
            <Txt size={120} font="light" color={EMBER}>{String(Math.max(1, Math.ceil(R.resting! / 1000)))}</Txt>
            <Txt size={12} font="headMed" color={colors.faint} spacing={0.1} style={{ marginTop: 6 }}>{R_.restUpNext.toUpperCase()}</Txt>
            <Figure name={ex} size={Math.min(170, dial * 0.5)} paused />
            <Txt size={20} font="headMed" center style={{ paddingHorizontal: 20 }}>{ex}</Txt>
            <Txt size={14} color={colors.muted} center style={{ maxWidth: 300, marginTop: 4 }}>{(CUES[ex] || '') + (R.goal[R.i] ? ` ${R.goal[R.i]} reps.` : '')}</Txt>
            <Press onPress={onSkip} style={[styles.pill, { marginTop: 24 }]} accessibilityLabel={R_.restSkip}><Txt size={14} font="semibold">{R_.restSkip}</Txt></Press>
          </View>
        ) : null}
        {counting ? (
          <View style={[StyleSheet.absoluteFill, styles.black]} accessibilityLiveRegion="assertive">
            <Txt size={13} font="headMed" color={colors.muted} spacing={0.12}>{R_.getReadyCaps}</Txt>
            <Txt size={150} font="light" color={EMBER}>{String(Math.max(1, Math.ceil(R.ready / 1000)))}</Txt>
            <Txt size={14} color={colors.muted}>{R_.roundOf(roundNo, Q && Q.done < Q.rounds ? Q.rounds : 0)}</Txt>
            <Press onPress={onSkip} style={[styles.pill, { marginTop: 30 }]} accessibilityLabel={R_.skipCount}><Txt size={14} font="semibold">{R_.skipCount}</Txt></Press>
          </View>
        ) : null}
        {stop ? (
          <View style={[StyleSheet.absoluteFill, styles.stop]}>
            <Txt size={24} center>{R_.endQ}</Txt>
            <Txt size={14} color={colors.muted} center>{R_.endText}</Txt>
            <View style={styles.row}>
              <Press onPress={onKeep} style={[styles.pill, { backgroundColor: EMBER }]} accessibilityLabel={R_.keep}><Txt size={15} font="semibold" color="#000000">{R_.keep}</Txt></Press>
              <Press onPress={onQuit} style={styles.pill} accessibilityLabel={R_.endRound}><Txt size={15} font="semibold">{R_.endRound}</Txt></Press>
            </View>
          </View>
        ) : null}
      </View>
    </Portal>
  );
}

// ---------- a round finished ----------
function DoneView({ Q, rest, pause = 0, onAgain, onDone }: { Q: Sess; rest: boolean; pause?: number; onAgain: () => void; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  const full = Q.done >= Q.rounds, more = Q.rounds - Q.done;
  // a plan's rest between rounds: counts down, then the next round starts by itself
  const timed = !full && pause > 0;
  const [left, setLeft] = useState(pause);
  const go = useRef(onAgain); go.current = onAgain;
  useEffect(() => {
    if (!timed) return;
    const end = Date.now() + pause * 1000;
    const id = setInterval(() => {
      const l = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(l);
      if (l <= 0) { clearInterval(id); go.current(); }
    }, 250);
    return () => clearInterval(id);
  }, [timed, pause]);
  const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  return (
    <Portal>
      <View style={[StyleSheet.absoluteFill, styles.view, styles.done, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <Svg pointerEvents="none" width="100%" height="50%" style={{ position: 'absolute', top: 0, left: 0 }}>
          <Defs><RadialGradient id="rDone" cx="50%" cy="0%" rx="80%" ry="90%"><Stop offset="0" stopColor={EMBER} stopOpacity={0.16} /><Stop offset="1" stopColor={EMBER} stopOpacity={0} /></RadialGradient></Defs>
          <Rect x={0} y={0} width="100%" height="100%" fill="url(#rDone)" />
        </Svg>
        <View style={{ margin: 'auto' as never, alignItems: 'center', gap: 16, paddingHorizontal: 24 }}>
          <Txt size={110} font="light">{String(Q.done)}</Txt>
          <Txt size={24} center>{full ? R_.targetReached : R_.ofDone(Q.rounds)}</Txt>
          <View style={{ width: 280, gap: 8 }}>
            <Txt size={14} font="medium" color={colors.muted} center>{R_.kcalOf(Q.kcal.toFixed(1), Q.goal)}</Txt>
            <Bar frac={Q.kcal / Q.goal} height={4} />
          </View>
          <Txt size={15} color={colors.muted} center style={{ maxWidth: 300 }}>{full ? (Q.done === 1 ? R_.oneDone : R_.allDone) : R_.toGo(roundsWord(more), rest)}</Txt>
          {timed ? (
            <View style={{ alignItems: 'center', marginTop: 8 }}>
              <Txt size={12} font="headMed" color={colors.faint} spacing={0.1}>{R_.roundRestCaps}</Txt>
              <Txt size={56} font="light" color={EMBER}>{mmss}</Txt>
              <Txt size={13} color={colors.muted}>{R_.roundRestAuto}</Txt>
            </View>
          ) : null}
          <View style={[styles.row, { marginTop: 16 }]}>
            <Press onPress={onAgain} style={[styles.pill, !full && { backgroundColor: EMBER }]} accessibilityLabel={full ? R_.oneMore : timed ? R_.roundRestGo : R_.again}><Txt size={15} font="semibold" color={full ? '#FFFFFF' : '#000000'}>{full ? R_.oneMore : timed ? R_.roundRestGo : R_.again}</Txt></Press>
            <Press onPress={onDone} style={[styles.pill, full && { backgroundColor: EMBER }]} accessibilityLabel={full ? R_.finish : R_.enough}><Txt size={15} font="semibold" color={full ? '#000000' : '#FFFFFF'}>{full ? R_.finish : R_.enough}</Txt></Press>
          </View>
        </View>
      </View>
    </Portal>
  );
}

// ---------- history ----------
function HistorySheet({ data, onClose }: { data: RoundsData; onClose: () => void }) {
  const t = today(), now = dayTotals(data, t);
  const past = Object.keys(data.days).filter((d) => d < t && data.days[d].length).sort().reverse();
  const year = t.slice(0, 4);
  const goal = data.cfg.g;
  return (
    <Sheet tall onClose={onClose} title={R_.history}>
      <Txt size={16} font="medium">{R_.today}</Txt>
      <Txt size={14} color={colors.muted}>{now.n ? `${roundsWord(now.n)}, ${dur(now.s)}` : R_.noRounds}</Txt>
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Txt size={15} font="headMed">{R_.kcalBurnt(Math.round(now.k))}</Txt>
          <Txt size={14} color={colors.muted}>{now.k >= goal ? R_.goalReached(goal) : R_.goalOf(goal)}</Txt>
        </View>
        <Bar frac={now.k / goal} />
      </View>
      <Txt size={16} font="medium" style={{ marginTop: 16 }}>{R_.previous}</Txt>
      {past.length ? past.map((d) => {
        const x = dayTotals(data, d);
        return (
          <View key={d} style={styles.hRow}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt size={15} font="semibold">{new Date(d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: d.startsWith(year) ? undefined : 'numeric' })}</Txt>
              <Txt size={14} color={colors.muted}>{`${roundsWord(x.n)}, ${dur(x.s)}`}</Txt>
            </View>
            <View style={styles.marks}>{Array.from({ length: Math.min(x.n, 60) }, (_, i) => <View key={i} style={styles.mark} />)}</View>
          </View>
        );
      }) : <Txt size={14} color={colors.muted}>{R_.noHistory}</Txt>}
    </Sheet>
  );
}

// Your plan on the setup screen: who it's for, what you'll use, and Change. A light sweeps across it after a
// change, so you can see it took.
const PLAN_COPY = [null, { title: 'Everyday plan', sub: 'For most healthy adults. Builds up to running on the spot.' }, { title: 'Knee-friendly plan', sub: 'For a knee injury or arthritis. No jumping or deep knee bends.' }, { title: 'Gentle recovery plan', sub: 'For feeling weak or getting over an illness. Seated and lying first.' }];
const KIT_ORDER = [0, 2]; // No equipment, Dumbbells
function Sweep({ run, color, width, loop }: { run: number; color: string; width: number; loop?: boolean }) {
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!run && !loop) return;
    x.setValue(0);
    const one = Animated.timing(x, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.cubic), useNativeDriver: true });
    const a = loop ? Animated.loop(Animated.sequence([one, Animated.delay(1800)])) : one;
    a.start();
    return () => a.stop();
  }, [run, loop, x]);
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: x.interpolate({ inputRange: [0, 0.1, 0.9, 1], outputRange: [0, 1, 1, 0] }), transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-width * 0.6, width * 1.1] }) }] }]}>
      <Svg width={width * 0.5} height="100%">
        <Defs>
          <LinearGradient id={`sweep${color.slice(1)}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={color} stopOpacity={0} /><Stop offset="0.5" stopColor={color} stopOpacity={0.45} /><Stop offset="1" stopColor={color} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width="100%" height="100%" fill={`url(#sweep${color.slice(1)})`} />
      </Svg>
    </Animated.View>
  );
}

function PlanCard({ p, kit, shine, onChange }: { p: number; kit: number; shine: number; onChange: () => void }) {
  const [w, setW] = useState(320);
  const copy = PLAN_COPY[p] || PLAN_COPY[1]!;
  return (
    <Press onPress={onChange} to={0.985} style={styles.plan} onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityLabel={`${copy.title}, ${KITS[kit]}. ${R_.changePlan}`}>
      <View style={styles.kitDot} />
      <Txt size={15} font="semibold" numberOfLines={1} style={{ flex: 1 }}>{`${copy.title} · ${KITS[kit]}`}</Txt>
      <View style={styles.planBtn}><Txt size={13.5} font="semibold">{R_.change}</Txt></View>
      <Sweep run={shine} color={EMBER} width={w} />
    </Press>
  );
}

// The picker: the plan (who it's for) and what you'll use. Changes apply as you tap; Done closes.
function PlanPicker({ c, kit, pro, onPro, onPlan, onKit, onClose }: { c: Cfg; kit: number; pro: (i: number) => boolean; onPro: () => void; onPlan: (i: number) => void; onKit: (i: number) => void; onClose: (changed: boolean) => void }) {
  const start = useRef(`${c.p}-${kit}`).current;
  const close = () => onClose(`${c.p}-${kit}` !== start);
  return (
    <Sheet onClose={close} title={R_.pickTitle} footer={<Button label={R_.done} onPress={close} stops={[EMBER, EMBER, '#C93A14']} text="#000000" />}>
      <View style={{ gap: 10 }}>
        <Txt size={12} font="headMed" color={colors.muted} spacing={0.1}>{R_.planLbl}</Txt>
        {PLAN_COPY.map((g, i) => {
          if (!g) return null;
          const on = c.p === i;
          return (
            <Press key={g.title} onPress={() => onPlan(i)} to={0.98} style={[styles.pick, on && { borderColor: EMBER }]} accessibilityState={{ selected: on }} accessibilityLabel={g.title}>
              <View style={{ flex: 1, gap: 3 }}>
                <Txt size={16} font="semibold">{g.title}</Txt>
                <Txt size={13} color={colors.muted} lh={1.4}>{g.sub}</Txt>
              </View>
              <View style={[styles.pickDot, on && { borderColor: EMBER, backgroundColor: EMBER }]}>{on ? <Icon name="check" size={13} color="#000000" /> : null}</View>
            </Press>
          );
        })}
        <Txt size={12} font="headMed" color={colors.muted} spacing={0.1} style={{ marginTop: 10 }}>{R_.kitLbl}</Txt>
        <View style={styles.kits}>
          {KIT_ORDER.map((i) => {
            const on = kit === i, dis = !hasKit(c, i);
            return (
              <Press key={i} disabled={dis} onPress={() => (pro(i) ? onPro() : onKit(i))} to={0.96} style={[styles.kitOpt, on && { borderColor: EMBER, backgroundColor: EMBER + '1F' }, dis && { opacity: 0.35 }]} accessibilityState={{ selected: on, disabled: dis }} accessibilityLabel={KITS[i]}>
                <Txt size={13.5} font="semibold" center color={on ? EMBER : colors.fg}>{KITS[i]}</Txt>
                {pro(i) ? <View style={styles.proTag}><Txt size={9.5} font="bold" color="#000000">PRO</Txt></View> : null}
              </Press>
            );
          })}
        </View>
        <Txt size={12} color={colors.faint} lh={1.45}>{R_.plansCheck}</Txt>
      </View>
    </Sheet>
  );
}

// Start: big, ember, with a light sweeping across it now and then.
function StartButton({ label, onPress }: { label: string; onPress: () => void }) {
  const [w, setW] = useState(320);
  return (
    <Press onPress={onPress} to={0.97} style={styles.goBtn} onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityLabel={label}>
      <Icon name="play" size={22} color="#000000" />
      <Txt size={19} font="headMed" color="#000000">{label}</Txt>
      <Sweep run={1} loop color="#FFFFFF" width={w} />
    </Press>
  );
}

// A small pill with an icon, for figures that change as you set things up.
function Badge({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <View style={styles.badgeX}>
      {icon}
      <Txt size={14} font="headMed">{text}</Txt>
    </View>
  );
}

// Quick: your own round. Add exercises (from the library sheet), set time each and rounds, and start. Save it as
// your own plan with Pro.
const TIMES = [20, 30, 45, 60];
function QuickPane({ q, mine, pro, kg, openPro, onChange, onAdd, onSave, onDelete }: {
  q: Quick; mine: MyPlan[]; pro: boolean; kg: number; openPro: () => void; onChange: (q: Quick) => void; onAdd: () => void; onSave: (q: Quick) => void; onDelete: (i: number) => void;
}) {
  const est = quickEst(q, kg);
  const set = (p: Partial<Quick>) => onChange({ ...q, ...p });
  const ti = Math.max(0, TIMES.indexOf(q.s));
  return (
    <>
      {mine.length ? (
        <View style={styles.sec}>
          <Txt size={12} font="headMed" color={colors.muted} spacing={0.1}>{R_.yourPlans}</Txt>
          <FlatList data={mine} horizontal showsHorizontalScrollIndicator={false} keyExtractor={(m, i) => m.name + i} contentContainerStyle={{ gap: 8 }}
            renderItem={({ item: m, index: i }) => (
              <View style={styles.mineChip}>
                <Press onPress={() => onChange({ ex: [...m.ex], s: m.s, n: m.n })} to={0.96} style={{ paddingLeft: 14, paddingRight: 6, height: 40, justifyContent: 'center' }} accessibilityLabel={`${R_.load} ${m.name}`}>
                  <Txt size={13.5} font="semibold">{m.name}</Txt>
                </Press>
                <Press onPress={() => onDelete(i)} hitSlop={6} style={styles.mineDel} accessibilityLabel={`${R_.remove} ${m.name}`}><Trash2 size={14} color={colors.muted} strokeWidth={2} /></Press>
              </View>
            )} />
        </View>
      ) : null}

      {/* 1. what you'll do */}
      <View style={styles.sec}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Txt size={12} font="headMed" color={colors.muted} spacing={0.1}>{R_.yourRound}</Txt>
          {q.ex.length ? (
            <Press onPress={onAdd} to={0.95} hitSlop={6} style={styles.shuf} accessibilityLabel={R_.addEx}>
              <Icon name="plus" size={14} color={EMBER} />
              <Txt size={13} font="semibold">{R_.addEx}</Txt>
            </Press>
          ) : null}
        </View>
        {q.ex.length ? (
          <View style={styles.exList}>
            {q.ex.map((e, i) => (
              <View key={e}>
                {i ? <View style={styles.exSep} /> : null}
                <View style={styles.exRow}>
                  <View style={styles.exNo}><Txt size={12} font="headMed" color={EMBER}>{String(i + 1)}</Txt></View>
                  <View style={{ flex: 1 }}>
                    <Txt size={14.5} font="medium" numberOfLines={1}>{e}</Txt>
                    <Txt size={12} color={colors.muted}>{WEIGHT[e] ? R_.reps10 : `${q.s} sec`}</Txt>
                  </View>
                  <Press onPress={() => set({ ex: q.ex.filter((x) => x !== e) })} hitSlop={8} style={styles.exStep} accessibilityLabel={`${R_.remove} ${e}`}><Icon name="close" size={14} color={colors.muted} /></Press>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Press onPress={onAdd} to={0.98} style={styles.emptyQ} accessibilityLabel={R_.addEx}>
            <View style={styles.emptyIc}><Icon name="plus" size={20} color={EMBER} /></View>
            <Txt size={15} font="semibold">{R_.addEx}</Txt>
            <Txt size={13} color={colors.muted} center>{R_.quickEmpty}</Txt>
          </Press>
        )}
      </View>

      {/* 2. how long */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {([[R_.eachLbl, `${TIMES[ti]}s`, () => set({ s: TIMES[Math.max(0, ti - 1)] }), () => set({ s: TIMES[Math.min(3, ti + 1)] }), R_.timeLess, R_.timeMore],
          [R_.roundsLbl, String(q.n), () => set({ n: Math.max(1, q.n - 1) }), () => set({ n: Math.min(8, q.n + 1) }), R_.roundLess, R_.roundMore]] as const).map(([l, v, dn, up, aDn, aUp]) => (
          <View key={l} style={styles.qCtl}>
            <Txt size={11.5} font="headMed" color={colors.muted} spacing={0.1}>{l}</Txt>
            <View style={styles.stepRow}>
              <Press onPress={dn} style={styles.exStep} accessibilityLabel={aDn}><Txt size={18}>−</Txt></Press>
              <Txt size={18} font="headMed">{v}</Txt>
              <Press onPress={up} style={styles.exStep} accessibilityLabel={aUp}><Txt size={18}>+</Txt></Press>
            </View>
          </View>
        ))}
      </View>

      {/* 3. what it adds up to */}
      {q.ex.length ? (
        <View style={styles.badgeRow}>
          <Badge icon={<Clock size={15} color={EMBER} strokeWidth={2.4} />} text={R_.about(Math.max(1, Math.round(est.secs / 60)))} />
          <Badge icon={<Flame size={15} color={EMBER} strokeWidth={2.4} />} text={`${est.kcal} kcal`} />
        </View>
      ) : null}

      {q.ex.length ? (
        <Press onPress={() => (pro ? onSave(q) : openPro())} to={0.97} style={styles.saveBtn} accessibilityLabel={R_.savePlan}>
          <Icon name="plus" size={16} color={colors.fg} />
          <Txt size={14.5} font="semibold">{R_.savePlan}</Txt>
          {!pro ? <View style={styles.proTag}><Txt size={9.5} font="bold" color="#000000">PRO</Txt></View> : null}
        </Press>
      ) : null}
    </>
  );
}

// The library, in a sheet: what you need, then each exercise with add or added. Up to six.
function LibrarySheet({ q, pro, openPro, onChange, onClose }: { q: Quick; pro: boolean; openPro: () => void; onChange: (q: Quick) => void; onClose: () => void }) {
  const [lib, setLib] = useState(0);
  const locked = lib > 0 && !pro;
  const toggle = (e: string) => {
    if (locked) { openPro(); return; }
    if (q.ex.includes(e)) onChange({ ...q, ex: q.ex.filter((x) => x !== e) });
    else if (q.ex.length < QUICK_MAX) onChange({ ...q, ex: [...q.ex, e] });
  };
  return (
    <Sheet onClose={onClose} title={R_.addEx} tall footer={<Button label={R_.doneN(q.ex.length, QUICK_MAX)} onPress={onClose} stops={[EMBER, EMBER, '#C93A14']} text="#000000" />}>
      <View style={{ gap: 12 }}>
        <View style={styles.bar}>
          {LIB.map(([k], i) => (
            <Press key={k} onPress={() => setLib(i)} style={[styles.barBtn, lib === i && styles.barOn]} accessibilityState={{ selected: lib === i }} accessibilityLabel={k}>
              <Txt size={13} font="medium" color={lib === i ? '#000000' : colors.muted} numberOfLines={1}>{k}</Txt>
              {i > 0 && !pro && lib !== i ? <View style={styles.proDot} /> : null}
            </Press>
          ))}
        </View>
        {locked ? <Txt size={12.5} color={colors.muted}>{R_.proWhy}</Txt> : null}
        <View style={styles.exList}>
          {LIB[lib][1].map((e, i) => {
            const on = q.ex.includes(e), full = !on && q.ex.length >= QUICK_MAX;
            return (
              <View key={e}>
                {i ? <View style={[styles.exSep, { marginLeft: 14 }]} /> : null}
                <Press onPress={() => toggle(e)} disabled={full} to={0.99} style={[styles.exRow, full && { opacity: 0.4 }]} accessibilityState={{ selected: on, disabled: full }} accessibilityLabel={e}>
                  <View style={{ flex: 1 }}>
                    <Txt size={14.5} font="medium">{e}</Txt>
                    <Txt size={12} color={colors.muted} numberOfLines={1}>{CUES[e]}</Txt>
                  </View>
                  <View style={[styles.addDot, on && { backgroundColor: EMBER, borderColor: EMBER }]}>
                    {on ? <Icon name="check" size={14} color="#000000" /> : <Icon name="plus" size={14} color={colors.fg} />}
                  </View>
                </Press>
              </View>
            );
          })}
        </View>
      </View>
    </Sheet>
  );
}

// Walk: a walk or a run, each opening the map screen.
const WALK_ACC = { walk: '#5CC8B4', run: EMBER };
function WalkPane({ onPick }: { onPick: (k: 'walk' | 'run') => void }) {
  return (
    <View style={{ gap: 12 }}>
      {(['walk', 'run'] as const).map((k) => (
        <Press key={k} onPress={() => onPick(k)} to={0.98} style={[styles.walkCard, { borderColor: WALK_ACC[k] + '55' }]} accessibilityLabel={k === 'run' ? R_.goRun : R_.goWalk}>
          <View style={[styles.walkIc, { backgroundColor: WALK_ACC[k] + '22' }]}>{k === 'run' ? <Zap size={24} color={WALK_ACC[k]} strokeWidth={2.2} /> : <Footprints size={24} color={WALK_ACC[k]} strokeWidth={2.2} />}</View>
          <View style={{ flex: 1, gap: 3 }}>
            <Txt size={17} font="semibold">{k === 'run' ? R_.goRun : R_.goWalk}</Txt>
            <Txt size={13} color={colors.muted} lh={1.4}>{k === 'run' ? R_.runLine : R_.walkLine}</Txt>
          </View>
          <Icon name="chev" size={16} color={colors.muted} />
        </Press>
      ))}
      <Txt size={12} color={colors.faint} lh={1.45}>{R_.walkNote}</Txt>
    </View>
  );
}

// Home, above the nav: the daily burn goal with a small ring of today's progress; opens the goal sheet.
function MiniRing({ size, frac, stroke = 4 }: { size: number; frac: number; stroke?: number }) {
  const r = (size - stroke) / 2, len = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.12)" strokeWidth={stroke} fill="none" />
      {frac > 0 ? <Circle cx={size / 2} cy={size / 2} r={r} stroke={EMBER} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${Math.max(0.01, len * Math.min(1, frac))} ${len}`} /> : null}
    </Svg>
  );
}
function GoalPill({ done, goal, onPress }: { done: number; goal: number; onPress: () => void }) {
  return (
    <Press onPress={onPress} to={0.96} style={styles.goalPill} accessibilityLabel={R_.goalA(done, goal)}>
      <MiniRing size={32} frac={goal ? done / goal : 0} />
      <View>
        <Txt size={11} color={colors.muted}>{R_.goalTitle}</Txt>
        <Txt size={14} font="headMed">{`${done} / ${goal} kcal`}</Txt>
      </View>
      <Icon name="chev" size={14} color={colors.muted} />
    </Press>
  );
}

// The goal sheet: today against the goal (rounds, walks and runs, other activity), then this week as bars.
function GoalSheet({ goal, onGoal, onClose, onHistory }: { goal: number; onGoal: (g: number) => void; onClose: () => void; onHistory: () => void }) {
  const { gym } = useStore();
  const k = today();
  const total = Math.round(burntOn(gym, k));
  const rows: [string, string, number][] = [
    [R_.gRounds, roundsWord(roundsOn(gym, k).length), roundsKcal(gym, k)],
    [R_.gWalks, R_.gWalksN(walksOn(gym, k).length), Math.round(walksKcal(gym, k))],
    [R_.gOther, '', Math.round(manualOn(gym, k))],
  ];
  const days = weekKeys(k).map((d) => ({ d, v: Math.round(burntOn(gym, d)) }));
  const wk = days.reduce((a, x) => a + x.v, 0), hit = days.filter((x) => x.v >= goal && goal > 0).length;
  const top = Math.max(goal * 1.25, ...days.map((x) => x.v), 1), H = 120;
  return (
    <Sheet onClose={onClose} title={R_.goalTitle} tall>
      <View style={{ gap: 20 }}>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <View style={{ width: 150, height: 150, alignItems: 'center', justifyContent: 'center' }}>
            <View style={StyleSheet.absoluteFill}><MiniRing size={150} frac={goal ? total / goal : 0} stroke={12} /></View>
            <Txt size={34} font="light">{String(total)}</Txt>
            <Txt size={12.5} color={colors.muted}>{R_.ofKcal(goal)}</Txt>
          </View>
          <Txt size={14} color={total >= goal ? EMBER : colors.muted}>{total >= goal ? R_.goalHit : R_.goalLeft(goal - total)}</Txt>
        </View>
        <View style={styles.gCard}>
          <Txt size={12} font="headMed" color={colors.muted} spacing={0.1}>{R_.gToday}</Txt>
          {rows.map(([l, sub, v]) => (
            <View key={l} style={styles.gRow}>
              <View style={{ flex: 1 }}>
                <Txt size={14.5} font="medium">{l}</Txt>
                {sub ? <Txt size={12} color={colors.muted}>{sub}</Txt> : null}
              </View>
              <Txt size={15} font="semibold">{`${v} kcal`}</Txt>
            </View>
          ))}
        </View>
        <View style={styles.gCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Txt size={12} font="headMed" color={colors.muted} spacing={0.1}>{R_.gWeek}</Txt>
            <Txt size={12.5} color={colors.muted}>{R_.gWeekSum(wk, hit)}</Txt>
          </View>
          <View style={{ height: H + 20, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingTop: 4 }}>
            <View pointerEvents="none" style={[styles.gLine, { bottom: 20 + (goal / top) * H }]} />
            {days.map((x, i) => {
              const on = x.d === k, hitD = goal > 0 && x.v >= goal;
              return (
                <View key={x.d} style={{ alignItems: 'center', gap: 6, flex: 1 }} accessibilityLabel={`${x.v} kcal`}>
                  <View style={{ width: 18, height: Math.max(4, (x.v / top) * H), borderRadius: 9, backgroundColor: hitD ? EMBER : on ? 'rgba(255,91,46,0.5)' : 'rgba(255,255,255,0.16)' }} />
                  <Txt size={11} font={on ? 'semibold' : 'regular'} color={on ? colors.fg : colors.faint}>{'MTWTFSS'[i]}</Txt>
                </View>
              );
            })}
          </View>
        </View>
        <Press onPress={onHistory} to={0.97} style={styles.saveBtn} accessibilityLabel={R_.history}>
          <Repeat size={16} color={colors.fg} strokeWidth={2.2} />
          <Txt size={14.5} font="semibold">{R_.allRounds}</Txt>
        </Press>
        <View style={[styles.gCard, { flexDirection: 'row', alignItems: 'center' }]}>
          <View style={{ flex: 1 }}>
            <Txt size={14.5} font="medium">{R_.goalSet}</Txt>
            <Txt size={12} color={colors.muted}>{R_.goalSetSub}</Txt>
          </View>
          <Press onPress={() => onGoal(Math.max(10, goal - 10))} hitSlop={4} style={styles.exStep} accessibilityLabel={R_.goalLess}><Txt size={18}>−</Txt></Press>
          <Txt size={16} font="headMed" center style={{ minWidth: 48 }}>{String(goal)}</Txt>
          <Press onPress={() => onGoal(Math.min(2000, goal + 10))} hitSlop={4} style={styles.exStep} accessibilityLabel={R_.goalMore}><Txt size={18}>+</Txt></Press>
        </View>
      </View>
    </Sheet>
  );
}

// Home, above the nav: calories burnt today as a glowing ember bar against the daily goal; opens the goal sheet.
function BurnBar({ done, goal, onPress }: { done: number; goal: number; onPress: () => void }) {
  const [w, setW] = useState(0);
  const frac = goal > 0 ? Math.min(1, done / goal) : 0;
  return (
    <Press onPress={onPress} to={0.98} style={styles.burnBar} accessibilityLabel={R_.goalA(done, goal)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Flame size={15} color={EMBER} fill={EMBER} strokeWidth={1.6} />
        <Txt size={13} color={colors.muted} style={{ flex: 1 }}>{R_.burnToday}</Txt>
        <Txt size={15} font="headMed">{String(done)}</Txt>
        <Txt size={12.5} color={colors.muted}>{`/ ${goal} kcal`}</Txt>
        <Icon name="chev" size={13} color={colors.muted} />
      </View>
      <View style={styles.bbTrack} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {frac > 0 && w ? (
          <View style={[styles.bbFill, { width: Math.max(10, w * frac), boxShadow: `0px 0px 12px 0px ${EMBER}99` }]}>
            <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
              <Defs>
                <LinearGradient id="bbGrad" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor="#FFB08F" /><Stop offset="0.55" stopColor={EMBER} /><Stop offset="1" stopColor="#FF3D0A" />
                </LinearGradient>
              </Defs>
              <Rect x={0} y={0} width="100%" height="100%" rx={5} fill="url(#bbGrad)" />
            </Svg>
          </View>
        ) : null}
      </View>
    </Press>
  );
}

// A glowing ember progress bar (today's calories against the target).
function GlowBar({ frac }: { frac: number }) {
  const [w, setW] = useState(0);
  const f = Math.max(0, Math.min(1, frac));
  return (
    <View style={styles.bbTrack} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {f > 0 && w ? (
        <View style={[styles.bbFill, { width: Math.max(10, w * f), boxShadow: `0px 0px 12px 0px ${EMBER}99` }]}>
          <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="gbGrad" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#FFB08F" /><Stop offset="0.55" stopColor={EMBER} /><Stop offset="1" stopColor="#FF3D0A" />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width="100%" height="100%" rx={5} fill="url(#gbGrad)" />
          </Svg>
        </View>
      ) : null}
    </View>
  );
}

// Before a workout: how much to burn this session (100 to 800 kcal), the level and the rounds that makes; Next
// starts it. Not in the mood: a walk or run instead.
const LEVEL_NAMES = ['', 'Easy', 'Light', 'Steady', 'Strong', 'Intense'];
// After Start Workout: Plan (the default) or Quick. Plan shows the plan you follow, its weeks and that
// week's sessions, with the next one picked; Next starts it. Quick is the calories slider, equipment and level.
function SessionSheet({ st, level, rounds, mins, isPro, kit, kitPro, onKit, onSt, onLevel, onNext, onWalk, onClose, plan, done, kg, onPlan, onPick, onCreate }: {
  plan: CuratedPlan | null; done: Record<string, string>; kg: number; onPlan: (x: Session) => void; onPick: () => void; onCreate: () => void;
  st: number; level: number; rounds: (l: number, st: number) => number; mins: (l: number, st: number) => number; isPro: (l: number) => boolean;
  kit: number; kitPro: boolean; onKit: (k: number) => void;
  onSt: (v: number) => void; onLevel: (l: number) => void; onNext: (v: number) => void; onWalk: () => void; onClose: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(st); // while dragging, only this sheet updates; it's saved when you let go
  const n = rounds(level, v);
  const [mode, setMode] = useState<'plan' | 'quick'>('plan');
  const weeks = plan ? schedule(plan, kg) : [];
  const next = weeks.flat().find((x) => !done[x.key]) || weeks[0]?.[0] || null;
  const [wk, setWk] = useState(next ? next.week - 1 : 0);
  const [pick, setPick] = useState<string | null>(next ? next.key : null);
  const chosen = weeks[wk]?.find((x) => x.key === pick) || weeks[wk]?.find((x) => !done[x.key]) || weeks[wk]?.[0] || null;
  const canGo = mode === 'quick' || !!chosen;
  return (
    <Sheet onClose={onClose} title={mode === 'plan' ? R_.planSheetTitle : R_.sessQ} footer={
      <View style={{ gap: 14 }}>
        <Press onPress={() => (mode === 'quick' ? onNext(v) : chosen ? onPlan(chosen) : onPick())} to={0.97} style={[styles.goBtn, !canGo && { opacity: 0.4 }]} disabled={!canGo} accessibilityLabel={R_.nextBtn}>
          <Txt size={18} font="headMed" color="#000000">{R_.nextBtn}</Txt>
          <Icon name="chev" size={18} color="#000000" />
        </Press>
        <Press onPress={onWalk} to={0.98} style={styles.walkBig} accessibilityLabel={R_.walkShort}>
          <View style={styles.walkBigIc}><Footprints size={22} color="#5CC8B4" strokeWidth={2.2} /></View>
          <View style={{ flex: 1 }}>
            <Txt size={12.5} color={colors.muted}>{R_.notFeeling}</Txt>
            <Txt size={16} font="semibold">{R_.walk}</Txt>
          </View>
          <Icon name="chev" size={16} color={colors.muted} />
        </Press>
      </View>
    }>
      <View style={{ gap: 18 }}>
        <View style={styles.modeRow} accessibilityRole="tablist">
          {(['plan', 'quick'] as const).map((m) => (
            <Press key={m} onPress={() => setMode(m)} style={[styles.modeOpt, mode === m && styles.modeOnW]} accessibilityRole="tab" accessibilityState={{ selected: mode === m }} accessibilityLabel={m === 'plan' ? R_.modePlan : R_.modeQuick}>
              <Txt size={14.5} font="semibold" color={mode === m ? '#000000' : colors.fg}>{m === 'plan' ? R_.modePlan : R_.modeQuick}</Txt>
            </Press>
          ))}
        </View>
        {mode === 'plan' ? (
          !plan ? (
            <View style={[styles.dayRow, { flexDirection: 'column', alignItems: 'flex-start', gap: 6, padding: 18 }]}>
              <Txt size={17} font="head">{R_.noPlan}</Txt>
              <Txt size={13} color={colors.muted}>{R_.noPlanSub}</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                <Press onPress={onPick} to={0.97} style={[styles.wkChip, styles.wkChipOn]} accessibilityLabel={R_.choosePlan}>
                  <Txt size={14} font="semibold" color={EMBER}>{R_.choosePlan}</Txt>
                </Press>
                <Press onPress={onCreate} to={0.97} style={styles.wkChip} accessibilityLabel={R_.ypCreate}>
                  <Txt size={14} font="semibold">{R_.ypCreate}</Txt>
                </Press>
              </View>
            </View>
          ) : (
            <View style={{ gap: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt size={12} color={colors.muted}>{plan.mine ? R_.ypEyebrow : R_.heroEyebrow}</Txt>
                  <Txt size={17} font="head" numberOfLines={1}>{plan.name}</Txt>
                </View>
                <Press onPress={onPick} hitSlop={8} style={styles.wkChip} accessibilityLabel={R_.changePlan}>
                  <Txt size={13} font="semibold">{R_.change}</Txt>
                </Press>
              </View>
              {plan.mine ? null : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {weeks.map((w, i) => {
                  const all = w.every((x) => done[x.key]);
                  return (
                    <Press key={i} onPress={() => { setWk(i); setPick(null); }} style={[styles.wkChip, i === wk && styles.wkChipOn]} accessibilityState={{ selected: i === wk }} accessibilityLabel={R_.planWeekN(i + 1)}>
                      {all ? <Check size={14} color={EMBER} strokeWidth={3} /> : null}
                      <Txt size={13.5} font="semibold" color={i === wk ? EMBER : colors.fg}>{R_.planWeekN(i + 1)}</Txt>
                    </Press>
                  );
                })}
              </ScrollView>}
              <View style={{ gap: 8 }}>
                {(weeks[wk] || []).map((x) => {
                  const on = chosen?.key === x.key, ok = !!done[x.key];
                  const est = sessEst(x, kg);
                  return (
                    <Press key={x.key} onPress={() => setPick(x.key)} to={0.98} style={[styles.dayRow, on && styles.dayRowOn]} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={plan.mine ? R_.planDayN(x.day) : `${R_.planDayN(x.day)}, ${x.name}`}>
                      <View style={[styles.radio, on && { borderColor: EMBER }]}>{on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: EMBER }} /> : null}</View>
                      <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                        <Txt size={15} font="semibold">{plan.mine ? R_.planDayN(x.day) : `${R_.planDayN(x.day)} · ${x.name}`}</Txt>
                        <Txt size={12} color={colors.muted} numberOfLines={1}>{x.walk ? R_.walkDayLine(x.walk) : x.ex.join(' · ')}</Txt>
                        <Txt size={12} color={colors.faint}>{x.walk ? R_.walkMeta(est.mins, fmtK(est.kcal)) : R_.sessMeta(x.n, est.mins, fmtK(est.kcal), x.ex.some((e) => WEIGHT[e]))}</Txt>
                      </View>
                      {ok ? <View style={styles.dayDoneTick}><Check size={13} color="#000000" strokeWidth={3} /></View> : null}
                    </Press>
                  );
                })}
              </View>
            </View>
          )
        ) : null}
        {mode === 'quick' ? (<>
        <View style={{ alignItems: 'center', gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <Txt size={60} font="light">{String(v)}</Txt>
            <Txt size={17} color={colors.muted}>kcal</Txt>
          </View>
          <Txt size={13} color={colors.muted}>{R_.thisSession}</Txt>
        </View>
        <Slider min={100} max={800} step={10} value={v} label={R_.sessQ} onChange={setV} onRelease={onSt} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: -10 }}>
          <Txt size={11.5} color={colors.faint}>100</Txt>
          <Txt size={11.5} color={colors.faint}>800</Txt>
        </View>
        <View style={styles.eqRow} accessibilityRole="radiogroup" accessibilityLabel={R_.equipWord}>
          {[0, 2].map((k) => {
            const on = kit === k;
            return (
              <Press key={k} onPress={() => onKit(k)} to={0.97} style={[styles.eqOpt, on && styles.eqOn]} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={k ? R_.kitDb : `${R_.equipWord}: ${R_.kitNone}`}>
                {k ? <Dumbbell size={16} color={on ? EMBER : colors.muted} strokeWidth={2.2} /> : null}
                <Txt size={14.5} font="semibold" color={on ? EMBER : colors.fg}>{k ? R_.kitDb : R_.kitNone}</Txt>
                {k && kitPro ? <View style={styles.proTag}><Txt size={9.5} font="bold" color="#000000">PRO</Txt></View> : null}
              </Press>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', gap: 10, zIndex: 20 }}>
          <View style={{ flex: 1.3, zIndex: 20 }}>
            <Press onPress={() => setOpen((o) => !o)} to={0.98} style={styles.sel} accessibilityLabel={`${R_.levelWord} ${level}`} accessibilityState={{ expanded: open }}>
              <View style={{ flex: 1 }}>
                <Txt size={11.5} color={colors.muted}>{R_.levelWord}</Txt>
                <Txt size={16} font="semibold">{`${level} · ${LEVEL_NAMES[level]}`}</Txt>
              </View>
              <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}><Icon name="chev" size={15} color={colors.muted} /></View>
            </Press>
          </View>
          <View style={[styles.sel, { flex: 1, backgroundColor: 'rgba(255,91,46,0.1)', borderColor: 'rgba(255,91,46,0.35)' }]} accessibilityLabel={`${roundsWord(n)}, ${R_.about(mins(level, v))}`}>
            <View style={{ flex: 1 }}>
              <Txt size={11.5} color={colors.muted}>{R_.roundsWordCap}</Txt>
              <Txt size={16} font="semibold">{`${n} · ${R_.about(mins(level, v))}`}</Txt>
            </View>
          </View>
        </View>
        {open ? (
          <View style={styles.menuIn}>
            {[1, 2, 3, 4, 5].map((l) => (
              <Press key={l} onPress={() => { setOpen(false); onLevel(l); }} style={styles.menuRow} accessibilityState={{ selected: l === level }} accessibilityLabel={`${R_.levelWord} ${l}`}>
                <Txt size={15} font={l === level ? 'semibold' : 'regular'} color={l === level ? EMBER : colors.fg} style={{ flex: 1 }}>{`${l} · ${LEVEL_NAMES[l]}`}</Txt>
                <Txt size={12.5} color={colors.muted}>{roundsWord(rounds(l, v))}</Txt>
                {isPro(l) ? <View style={[styles.proTag, { marginLeft: 8 }]}><Txt size={9.5} font="bold" color="#000000">PRO</Txt></View> : null}
              </Press>
            ))}
          </View>
        ) : null}
        </>) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  wrapHome: { justifyContent: 'flex-start', paddingHorizontal: 0 },
  homeList: { flexGrow: 1, justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 6, gap: 16, width: '100%', maxWidth: 560, alignSelf: 'center' },
  statRow: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 10, borderRadius: 20, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  startWrap: { height: PILL_H + 18, justifyContent: 'flex-end', alignItems: 'center', marginTop: 4 },
  startPill: { width: '100%', height: PILL_H, borderRadius: PILL_H / 2, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18 },
  playDot: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#0A0A0A', alignItems: 'center', justifyContent: 'center' },
  plansHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: -8 },
  planCard: { width: 150, height: 212, borderRadius: 24, overflow: 'hidden', borderWidth: 1 },
  planIcBadge: { position: 'absolute', top: 10, left: 10, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)', borderWidth: 1 },
  planPhotoBox: { width: '100%', height: 128, backgroundColor: '#0A0A0A' },
  planIc: { position: 'absolute', top: 8, left: 8, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.55)' },
  planWide: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, paddingLeft: 20, borderRadius: 22, overflow: 'hidden', borderWidth: 1 },
  planThumb: { width: 96, height: 96, borderRadius: 16, backgroundColor: '#0A0A0A' },
  breatheGlow: { position: 'absolute', left: 14, right: 14, top: 10, bottom: 0, borderRadius: PILL_H / 2, boxShadow: '0px 12px 44px 2px rgba(255,91,46,0.75)' },
  hero: { gap: 8, padding: 20, paddingBottom: 22, borderRadius: 26, backgroundColor: '#0B0B0D', borderWidth: 1.2, boxShadow: '0px 20px 50px -26px rgba(255,91,46,0.55)' },
  planPill: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', height: 34, paddingHorizontal: 14, borderRadius: 17, borderWidth: 1 },
  heroLine: { height: 1, backgroundColor: 'rgba(255,255,255,0.1)' },
  todayCol: { gap: 5, alignItems: 'flex-start', paddingLeft: 14, borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.1)' },
  dayPill: { flex: 1, minWidth: 0, alignItems: 'center', gap: 2, paddingTop: 10, paddingBottom: 10, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  dayToday: { borderColor: 'rgba(255,91,46,0.65)', backgroundColor: 'rgba(255,91,46,0.08)' },
  dayRing: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.6, borderColor: 'rgba(255,255,255,0.35)', marginTop: 6, alignItems: 'center', justifyContent: 'center' },
  dayRingDone: { backgroundColor: EMBER, borderColor: EMBER },
  heroGo: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(255,91,46,0.12)', borderWidth: 1, borderColor: 'rgba(255,91,46,0.28)', alignItems: 'center', justifyContent: 'center' },
  todayRow: { flexDirection: 'row', gap: 8 },
  todayPill: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8, height: 54, paddingLeft: 7, paddingRight: 10, borderRadius: 27, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  todayIc: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,91,46,0.14)' },
  modeRow: { flexDirection: 'row', gap: 6, padding: 4, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  modeOpt: { flex: 1, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  modeOnW: { backgroundColor: '#F5F5F7' },
  wkChip: { height: 38, paddingHorizontal: 14, borderRadius: 19, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  wkChipOn: { backgroundColor: 'rgba(255,91,46,0.14)', borderColor: EMBER },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: '#0B0B0D' },
  dayRowOn: { borderColor: EMBER, backgroundColor: 'rgba(255,91,46,0.08)' },
  proBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 20, paddingHorizontal: 7, borderRadius: 10, backgroundColor: '#FFC44D' },
  nextChip: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 28, paddingHorizontal: 11, borderRadius: 14, backgroundColor: 'rgba(255,91,46,0.12)', borderWidth: 1, borderColor: 'rgba(255,91,46,0.3)' },
  heroBar: { height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  heroFill: { height: '100%', borderRadius: 5, backgroundColor: EMBER },
  pillSep: { width: 1.5, height: 34, backgroundColor: 'rgba(0,0,0,0.2)', marginLeft: 6 },
  plansBack: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  dbToggle: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingRight: 14, borderRadius: 20, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', marginBottom: 4 },
  swTrack: { width: 48, height: 28, borderRadius: 14, padding: 3, backgroundColor: 'rgba(255,255,255,0.16)' },
  swOn: { backgroundColor: EMBER },
  swKnob: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF' },
  dayDoneTick: { width: 24, height: 24, borderRadius: 12, backgroundColor: EMBER, alignItems: 'center', justifyContent: 'center' },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
  goalCard: { gap: 14, padding: 18, borderRadius: 24, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  goalBar: { height: 10, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  goalFill: { height: '100%', borderRadius: 99, backgroundColor: EMBER },
  orbShadow: { boxShadow: '0px 30px 90px -24px rgba(255,91,46,0.25)' },
  play: { borderRadius: 99, alignItems: 'center', justifyContent: 'center', backgroundColor: EMBER },
  count: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, paddingLeft: 6, paddingRight: 16, borderRadius: 99, backgroundColor: '#121213', borderWidth: 1, borderColor: '#2C2C2E' },
  badges: { flexDirection: 'row', gap: 8 },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingLeft: 16, paddingRight: 12, borderRadius: 22, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  planBtn: { height: 38, paddingHorizontal: 16, borderRadius: 19, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  sec: { gap: 10 },
  modes: { flexDirection: 'row', gap: 6, padding: 4, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.06)' },
  modeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 44, borderRadius: 22 },
  modeOn: { backgroundColor: EMBER },
  badgeRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  badgeX: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 38, paddingHorizontal: 14, borderRadius: 19, backgroundColor: 'rgba(255,91,46,0.12)', borderWidth: 1, borderColor: 'rgba(255,91,46,0.35)' },
  emptyQ: { alignItems: 'center', gap: 8, paddingVertical: 26, paddingHorizontal: 20, borderRadius: 22, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(255,91,46,0.45)', backgroundColor: 'rgba(255,91,46,0.05)' },
  emptyIc: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,91,46,0.15)' },
  qCtl: { flex: 1, gap: 8 },
  addDot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)' },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 14, backgroundColor: 'rgba(0,0,0,0.92)', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' },
  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 52, paddingHorizontal: 6, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.06)' },
  libWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  libChip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 12, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  libOn: { borderColor: EMBER, backgroundColor: 'rgba(255,91,46,0.1)' },
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 50, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  mineChip: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, backgroundColor: 'rgba(255,91,46,0.1)', borderWidth: 1, borderColor: 'rgba(255,91,46,0.35)' },
  mineDel: { width: 32, height: 40, alignItems: 'center', justifyContent: 'center' },
  walkCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1 },
  walkIc: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  goalPill: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 54, paddingLeft: 11, paddingRight: 16, borderRadius: 27, backgroundColor: '#141416', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  gCard: { gap: 10, padding: 16, borderRadius: 22, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  gRow: { flexDirection: 'row', alignItems: 'center', minHeight: 40 },
  gLine: { position: 'absolute', left: 0, right: 0, height: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,91,46,0.6)' },
  shuf: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 13, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  exChip: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingLeft: 8, paddingRight: 14, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  ownCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 24, borderWidth: 1.2, borderColor: 'rgba(110,230,150,0.32)', backgroundColor: 'rgba(110,230,150,0.06)' },
  ownIc: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)' },
  exList: { borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10 },
  exSep: { height: 1, marginLeft: 54, backgroundColor: 'rgba(255,255,255,0.07)' },
  exNo: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,91,46,0.14)' },
  exStep: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  kitChip: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.07)' },
  kitDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: EMBER },
  kits: { flexDirection: 'row', gap: 8 },
  kitOpt: { flex: 1, minHeight: 56, paddingHorizontal: 8, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: colors.surf, borderWidth: 1.5, borderColor: colors.line },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, backgroundColor: colors.surf, borderWidth: 1.5, borderColor: colors.line },
  pickDot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.lineHi },
  proTag: { paddingHorizontal: 7, height: 18, borderRadius: 9, justifyContent: 'center', backgroundColor: EMBER },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 30, paddingHorizontal: 11, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  countN: { minWidth: 34, height: 34, paddingHorizontal: 9, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: EMBER },
  countRule: { width: 1, height: 18, backgroundColor: '#3A3A3D' },
  setup: { width: '100%', maxWidth: 400, gap: 16 },
  bk: { flexDirection: 'row', alignItems: 'center' },
  backBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginLeft: -12 },
  bar: { flexDirection: 'row', padding: 4, borderRadius: 28, backgroundColor: '#121213', borderWidth: 1, borderColor: '#2C2C2E' },
  barBtn: { flex: 1, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  barOn: { backgroundColor: '#FFFFFF' },
  proDot: { position: 'absolute', top: 8, right: 10, width: 6, height: 6, borderRadius: 3, backgroundColor: '#F5C04A' },
  tr: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingVertical: 15, paddingHorizontal: 20, borderRadius: 22, backgroundColor: '#121213', borderWidth: 1, borderColor: '#2C2C2E' },
  goBtn: { flexDirection: 'row', gap: 10, height: 64, borderRadius: 32, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: EMBER, boxShadow: '0px 14px 36px -10px rgba(255,91,46,0.6)' },
  today: { gap: 12, padding: 16, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  tgtRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)' },
  sugg: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14, backgroundColor: 'rgba(255,91,46,0.1)', borderWidth: 1, borderColor: 'rgba(255,91,46,0.3)' },
  sessCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderRadius: 20, overflow: 'hidden', backgroundColor: 'rgba(255,91,46,0.08)', borderWidth: 1, borderColor: 'rgba(255,91,46,0.3)' },
  sessCell: { flex: 1, alignItems: 'center', gap: 4 },
  sessRule: { width: 1, height: 44, backgroundColor: 'rgba(255,91,46,0.25)' },
  runLv: { flexDirection: 'row', gap: 6, padding: 4, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.06)' },
  runLvBtn: { width: 50, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  runShuf: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  runBar: { width: '100%', maxWidth: 360, gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, backgroundColor: '#121214', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  tgtBtn: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  black: { backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center', gap: 6, zIndex: 10 },
  sel: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 62, paddingHorizontal: 14, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  menu: { position: 'absolute', bottom: 68, left: 0, width: 280, padding: 6, borderRadius: 18, backgroundColor: '#1A1A1D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', boxShadow: '0px 18px 40px rgba(0,0,0,0.6)' },
  menuRow: { flexDirection: 'row', alignItems: 'center', height: 48, paddingHorizontal: 12, borderRadius: 12 },
  eqRow: { flexDirection: 'row', gap: 6, padding: 4, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  eqOpt: { flex: 1, height: 44, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  eqOn: { backgroundColor: 'rgba(255,91,46,0.14)' },
  menuIn: { marginTop: -8, padding: 6, borderRadius: 18, backgroundColor: '#1A1A1D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  walkBig: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 14, borderRadius: 20, backgroundColor: 'rgba(92,200,180,0.1)', borderWidth: 1, borderColor: 'rgba(92,200,180,0.35)' },
  walkBigIc: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(92,200,180,0.18)' },
  notRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  modeWrap: { position: 'absolute', left: 20, right: 20, alignItems: 'center', zIndex: 2 },
  burnBar: { width: '100%', maxWidth: 400, gap: 10, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, borderRadius: 22, backgroundColor: '#121214', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  bbTrack: { height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'visible' },
  bbFill: { height: 10, borderRadius: 5, overflow: 'hidden' },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 46, paddingLeft: 16, paddingRight: 20, borderRadius: 23, backgroundColor: '#121213', borderWidth: 1, borderColor: '#38383B' },
  view: { zIndex: 70, elevation: 70, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  done: { justifyContent: 'center' },
  rn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 99, backgroundColor: EMBER },
  dialIn: { position: 'absolute', top: '11.5%', left: '11.5%', right: '11.5%', bottom: '11.5%', alignItems: 'center', justifyContent: 'center', gap: 6 },
  cnt: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  cntBtn: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1F1F21' },
  ctl: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 36 },
  ctlBtn: { alignItems: 'center', gap: 8, minWidth: 64 },
  ctlIc: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: '#161618' },
  ctlMain: { width: 76, height: 76, borderRadius: 38, backgroundColor: EMBER },
  stop: { backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  pill: { minWidth: 132, height: 56, paddingHorizontal: 24, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1A1A1A' },
  lSheet: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '92%', zIndex: 81, elevation: 81, backgroundColor: '#E9E9EA', borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' },
  lHead: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 12 },
  lDone: { width: 72, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000' },
  lH: { paddingHorizontal: 8, paddingTop: 12, paddingBottom: 10 },
  lCard: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 20 },
  seg: { flexDirection: 'row', padding: 3, borderRadius: 24, backgroundColor: '#EFEFEF' },
  segBtn: { flex: 1, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: EMBER },
  hd: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  set: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 50, paddingVertical: 3 },
  stepBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EFEFEF' },
  brief: { marginTop: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#E2E2E2' },
  other: { marginTop: 12, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#E2E2E2', gap: 10, alignItems: 'flex-start' },
  explore: { height: 44, paddingHorizontal: 18, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000' },
  lPlan: { padding: 18, paddingRight: 52, borderRadius: 24, backgroundColor: '#FFFFFF', gap: 4, borderWidth: 2, borderColor: 'transparent' },
  lPlanDot: { position: 'absolute', right: 20, top: 24, width: 14, height: 14, borderRadius: 7, backgroundColor: EMBER },
  two: { flexDirection: 'row', gap: 10, marginTop: 10, marginBottom: 8 },
  inp: { height: 44, marginTop: 4, marginBottom: 8, paddingHorizontal: 14, borderRadius: 14, backgroundColor: '#EFEFEF', color: '#000000', fontFamily: 'Unbounded500', fontSize: 15 },
  hRow: { gap: 8, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  marks: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  mark: { width: 26, height: 6, borderRadius: 3, backgroundColor: EMBER },
});
