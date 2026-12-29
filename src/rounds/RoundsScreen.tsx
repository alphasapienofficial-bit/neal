// Workout: Rounds. The glossy black orb starts it; the card flips over to ask what you'll use, a level and
// how many calories to burn, which sets the rounds. Each round runs four exercises back to back with a
// moving figure, a countdown (or a rep counter for weighted moves) and a calorie bar. The mix changes after
// every round. Change Mode holds the plan, level, exercise times and settings; the count chip opens history.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, AppState, Easing, NativeModules, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Flame, Footprints, Repeat, SlidersHorizontal } from 'lucide-react-native';
import { WalkScreen } from '../components/workout/Walk';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { addDays, today } from '../helpers/dates';
import { useStore } from '../store';
import { Icon } from '../components/Icon';
import { Portal } from '../components/Portal';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { BELOW_H, GlossOrb, startOrbSize } from '../components/StartFlow';
import { HomeHero, streak } from '../components/HomeHero';
import { CalmTabs } from '../screens/Meditate';
import { Tab } from '../constants/types';
import { Txt } from '../components/Txt';
import { useBack } from '../components/useBack';
import { NAV_H } from '../components/Chrome';
import {
  burn, Cfg, CUES, cur, dayTotals, dur, ease, emptyRounds, hasKit, KITS, kitOf, LIGHT, MET, PLANS, resetT, roundsWord, RoundsData, setT, shuffle, SWAP, target, WEIGHT,
} from './data';
import { Bar, EMBER, Figure, Ring, Slider } from './ui';

const R_ = content.rounds;
const Voice = NativeModules.Voice as undefined | { prepare: () => void; say: (t: string) => void; hush: () => void; beep: (f: number, ms: number) => void; keepAwake: (on: boolean) => void };
const READY = 4000; // time to get in place before each round
const FREE_LEVELS = 2; // levels 3 to 5 and the weights are Pro

type Run = { t: number[]; goal: number[]; ex: string[]; rest?: number; ready: number; i: number; ms: number; secs: number; kcal: number; paused: boolean; sw?: number };
type Sess = { goal: number; rounds: number; done: number; kcal: number };

export function RoundsScreen({ play, bottom, onTab }: { play: number; bottom: number; onTab: (t: Tab) => void }) {
  const { gym, setGym, profile, pro, openPro } = useStore();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const data: RoundsData = gym.rounds || emptyRounds();
  const c = data.cfg, kg = profile.weightKg || 70;
  const sound = c.sound !== false;
  const edit = (fn: (c: Cfg) => void) => setGym((g) => { g.rounds = g.rounds || emptyRounds(); fn(g.rounds.cfg); });
  const now = dayTotals(data, today());
  const [back, setBack] = useState(false); // the setup side of the card
  const [mode, setMode] = useState(false);
  const [walk, setWalk] = useState(false); // Go for a walk
  const [picker, setPicker] = useState(false); // the plan picker
  const [shine, setShine] = useState(0); // shimmers the plan card after a change
  const [hist, setHist] = useState(false);
  const [view, setView] = useState<'home' | 'run' | 'done'>('home');
  const [, force] = useState(0);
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
  const flip = (toBack: boolean) => {
    if (turning.current) return;
    turning.current = true;
    const d = toBack ? 1 : -1;
    rot.setValue(0);
    Animated.timing(rot, { toValue: 90 * d, duration: 230, easing: Easing.in(Easing.ease), useNativeDriver: true }).start(() => {
      setBack(toBack);
      rot.setValue(-90 * d);
      Animated.timing(rot, { toValue: 0, duration: 230, easing: Easing.out(Easing.ease), useNativeDriver: true }).start(() => { turning.current = false; });
    });
  };
  useEffect(() => { if (play) { if (view === 'home' && !back) flip(true); } }, [play]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- the workout ----------
  const kitPro = (e: number) => e > 0 && !pro;
  const levelPro = (l: number) => l > FREE_LEVELS && !pro;
  const R = run.current, Q = sess.current;
  const waiting = () => (run.current?.ready || 0) > 0;
  const call = () => { const r = run.current!; say(r.ex[r.i] + (r.goal[r.i] ? ', ' + r.goal[r.i] + ' reps' : '')); };
  const begin = () => {
    const w = cur(c);
    run.current = { t: [...w.secs], goal: [...w.goal], ex: w.ex, rest: w.rest, ready: READY, i: 0, ms: 0, secs: 0, kcal: 0, paused: false };
    last.current = Date.now(); shown.current = '';
    setStop(false); setView('run'); Voice?.keepAwake(true);
    say('Get ready. ' + w.ex[0] + (w.goal[0] ? ', ' + w.goal[0] + ' reps' : ''));
    force((n) => n + 1);
  };
  const startSession = () => {
    if (kitPro(kitOf(c)) || levelPro(c.l)) { openPro(R_.proWhy); return; }
    const t = target(c, kg);
    sess.current = { goal: t.kcal, rounds: t.rounds, done: 0, kcal: 0 };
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
    if (r.i < 4) { beep(880, 0.3); call(); return; }
    const s = r.secs, k = r.kcal; run.current = null; Voice?.keepAwake(false);
    const q = (sess.current = sess.current || { goal: Math.max(1, Math.round(k)), rounds: 1, done: 0, kcal: 0 });
    q.done++; q.kcal += k; addRound(s, k);
    const full = q.done >= q.rounds;
    setView('done');
    [660, 880, 1175].forEach((f, i) => setTimeout(() => beep(f, 0.3), i * 150));
    say(full ? 'Target reached. Well done.' : r.rest ? 'Round done. Take a rest.' : 'Round done. Go again?');
  };
  const go1 = () => { const r = run.current!; r.ready = 0; shown.current = ''; beep(990, 0.4); say('Go'); };
  const tick = () => {
    const t = Date.now(), dt = t - last.current; last.current = t;
    const r = run.current;
    if (!r || r.paused) return;
    if (r.ready > 0) {
      r.ready -= dt;
      const n = Math.ceil(r.ready / 1000);
      if (r.ready <= 0) go1();
      else if (shown.current !== 'r' + n) { shown.current = 'r' + n; beep(520); }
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
    if (waiting()) { r.paused = false; go1(); force((n) => n + 1); return; }
    advance(); if (run.current) run.current.ms = 0; force((n) => n + 1);
  };
  const leave = () => { run.current = null; sess.current = null; Voice?.keepAwake(false); Voice?.hush(); setStop(false); setView('home'); if (back) flip(false); };
  const endAsk = () => { if (fin.current) clearTimeout(fin.current); pause(true); if (run.current) setStop(true); };
  useBack(() => { if (stop) { setStop(false); pause(false); } else endAsk(); }, view === 'run');
  useBack(leave, view === 'done');
  useBack(() => flip(false), view === 'home' && back && !mode && !hist);

  // ---------- home ----------
  const w = cur(c), t = target(c, kg), kit = kitOf(c);
  const mins = Math.max(1, Math.round((t.rounds * t.secs) / 60));
  const hint = (kit ? R_.startLight(LIGHT[kit][c.p]?.[c.l - 1] || '', kit === 2) : c.p === 3 && c.l < 3 ? R_.kbLater : '') + (t.rounds > t.hi ? R_.moreThan(w.aim) : R_.suggests(w.aim));
  const rotY = rot.interpolate({ inputRange: [-90, 90], outputRange: ['-90deg', '90deg'] });
  const navBottom = NAV_H + insets.bottom + 10;
  const heroD = (() => {
    const k = today(), rs = gym.rounds?.days[k] || [], ws = (gym.walks || []).filter((x) => x.d === k);
    const active = (d: string) => (gym.rounds?.days[d]?.length || 0) > 0 || (gym.walks || []).some((x) => x.d === d);
    return { kcal: Math.round(rs.reduce((a, r) => a + r.kcal, 0) + ws.reduce((a, x) => a + (x.kcal || 0), 0)), rounds: rs.length, mins: Math.round((rs.reduce((a, r) => a + r.secs, 0) + ws.reduce((a, x) => a + (x.sec || 0), 0)) / 60), streak: streak(active, k, addDays) };
  })();

  const home = (
    <View style={[styles.wrap, { paddingBottom: bottom }, !back && { justifyContent: 'flex-start', paddingTop: 6 }]}>
      {!back ? <HomeHero accent={EMBER} id="wHero" title={content.heroT.burn} value={heroD.kcal} unit="kcal" goal={c.g} stats={[{ label: content.heroT.rounds, value: String(heroD.rounds) }, { label: content.heroT.active, value: `${heroD.mins} min` }, { label: content.heroT.streak, value: content.heroT.days(heroD.streak) }]} /> : null}
      <Animated.View style={[{ width: '100%', alignItems: 'center', transform: [{ perspective: 1100 }, { rotateY: rotY }] }, !back && { flex: 1, justifyContent: 'center' }]}>
        {!back ? (
          <View style={{ alignItems: 'center', gap: 14 }}>
            {/* the glossy black orb with the ember play button, then the Workout / Meditate / Breathe tabs */}
            <GlossOrb size={orb} accent={EMBER} title={R_.start} onPress={() => flip(true)} id="wOrb" extra={
              // today: rounds and calories, as two small badges; they open the history
              <Press onPress={() => setHist(true)} to={0.95} hitSlop={8} style={styles.badges} accessibilityLabel={`${R_.history}: ${now.n === 1 ? '1 round' : `${now.n} rounds`}, ${R_.kcalBurnt(Math.round(now.k))}`}>
                <View style={styles.badge}><Repeat size={14} color={EMBER} strokeWidth={2.4} /><Txt size={13} font="headMed">{String(now.n)}</Txt></View>
                <View style={styles.badge}><Flame size={14} color={EMBER} strokeWidth={2.4} /><Txt size={13} font="headMed">{`${Math.round(now.k)} kcal`}</Txt></View>
              </Press>
            } />
            <View style={{ height: BELOW_H, alignItems: 'center', gap: 14 }}>
            <CalmTabs tab="workout" onTab={onTab} />
            </View>
          </View>
        ) : (
          <View style={styles.setup}>
            <View style={styles.bk}>
              <Press onPress={() => flip(false)} style={styles.backBtn} accessibilityLabel={R_.back}><Icon name="back" size={22} /></Press>
              <Txt size={16} center style={{ flex: 1 }}>{R_.setupQ}</Txt>
              <Press onPress={() => setMode(true)} style={styles.backBtn} accessibilityLabel={R_.changeMode}><SlidersHorizontal size={20} color={colors.fg} strokeWidth={1.9} /></Press>
            </View>
            {/* your plan, with Change (opens the plan picker); it shimmers when the plan changes */}
            <PlanCard p={c.p} shine={shine} onChange={() => setPicker(true)} />
            {/* what you'll use, as a dropdown: No equipment, Dumbbells, Kettlebell */}
            <KitSelect c={c} kit={kit} pro={kitPro} onPro={() => openPro(R_.proWhy)} onPick={(i) => edit((x) => { if (x.e !== i) { x.e = i; ease(x, kg); shuffle(x); } })} />
            <Txt size={16} center style={{ marginTop: 10 }}>{R_.level}</Txt>
            <View style={styles.bar}>
              {[1, 2, 3, 4, 5].map((l) => {
                const on = c.l === l;
                return (
                  <Press key={l} onPress={() => (levelPro(l) ? openPro(R_.proWhy) : edit((x) => { if (x.l !== l) { x.l = l; ease(x, kg); shuffle(x); } }))} style={[styles.barBtn, on && styles.barOn]} accessibilityState={{ selected: on }} accessibilityLabel={`Level ${l}`}>
                    <Txt size={16} font="headReg" color={on ? '#000000' : colors.muted}>{String(l)}</Txt>
                    {levelPro(l) && !on ? <View style={styles.proDot} /> : null}
                  </Press>
                );
              })}
            </View>
            <Txt size={16} center style={{ marginTop: 10 }}>{R_.burnQ}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 6 }}>
              <Txt size={52} font="light">{String(t.kcal)}</Txt>
              <Txt size={16} color={colors.muted}>kcal</Txt>
            </View>
            <Slider min={t.min} max={t.max} value={t.kcal} label={R_.burnQ} onChange={(v) => edit((x) => { x.b = v; })} />
            <View style={styles.tr}>
              <Txt size={18} font="headMed">{roundsWord(t.rounds)}</Txt>
              <Txt size={14} color={colors.muted}>{R_.about(mins)}</Txt>
            </View>
            <Txt size={13} color={colors.muted} center>{hint}</Txt>
            <Press onPress={startSession} to={0.97} style={styles.goBtn} accessibilityLabel={R_.go}>
              <Txt size={17} font="semibold" color="#000000">{R_.go}</Txt>
            </Press>
          </View>
        )}
      </Animated.View>
    </View>
  );

  return (
    <>
      {home}
      {!back && view === 'home' ? (
        <View pointerEvents="box-none" style={[styles.modeWrap, { bottom: navBottom }]}>
          <Press onPress={() => setWalk(true)} to={0.96} style={styles.mode} accessibilityLabel={R_.walk}>
            <Footprints size={18} color={EMBER} strokeWidth={2} />
            <Txt size={14} font="headMed">{R_.walk}</Txt>
          </Press>
        </View>
      ) : null}
      {picker ? <PlanPicker p={c.p} onClose={() => setPicker(false)} onPick={(i) => { setPicker(false); if (i !== c.p) { edit((x) => { x.p = i; x.l = 1; x.b = 0; ease(x, kg); shuffle(x); }); setTimeout(() => setShine((n) => n + 1), 280); } }} /> : null}
      {walk ? <WalkScreen onClose={() => setWalk(false)} /> : null}
      {view === 'run' && R ? <RunView R={R} Q={Q} kg={kg} todayK={now.k} goalDay={c.g} stop={stop} waiting={waiting()} count={R.goal[R.i] ? count() : 0}
        onPause={() => (R.goal[R.i] && !waiting() ? finish() : pause(!R.paused))} onSkip={skip} onEnd={endAsk} onKeep={() => { setStop(false); pause(false); }} onQuit={leave}
        onRep={rep} roundNo={(Q ? Q.done : now.n) + 1} /> : null}
      {view === 'done' && Q ? <DoneView Q={Q} rest={!!w.rest} onAgain={begin} onDone={leave} /> : null}
      {mode ? <ModeSheet c={c} kg={kg} onClose={() => setMode(false)} edit={edit} pro={pro} openPro={openPro} /> : null}
      {hist ? <HistorySheet data={data} onClose={() => setHist(false)} /> : null}
    </>
  );
}

// ---------- a round under way ----------
function RunView({ R, Q, kg, todayK, goalDay, stop, waiting, count, onPause, onSkip, onEnd, onKeep, onQuit, onRep, roundNo }: {
  R: Run; Q: Sess | null; kg: number; todayK: number; goalDay: number; stop: boolean; waiting: boolean; count: number;
  onPause: () => void; onSkip: () => void; onEnd: () => void; onKeep: () => void; onQuit: () => void; onRep: (d: number) => void; roundNo: number;
}) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const dial = Math.max(190, Math.min(width * 0.9, height * 0.42, 460));
  const reps = !waiting && !!R.goal[R.i];
  const ex = R.ex[R.i];
  const live = R.kcal + burn(MET[ex] || 3.5, R.ms, kg);
  const k = Q ? Q.kcal + live : todayK + live, g = Q ? Q.goal : goalDay;
  const left = Math.ceil(R.t[R.i] - R.ms / 1000);
  const doneSecs = R.t.slice(0, R.i).reduce((a, b) => a + b, 0) + R.ms / 1000;
  const half = R.sw === R.i && R.ms < R.t[R.i] * 500 + 3000 && left > 2;
  const soon = half || (left <= 5 && R.t[R.i] >= 10);
  const cue = waiting ? R_.first(R.ex[0].toLowerCase() + (R.goal[0] ? ', ' + R.goal[0] + ' reps' : ''))
    : reps ? (SWAP[ex] && R.goal[R.i] > 1 && count === Math.floor(R.goal[R.i] / 2) ? SWAP[ex] + ' now' : count === R.goal[R.i] ? 'Done' : R.goal[R.i] - count <= 2 && R.goal[R.i] > 4 ? (R.i < 3 ? R_.next(R.ex[R.i + 1].toLowerCase()) : R_.lastOne) : CUES[ex])
      : half ? SWAP[ex] + ' now' : soon ? (R.i < 3 ? R_.next(R.ex[R.i + 1].toLowerCase()) : R_.lastOne) : CUES[ex] || '';
  const strong = waiting || soon || (reps && R.goal[R.i] - count <= 2);
  return (
    <Portal>
      <View style={[StyleSheet.absoluteFill, styles.view, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 14 }]}>
        <View style={{ alignItems: 'center' }}>
          <View style={styles.rn}><Txt size={13} font="headReg">{R_.roundOf(roundNo, Q && Q.done < Q.rounds ? Q.rounds : 0)}</Txt></View>
          <Txt size={24} center style={{ marginTop: 6 }}>{waiting ? R_.getReady : ex}</Txt>
          <Txt size={15} color={strong ? '#FFFFFF' : colors.muted} center style={{ marginTop: 6, maxWidth: 320, minHeight: 42 }}>{cue}</Txt>
        </View>
        <View style={{ width: dial, height: dial }}>
          <Ring size={dial} t={R.t} done={waiting ? 0 : doneSecs} />
          <View style={[styles.dialIn, { opacity: R.paused ? 0.4 : 1 }]}>
            <Figure name={waiting ? R.ex[0] : ex} size={dial * (reps ? 0.32 : 0.4)} paused={R.paused || waiting} />
            <View style={styles.cnt}>
              {reps ? <Press onPress={() => onRep(-1)} disabled={!count} style={[styles.cntBtn, !count && { opacity: 0.35 }]} accessibilityLabel={R_.repLess}><Txt size={26} font="medium">−</Txt></Press> : null}
              <View style={{ alignItems: 'center', minWidth: 70 }}>
                <Txt size={Math.min(64, dial * 0.15)} font="light" color={waiting ? EMBER : '#FFFFFF'}>{String(waiting ? Math.max(1, Math.ceil(R.ready / 1000)) : reps ? count : Math.max(0, left))}</Txt>
                {reps ? <Txt size={13} color={colors.muted}>{R_.ofReps(R.goal[R.i])}</Txt> : null}
              </View>
              {reps ? <Press onPress={() => onRep(1)} style={[styles.cntBtn, { backgroundColor: '#FFFFFF' }]} accessibilityLabel={R_.repMore}><Txt size={26} font="medium" color="#000000">+</Txt></Press> : null}
            </View>
          </View>
        </View>
        <View style={{ width: 220, gap: 8 }}>
          <Txt size={14} font="medium" color={colors.muted} center>{Q ? R_.kcalOf(k.toFixed(1), g) : R_.kcalBurnt(Math.round(k))}</Txt>
          <Bar frac={k / g} height={4} />
        </View>
        <View style={styles.ctl}>
          <Press onPress={onEnd} style={styles.ctlBtn} accessibilityLabel={R_.end}><View style={styles.ctlIc}><Icon name="close" size={22} /></View><Txt size={13} color={colors.muted}>{R_.end}</Txt></Press>
          <Press onPress={onPause} style={styles.ctlBtn} accessibilityLabel={reps ? R_.allReps : R.paused ? R_.resume : R_.pause}>
            <View style={[styles.ctlIc, styles.ctlMain]}><Icon name={reps ? 'check' : R.paused ? 'play' : 'pause'} size={30} color="#000000" width={reps ? 3.4 : 2.6} /></View>
            <Txt size={13} font="medium">{reps ? R_.allReps : R.paused ? R_.resume : R_.pause}</Txt>
          </Press>
          <Press onPress={onSkip} style={styles.ctlBtn} accessibilityLabel={R_.skip}><View style={styles.ctlIc}><Icon name="skip" size={22} /></View><Txt size={13} color={colors.muted}>{R_.skip}</Txt></Press>
        </View>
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
function DoneView({ Q, rest, onAgain, onDone }: { Q: Sess; rest: boolean; onAgain: () => void; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  const full = Q.done >= Q.rounds, more = Q.rounds - Q.done;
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
          <View style={[styles.row, { marginTop: 16 }]}>
            <Press onPress={onAgain} style={[styles.pill, !full && { backgroundColor: EMBER }]} accessibilityLabel={full ? R_.oneMore : R_.again}><Txt size={15} font="semibold" color={full ? '#FFFFFF' : '#000000'}>{full ? R_.oneMore : R_.again}</Txt></Press>
            <Press onPress={onDone} style={[styles.pill, full && { backgroundColor: EMBER }]} accessibilityLabel={full ? R_.finish : R_.enough}><Txt size={15} font="semibold" color={full ? '#000000' : '#FFFFFF'}>{full ? R_.finish : R_.enough}</Txt></Press>
          </View>
        </View>
      </View>
    </Portal>
  );
}

// ---------- Change Mode: plan, level, the next round's times, other plans and settings (a light sheet) ----------
function ModeSheet({ c, kg, onClose, edit, pro, openPro }: { c: Cfg; kg: number; onClose: () => void; edit: (fn: (c: Cfg) => void) => void; pro: boolean; openPro: (why?: string) => void }) {
  const insets = useSafeAreaInsets();
  const [plans, setPlans] = useState(false);
  const y = useRef(new Animated.Value(60)).current, fade = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.parallel([Animated.timing(y, { toValue: 0, duration: 280, easing: Easing.bezier(0.2, 0.8, 0.3, 1), useNativeDriver: true }), Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver: true })]).start(); }, [y, fade]);
  useBack(() => (plans ? setPlans(false) : onClose()));
  const w = cur(c), kit = kitOf(c), t = target(c, kg);
  const total = w.secs.reduce((a, b) => a + b, 0);
  return (
    <Portal>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.72)', opacity: fade, zIndex: 80, elevation: 80 }]}>
        <Press onPress={onClose} style={StyleSheet.absoluteFill} accessibilityLabel={R_.done} />
      </Animated.View>
      <Animated.View style={[styles.lSheet, { paddingBottom: insets.bottom, transform: [{ translateY: y }], opacity: fade }]}>
        <View style={styles.lHead}>
          {plans ? <Press onPress={() => setPlans(false)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={R_.back}><Icon name="back" size={22} color="#000000" /></Press> : <View style={{ width: 72 }} />}
          <Txt size={16} font="headMed" color="#000000" center style={{ flex: 1 }}>{plans ? R_.ourPlans : R_.changeMode}</Txt>
          <Press onPress={onClose} style={styles.lDone} accessibilityLabel={R_.done}><Txt size={15} font="semibold" color="#FFFFFF">{R_.done}</Txt></Press>
        </View>
        {plans ? (
          <ScrollView contentContainerStyle={{ padding: 12, gap: 10 }}>
            <Txt size={15} color="#333333" style={{ padding: 8 }}>{R_.plansIntro}</Txt>
            {PLANS.map((g, i) => g ? (
              <Press key={i} onPress={() => { if (c.p !== i) edit((x) => { x.p = i; x.l = 1; x.b = 0; shuffle(x); }); setPlans(false); }} style={[styles.lPlan, c.p === i && { borderColor: EMBER, borderWidth: 2 }]} accessibilityState={{ selected: c.p === i }} accessibilityLabel={g.short}>
                <Txt size={18} font="semibold" color="#000000">{g.short}</Txt>
                <Txt size={15} color="#4D4D4D">{g.about}</Txt>
                {c.p === i ? <View style={styles.lPlanDot} /> : null}
              </Press>
            ) : null)}
            <Txt size={15} color="#333333" style={{ padding: 8 }}>{R_.plansCheck}</Txt>
          </ScrollView>
        ) : (
          <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 24 }}>
            <Txt size={15} font="headMed" color="#000000" style={styles.lH}>{R_.myPlan}</Txt>
            <View style={styles.lCard}>
              <View style={styles.seg}>
                {KITS.map((n, i) => {
                  const on = kit === i, dis = !hasKit(c, i);
                  return (
                    <Press key={n} disabled={dis} onPress={() => (i > 0 && !pro ? openPro(R_.proWhy) : edit((x) => { if (x.e !== i) { x.e = i; ease(x, kg); shuffle(x); } }))} style={[styles.segBtn, { flex: i === 0 ? 1.25 : 1 }, on && styles.segOn, dis && { opacity: 0.35 }]} accessibilityState={{ selected: on }} accessibilityLabel={n}>
                      <Txt size={13.5} font="semibold" color="#000000" numberOfLines={1}>{n}</Txt>
                    </Press>
                  );
                })}
              </View>
              <View style={[styles.seg, { marginTop: 8 }]}>
                {[1, 2, 3, 4, 5].map((l) => (
                  <Press key={l} onPress={() => (l > FREE_LEVELS && !pro ? openPro(R_.proWhy) : edit((x) => { x.l = l; ease(x, kg); shuffle(x); }))} style={[styles.segBtn, c.l === l && styles.segOn]} accessibilityState={{ selected: c.l === l }} accessibilityLabel={`Level ${l}`}>
                    <Txt size={14} font="semibold" color="#000000">{l === 1 ? 'Level 1' : String(l)}</Txt>
                  </Press>
                ))}
              </View>
              <Txt size={14} color="#000000" center style={{ marginTop: 10 }}>{(c.p > 1 ? PLANS[c.p]!.short + ' plan, ' : '') + R_.planLine(dur(total), w.aim)}</Txt>
              <View style={styles.hd}>
                <Txt size={15} font="semibold" color="#000000">{R_.nextRound}</Txt>
                <View style={{ flexDirection: 'row' }}>
                  <Press onPress={() => edit((x) => shuffle(x))} hitSlop={6} style={{ paddingLeft: 16, height: 44, justifyContent: 'center' }} accessibilityLabel={R_.shuffle}><Txt size={14} font="medium" color="#4D4D4D" style={{ textDecorationLine: 'underline' }}>{R_.shuffle}</Txt></Press>
                  <Press onPress={() => edit((x) => resetT(x))} hitSlop={6} style={{ paddingLeft: 16, height: 44, justifyContent: 'center' }} accessibilityLabel={R_.reset}><Txt size={14} font="medium" color="#4D4D4D" style={{ textDecorationLine: 'underline' }}>{R_.reset}</Txt></Press>
                </View>
              </View>
              <Txt size={14} color="#4D4D4D">{R_.changes}</Txt>
              {w.ex.map((e, i) => {
                const n = WEIGHT[e] ? 1 : 5, u = WEIGHT[e] ? 'reps' : 'seconds';
                return (
                  <View key={e + i} style={styles.set}>
                    <View style={{ flex: 1 }}>
                      <Txt size={15} font="medium" color="#000000">{`${i + 1}. ${e}`}</Txt>
                      <Txt size={12.5} color="#4D4D4D">{u}</Txt>
                    </View>
                    <Press onPress={() => edit((x) => setT(x, i, w.t[i] - n))} style={styles.stepBtn} accessibilityLabel={`${n} ${u} less, ${e}`}><Txt size={20} color="#000000">−</Txt></Press>
                    <Txt size={15} font="headMed" color="#000000" center style={{ width: 46 }}>{String(w.t[i])}</Txt>
                    <Press onPress={() => edit((x) => setT(x, i, w.t[i] + n))} style={styles.stepBtn} accessibilityLabel={`${n} ${u} more, ${e}`}><Txt size={20} color="#000000">+</Txt></Press>
                  </View>
                );
              })}
              <Txt size={14} color="#000000" style={styles.brief}>{PLANS[c.p]!.brief + (kit ? R_.weightTip : '')}</Txt>
              <View style={styles.other}>
                <Txt size={15} font="medium" color="#000000">{R_.otherQ}</Txt>
                <Press onPress={() => setPlans(true)} style={styles.explore} accessibilityLabel={R_.explore}><Txt size={15} font="semibold" color="#FFFFFF">{R_.explore}</Txt></Press>
              </View>
            </View>
            <Txt size={15} font="headMed" color="#000000" style={[styles.lH, { paddingTop: 30 }]}>{R_.goalHead}</Txt>
            <View style={styles.lCard}>
              <View style={[styles.set, { marginTop: 0 }]}>
                <View style={{ flex: 1 }}>
                  <Txt size={15} font="medium" color="#000000">{R_.goal}</Txt>
                  <Txt size={12.5} color="#4D4D4D">{R_.goalSub}</Txt>
                </View>
                <Press onPress={() => edit((x) => { x.g = Math.max(10, x.g - 10); })} style={styles.stepBtn} accessibilityLabel={R_.goalLess}><Txt size={20} color="#000000">−</Txt></Press>
                <Txt size={15} font="headMed" color="#000000" center style={{ width: 56 }}>{String(c.g)}</Txt>
                <Press onPress={() => edit((x) => { x.g = Math.min(2000, x.g + 10); })} style={styles.stepBtn} accessibilityLabel={R_.goalMore}><Txt size={20} color="#000000">+</Txt></Press>
              </View>
            </View>
            <Txt size={15} font="headMed" color="#000000" style={[styles.lH, { paddingTop: 30 }]}>{R_.safety}</Txt>
            <View style={styles.lCard}>
              <Txt size={15} color="#000000">{w.care}</Txt>
              <Txt size={12.5} color="#4D4D4D" style={{ marginTop: 10 }}>{R_.kcalNote(t.kcal)}</Txt>
              <Txt size={12.5} color="#4D4D4D" style={{ marginTop: 6 }}>{R_.moved}</Txt>
            </View>
          </ScrollView>
        )}
      </Animated.View>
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

// Your plan on the setup screen: who it's for in plain words, and Change. A light sweeps across it when the
// plan changes, so you can see it took.
const PLAN_COPY = [null, { title: 'Everyday plan', sub: 'For most healthy adults. Builds up to running on the spot.' }, { title: 'Knee-friendly plan', sub: 'For a knee injury or arthritis. No jumping or deep squats.' }, { title: 'Gentle recovery plan', sub: 'For feeling weak or getting over an illness. Mostly seated at first.' }];
function PlanCard({ p, shine, onChange }: { p: number; shine: number; onChange: () => void }) {
  const x = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(320);
  useEffect(() => {
    if (!shine) return;
    x.setValue(0);
    Animated.timing(x, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start();
  }, [shine, x]);
  const copy = PLAN_COPY[p] || PLAN_COPY[1]!;
  return (
    <View style={styles.plan} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <View style={{ flex: 1, gap: 3 }}>
        <Txt size={11.5} font="headMed" color={EMBER} spacing={0.12}>{R_.yourPlan}</Txt>
        <Txt size={17} font="semibold">{copy.title}</Txt>
        <Txt size={12.5} color={colors.muted} lh={1.4}>{copy.sub}</Txt>
      </View>
      <Press onPress={onChange} to={0.95} style={styles.planBtn} accessibilityLabel={R_.changePlan}>
        <Txt size={13.5} font="semibold">{R_.change}</Txt>
      </Press>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: x.interpolate({ inputRange: [0, 0.1, 0.9, 1], outputRange: [0, 1, 1, 0] }), transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-w * 0.6, w * 1.1] }) }] }]}>
        <Svg width={w * 0.5} height="100%">
          <Defs>
            <LinearGradient id="planShine" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={EMBER} stopOpacity={0} /><Stop offset="0.5" stopColor={EMBER} stopOpacity={0.35} /><Stop offset="1" stopColor={EMBER} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width="100%" height="100%" fill="url(#planShine)" />
        </Svg>
      </Animated.View>
    </View>
  );
}

// The plan picker: the three plans with who each is for; picking one closes it.
function PlanPicker({ p, onClose, onPick }: { p: number; onClose: () => void; onPick: (i: number) => void }) {
  return (
    <Sheet onClose={onClose} title={R_.pickTitle}>
      <View style={{ gap: 10 }}>
        <Txt size={13.5} color={colors.muted} lh={1.45}>{R_.pickIntro}</Txt>
        {PLAN_COPY.map((g, i) => {
          if (!g) return null;
          const on = p === i;
          return (
            <Press key={g.title} onPress={() => onPick(i)} to={0.98} style={[styles.pick, on && { borderColor: EMBER }]} accessibilityState={{ selected: on }} accessibilityLabel={g.title}>
              <View style={{ flex: 1, gap: 3 }}>
                <Txt size={16} font="semibold">{g.title}</Txt>
                <Txt size={13} color={colors.muted} lh={1.4}>{g.sub}</Txt>
              </View>
              <View style={[styles.pickDot, on && { borderColor: EMBER, backgroundColor: EMBER }]}>{on ? <Icon name="check" size={13} color="#000000" /> : null}</View>
            </Press>
          );
        })}
        <Txt size={12} color={colors.faint} lh={1.45}>{R_.plansCheck}</Txt>
      </View>
    </Sheet>
  );
}

// What you'll use, as a dropdown. Kits a plan doesn't have at this level are greyed out; Pro ones show a dot.
const KIT_ORDER = [0, 2, 1]; // No equipment, Dumbbells, Kettlebell
function KitSelect({ c, kit, pro, onPro, onPick }: { c: Cfg; kit: number; pro: (i: number) => boolean; onPro: () => void; onPick: (i: number) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ zIndex: 20, elevation: 20 }}>
      <Press onPress={() => setOpen((o) => !o)} to={0.98} style={styles.sel} accessibilityLabel={`${R_.use} ${KITS[kit]}`} accessibilityState={{ expanded: open }}>
        <View style={{ flex: 1 }}>
          <Txt size={12} color={colors.muted}>{R_.use}</Txt>
          <Txt size={16} font="medium">{KITS[kit]}</Txt>
        </View>
        <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}><Icon name="chev" size={16} color={colors.muted} /></View>
      </Press>
      {open ? (
        <View style={styles.menu}>
          {KIT_ORDER.map((i) => {
            const on = kit === i, dis = !hasKit(c, i);
            return (
              <Press key={i} disabled={dis} onPress={() => { setOpen(false); if (pro(i)) onPro(); else onPick(i); }} style={[styles.menuRow, dis && { opacity: 0.35 }]} accessibilityState={{ selected: on, disabled: dis }} accessibilityLabel={KITS[i]}>
                <Txt size={15} font={on ? 'semibold' : 'regular'} style={{ flex: 1 }} color={on ? EMBER : colors.fg}>{KITS[i]}</Txt>
                {pro(i) ? <View style={styles.proTag}><Txt size={10} font="bold" color="#000000">PRO</Txt></View> : on ? <Icon name="check" size={15} color={EMBER} /> : null}
              </Press>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  orbShadow: { boxShadow: '0px 30px 90px -24px rgba(255,91,46,0.25)' },
  play: { borderRadius: 99, alignItems: 'center', justifyContent: 'center', backgroundColor: EMBER },
  count: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, paddingLeft: 6, paddingRight: 16, borderRadius: 99, backgroundColor: '#121213', borderWidth: 1, borderColor: '#2C2C2E' },
  badges: { flexDirection: 'row', gap: 8 },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 22, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  planBtn: { height: 38, paddingHorizontal: 16, borderRadius: 19, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, backgroundColor: colors.surf, borderWidth: 1.5, borderColor: colors.line },
  pickDot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.lineHi },
  sel: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 60, paddingHorizontal: 16, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  menu: { position: 'absolute', top: 66, left: 0, right: 0, padding: 6, borderRadius: 18, backgroundColor: '#1A1A1D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', boxShadow: '0px 18px 40px rgba(0,0,0,0.6)' },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 12, borderRadius: 12 },
  proTag: { paddingHorizontal: 7, height: 18, borderRadius: 9, justifyContent: 'center', backgroundColor: EMBER },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 30, paddingHorizontal: 11, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  countN: { minWidth: 34, height: 34, paddingHorizontal: 9, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: EMBER },
  countRule: { width: 1, height: 18, backgroundColor: '#3A3A3D' },
  setup: { width: '100%', maxWidth: 400, gap: 12 },
  bk: { flexDirection: 'row', alignItems: 'center' },
  backBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginLeft: -12 },
  bar: { flexDirection: 'row', padding: 4, borderRadius: 28, backgroundColor: '#121213', borderWidth: 1, borderColor: '#2C2C2E' },
  barBtn: { flex: 1, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  barOn: { backgroundColor: '#FFFFFF' },
  proDot: { position: 'absolute', top: 8, right: 10, width: 6, height: 6, borderRadius: 3, backgroundColor: '#F5C04A' },
  tr: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingVertical: 15, paddingHorizontal: 20, borderRadius: 22, backgroundColor: '#121213', borderWidth: 1, borderColor: '#2C2C2E' },
  goBtn: { height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: EMBER },
  modeWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 2 },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 46, paddingLeft: 16, paddingRight: 20, borderRadius: 23, backgroundColor: '#121213', borderWidth: 1, borderColor: '#38383B' },
  view: { zIndex: 70, elevation: 70, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  done: { justifyContent: 'center' },
  rn: { paddingHorizontal: 15, paddingVertical: 7, borderRadius: 99, backgroundColor: '#161618' },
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
