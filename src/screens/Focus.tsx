// Pomodoro: a timer with a red start button on top; set the time and the task inside the dial to start.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Keyboard, Easing, FlatList, StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Sheet } from '../components/Sheet';
import { Question } from '../components/Question';
import { TomatoIcon } from '../components/TomatoIcon';
import { chosenMins, TimeChoice } from '../components/TimeChoice';
import { StudyScreen } from './Study';
import { NotesScreen } from './Notes';
import { askToNotify, cancelFocusEnd, canNotify, scheduleFocusEnd } from '../api/notifications';
import { Grad, Shine } from '../components/Grad';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Label, Txt } from '../components/Txt';
import { Btn } from '../components/ui';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { content } from '../constants/content';
import { colors, GRAD_BREAK } from '../constants/theme';
import { FocusData } from '../constants/types';

// tomato red, for the pomodoro itself
const TOMATO = ['#FCA5A5', '#EF4444', '#B91C1C'];
import { finish, focusedSoFar, fmt, leftOf, logSession, minsOf, setMode } from '../helpers/focus';
import { parse, today as todayK } from '../helpers/dates';

import { useStore } from '../store';

const F = content.focus;

// Idle: nothing chosen yet, or stopped. The screen then waits for play.
export const isIdle = (f: FocusData) => !f.end && f.mode === 'focus' && f.left >= f.focus * 60;

// Everything that changes the timer. Used by the screen and the play button beside the nav.
export function useFocusActions() {
  const { focus, setFocus, toast, desk } = useStore();
  const task = desk.what || '';
  const run = useCallback(async (end: number, isBreak: boolean) => {
    if (!(await canNotify())) await askToNotify();
    scheduleFocusEnd(end, isBreak);
  }, []);
  const toggle = useCallback(() => {
    if (focus.end) {
      setFocus((f) => { f.left = leftOf(f); f.end = 0; });
      cancelFocusEnd();
      return;
    }
    const end = Date.now() + leftOf(focus) * 1000;
    setFocus((f) => { f.end = end; });
    run(end, focus.mode !== 'focus');
  }, [focus, setFocus, run]);
  // Stop: back to a fresh pomodoro (the count of four stays).
  const stop = useCallback(() => {
    setFocus((f) => { logSession(f, task, focusedSoFar(f)); f.ask = false; setMode(f, 'focus'); });
    cancelFocusEnd();
  }, [setFocus, task]);
  // Start over: a fresh pomodoro and a fresh set of four.
  // Skip: a pomodoro ends early (its minutes are kept) and asks about a break; a break ends.
  const skip = useCallback(() => {
    setFocus((f) => { logSession(f, task, focusedSoFar(f)); finish(f, false); });
    cancelFocusEnd();
  }, [setFocus, task]);
  const startBreak = useCallback((m: 'short' | 'long') => {
    const end = Date.now() + minsOf(focus, m) * 60000;
    setFocus((f) => { f.ask = false; setMode(f, m, true); f.end = end; });
    run(end, true);
  }, [focus, setFocus, run]);
  const noBreak = useCallback(() => setFocus((f) => { f.ask = false; }), [setFocus]);
  // Called every tick: ends the phase when it runs out and starts the next one.
  const check = useCallback(() => {
    if (!focus.end || leftOf(focus) > 0) return;
    const wasFocus = focus.mode === 'focus';
    setFocus((f) => { finish(f, true, task); });
    Vibration.vibrate([0, 200, 100, 200]);
    if (!wasFocus) toast(F.breakOver);
  }, [focus, setFocus, toast, run, task]);
  // Start a focus of m minutes right away.
  const begin = useCallback((m: number) => {
    const end = Date.now() + m * 60000;
    setFocus((f) => { f.focus = m; f.ask = false; setMode(f, 'focus'); f.end = end; });
    run(end, false);
  }, [setFocus, run]);
  return { toggle, stop, skip, check, startBreak, noBreak, begin };
}


// Pomodoro, in three steps: the task (one thing, no distractions), how long, then a tomato timer with the
// task and controls under it. Flash cards and notes open in sheets from the cards below. Every focus session
// is listed under Sessions by day and task.
const TIMES = [5, 10, 15, 25];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const niceDate = (k: string) => { const d = parse(k); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };

// A soft light that sweeps across a button, over and over.
// The pomodoro's face: minute ticks round the edge, a thick red ring that empties as time runs (green on a break).
function TomatoDial({ size, frac, isBreak }: { size: number; frac: number; isBreak: boolean }) {
  const c = size / 2, sw = 16, r = c - 22, C = 2 * Math.PI * r;
  const f = Math.max(0, Math.min(1, frac));
  const g = isBreak ? ['#A7F3D0', '#34D399', '#059669'] : ['#FECACA', '#F87171', '#DC2626'];
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * 2 * Math.PI, long = i % 5 === 0, r1 = c - 4, r2 = c - (long ? 11 : 8);
    return { x1: c + r1 * Math.sin(a), y1: c - r1 * Math.cos(a), x2: c + r2 * Math.sin(a), y2: c - r2 * Math.cos(a), long };
  });
  const id = isBreak ? 'tdB' : 'tdF';
  return (
    <Svg width={size} height={size}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={g[0]} />
          <Stop offset="0.5" stopColor={g[1]} />
          <Stop offset="1" stopColor={g[2]} />
        </LinearGradient>
      </Defs>
      {ticks.map((t, i) => <Line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke={t.long ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.16)'} strokeWidth={t.long ? 2 : 1.2} strokeLinecap="round" />)}
      <Circle cx={c} cy={c} r={r} stroke="rgba(255,255,255,0.07)" strokeWidth={sw} fill="none" />
      <Circle cx={c} cy={c} r={r} stroke={`url(#${id})`} strokeWidth={sw} fill="none" strokeLinecap="round" strokeDasharray={`${f * C} ${C}`} transform={`rotate(-90 ${c} ${c})`} />
      <Circle cx={c} cy={c} r={r - sw / 2 - 6} fill="#0C0C0E" />
    </Svg>
  );
}

function Sweep() {
  const x = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(0);
  useEffect(() => {
    const l = Animated.loop(Animated.sequence([Animated.timing(x, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.delay(800)]));
    l.start();
    return () => l.stop();
  }, [x]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w ? (
        <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, width: 80, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-90, w + 10] }) }, { skewX: '-20deg' }] }}>
          <Svg width={80} height="100%" preserveAspectRatio="none" viewBox="0 0 80 10">
            <Defs>
              <LinearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
                <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.45" />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect width="80" height="10" fill="url(#sweep)" />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

// Pomodoro as a little timer: a dial in a rounded body with a red button on top. Inside the dial you set
// the time and the task; the red button only works once both are set. Tap it to start or pause.
export function FocusScreen({ visible, bottom, ask = 0 }: { visible: boolean; bottom: number; ask?: number }) {
  const { focus, desk, setDesk, setFocus } = useStore();
  const { check, toggle, stop, skip, startBreak, noBreak, begin } = useFocusActions();
  const [, setNow] = useState(0);
  const idleNow = isIdle(focus);
  // task question, then time question, then the timer
  const [step, setStep] = useState<'task' | 'time' | 'timer'>(idleNow ? 'task' : 'timer');
  const [mins, setMins] = useState(0);
  const [custom, setCustom] = useState<string | null>(null);
  const [stopped, setStopped] = useState(false); // after Stop, the main button offers a new task
  const [fill, setFill] = useState(-1); // 0..1 while the dial fills up on arrival
  const [sheet, setSheet] = useState<'' | 'cards' | 'notes' | 'sessions'>('');
  const [cardAdd, setCardAdd] = useState(0);
  const fillV = useRef(new Animated.Value(0)).current;
  const slab = useRef(new Animated.Value(isIdle(focus) ? 0 : 1)).current;
  const { width } = useWindowDimensions();
  const dial = Math.min(width - 96, 290);
  const task = (desk.what || '').trim();

  useEffect(() => {
    check();
    if (!focus.end) return;
    const t = setInterval(() => { setNow(Date.now()); check(); }, 500);
    return () => clearInterval(t);
  }, [focus.end, check]);
  useEffect(() => { if (ask && visible && step === 'timer') (isIdle(focus) ? go() : toggle()); }, [ask]); // eslint-disable-line react-hooks/exhaustive-deps
  // Leaving the tab starts over (unless a timer is going). Going to the background is not leaving.
  const wasVisible = useRef(visible);
  useEffect(() => {
    if (wasVisible.current && !visible && isIdle(focus) && focus.mode === 'focus') { setDesk((d) => { d.what = ''; }); setMins(0); setCustom(null); setStopped(false); setStep('task'); }
    wasVisible.current = visible;
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = !!focus.end, idle = isIdle(focus), left = leftOf(focus), total = Math.max(minsOf(focus, focus.mode) * 60, left);
  const isBreak = focus.mode !== 'focus';
  const chosen = chosenMins(mins, custom);


  // Arriving at the timer: set the length and let the dial fill up.
  const toTimer = () => {
    Keyboard.dismiss();
    setFocus((f) => { f.focus = chosen; f.ask = false; setMode(f, 'focus'); });
    setStep('timer');
    setFill(0); fillV.setValue(0);
    const id = fillV.addListener(({ value }) => setFill(value));
    Animated.timing(fillV, { toValue: 1, duration: 1100, delay: 250, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start(() => { fillV.removeListener(id); setFill(-1); });
  };
  // the slab goes down while a session runs and comes back up when it ends
  useEffect(() => { Animated.spring(slab, { toValue: idle ? 0 : 1, useNativeDriver: true, speed: 16, bounciness: 7 }).start(); }, [idle, slab]);
  const go = () => { setStopped(false); begin(focus.focus); };
  const end = () => { stop(); setStopped(true); };
  const newTask = () => { setStopped(false); setDesk((d) => { d.what = ''; }); setMins(0); setCustom(null); setStep('task'); };

  const todayKey = todayK();
  const days = Object.keys(focus.log || {}).sort().reverse().slice(0, 30).map((d) => {
    const byTask: { t: string; mins: number[] }[] = [];
    (focus.log?.[d] || []).forEach((x) => {
      const name = x.t || F.untitled;
      let g = byTask.find((y) => y.t === name);
      if (!g) { g = { t: name, mins: [] }; byTask.push(g); }
      g.mins.push(x.m);
    });
    return { d, byTask, total: (focus.log?.[d] || []).reduce((a, x) => a + x.m, 0) };
  }).filter((x) => x.byTask.length);

  return (
    <>
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.wrap, styles.centreQ, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        {step === 'task' ? (
          <Question key="task" show={visible} label={F.askTask} color="#F87171" value={desk.what || ''} onChange={(x) => setDesk((d) => { d.what = x; })} placeholder={F.taskPh} onNext={() => setStep('time')} nextLabel={F.next} stops={TOMATO} />
        ) : step === 'time' ? (
          <Question key="time" show={visible} onBack={() => setStep('task')} hint={task} label={F.chooseTimeQ} color="#F87171" canNext={!!chosen} onNext={toTimer} nextLabel={F.next} stops={TOMATO}>
            <View style={{ gap: 12 }}>
              <TimeChoice mins={mins} custom={custom} onMins={setMins} onCustom={setCustom} on="#DC2626" onBorder="#F87171" onText="#FFFFFF" customLabel={F.custom} customPh={F.customPh} />
            </View>
          </Question>
        ) : (
          <>
            {/* the timer */}
            {/* the pomodoro: a box with a slab on top that presses down while a session runs */}
            <View style={styles.device}>
              <Animated.View style={[styles.topBtnWrap, { transform: [{ translateY: slab.interpolate({ inputRange: [0, 1], outputRange: [0, 12] }) }] }]}>
                <View style={styles.topBtn} importantForAccessibility="no-hide-descendants">
                  <Grad radius={16} stops={isBreak ? GRAD_BREAK : TOMATO} />
                  <Shine radius={16} alpha={0.5} />
                </View>
              </Animated.View>
              <View style={styles.body}>
                <TomatoDial size={dial} frac={fill >= 0 ? fill : left / total} isBreak={isBreak} />
                <View style={[styles.center, { paddingHorizontal: dial * 0.2 }]} pointerEvents="none">
                  {isBreak ? <Txt size={11} font="bold" spacing={0.12} color="#6EE7B7">{(focus.mode === 'short' ? F.short : F.long).toUpperCase()}</Txt> : <TomatoIcon size={20} color="#F87171" />}
                  <Txt size={Math.min(48, dial * 0.16)} font="display" spacing={-0.02} color="#FFFFFF">{fmt(fill >= 0 ? Math.round(fill * total) : left)}</Txt>
                  <Txt size={13} font="medium" color={colors.muted} center numberOfLines={2}>{isBreak ? F.breathe : task}</Txt>
                </View>
              </View>
            </View>

            {idle && !isBreak && stopped ? (
              <View key="new" style={{ alignSelf: 'stretch', gap: 12 }}>
                <Press key="newBtn" onPress={newTask} instant buzz to={0.94} style={styles.newBtn} accessibilityRole="button" accessibilityLabel={F.newTask}>
                  <Icon name="plus" size={20} color="#FFFFFF" width={2.6} />
                  <Txt size={16} font="bold" color="#FFFFFF">{F.newTask}</Txt>
                </Press>
              </View>
            ) : idle && !isBreak ? (
              <View key="start" style={{ alignSelf: 'stretch', alignItems: 'stretch', gap: 12 }}>
                <Press onPress={go} instant buzz to={0.94} style={styles.startBtn} accessibilityLabel={F.start}>
                  <Grad radius={99} stops={TOMATO} />
                  <Sweep />
                  <Icon name="play" size={18} color="#FFFFFF" />
                  <Txt size={16} font="bold" color="#FFFFFF">{F.start}</Txt>
                </Press>
                <Press onPress={() => setStep('task')} style={{ alignSelf: 'center' }}><Txt size={13} font="semibold" color={colors.muted}>{F.newTask}</Txt></Press>
              </View>
            ) : (
              <View key="ctl" style={styles.ctl}>
                <Press onPress={end} style={styles.small} accessibilityLabel={F.stop}><Icon name="stop" size={18} /></Press>
                <Press onPress={toggle} buzz to={0.94} style={styles.big} accessibilityLabel={run ? F.pause : F.resume}>
                  <Grad radius={39} stops={isBreak ? GRAD_BREAK : TOMATO} />
                  <Shine radius={39} alpha={0.45} />
                  <Icon name={run ? 'pause' : 'play'} size={26} color="#FFFFFF" />
                </Press>
                <Press onPress={skip} style={styles.small} accessibilityLabel={F.skip}><Icon name="skip" size={18} /></Press>
              </View>
            )}

            <View style={styles.chips}>
              {([['cards', 'doc', F.toolCards, '#60A5FA'], ['sessions', 'cal', F.sessions, '#F87171'], ['notes', 'edit', F.toolNotes, '#FBBF24']] as const).map(([k, ic, t, c]) => (
                <Press key={k} to={0.95} onPress={() => setSheet(k)} style={styles.chip} accessibilityLabel={t}>
                  <Icon name={ic} size={16} color={c} />
                  <Txt size={13.5} font="bold">{t}</Txt>
                </Press>
              ))}
            </View>
          </>
        )}
      </KeyboardAwareScrollView>

      {visible && focus.ask ? (
        <Sheet onClose={noBreak} footer={<Btn label={F.skipBreak} kind="text" onPress={noBreak} />}>
          <View style={styles.doneHead}>
            <View style={styles.doneIc}><Grad radius={26} stops={TOMATO} /><Icon name="check" size={24} color="#FFFFFF" width={3} /></View>
            <Txt size={22} font="display" center>{F.doneTitle}</Txt>
            <Txt size={14.5} color={colors.muted} center>{F.doneText}</Txt>
          </View>
          <View style={styles.brk}>
            {(['short', 'long'] as const).map((m) => (
              <Press key={m} onPress={() => startBreak(m)} style={styles.brkBtn} accessibilityLabel={m === 'short' ? F.shortBtn : F.longBtn}>
                <Txt size={16} font="bold">{m === 'short' ? F.shortBtn : F.longBtn}</Txt>
                <Txt size={13} color={colors.mintSoft}>{F.minN(minsOf(focus, m))}</Txt>
              </Press>
            ))}
          </View>
        </Sheet>
      ) : null}
      {sheet === 'cards' ? (
        <Sheet tall onClose={() => setSheet('')} title={F.toolCards} footer={<Btn label={content.flash.add} icon="plus" onPress={() => setCardAdd((n) => n + 1)} />}>
          <StudyScreen add={cardAdd} bottom={0} embedded />
        </Sheet>
      ) : null}
      {sheet === 'sessions' ? (
        <Sheet tall onClose={() => setSheet('')} title={F.sessions}>
          <View style={styles.sessions}>
            {days.length ? days.map(({ d, byTask, total: tot }) => (
              <View key={d} style={styles.day}>
                <View style={styles.dayHead}>
                  <Txt size={12.5} font="bold" spacing={0.08} color={d === todayKey ? '#F87171' : colors.muted}>{(d === todayKey ? F.today : niceDate(d)).toUpperCase()}</Txt>
                  <Txt size={12.5} font="bold" color={colors.muted}>{F.minN(tot)}</Txt>
                </View>
                {byTask.map((g) => (
                  <View key={g.t} style={styles.sRow}>
                    <Txt size={14.5} font="semibold" numberOfLines={1} style={styles.sTask}>{g.t}</Txt>
                    <FlatList horizontal data={g.mins} keyExtractor={(_, i) => String(i)} showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, maxWidth: '55%' }} contentContainerStyle={{ gap: 6 }}
                      renderItem={({ item }) => <View style={styles.badge}><Txt size={12} font="bold" color="#FECACA">{F.minN(item)}</Txt></View>} />
                  </View>
                ))}
              </View>
            )) : <Txt size={13} color={colors.muted}>{F.noSessions}</Txt>}
          </View>
        </Sheet>
      ) : null}
      {sheet === 'notes' ? (
        <Sheet tall onClose={() => setSheet('')} title={F.toolNotes}>
          <NotesScreen bottom={0} embedded />
        </Sheet>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  centreQ: { flexGrow: 1, justifyContent: 'center' },
  form: { gap: 14, paddingVertical: 8 },
  countBox: { alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 200 },
  device: { alignSelf: 'center', alignItems: 'center', paddingTop: 28 },
  topBtnWrap: { position: 'absolute', top: 4, alignSelf: 'center' },
  topBtn: { width: 96, height: 40, borderTopLeftRadius: 18, borderTopRightRadius: 18, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', boxShadow: '0px 6px 18px -6px rgba(239,68,68,0.8)' },
  body: { padding: 18, borderRadius: 48, backgroundColor: '#141417', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', boxShadow: '0px 28px 50px -24px rgba(0,0,0,0.95)' },
  box: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, maxWidth: '100%', paddingHorizontal: 14, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  boxTask: { minHeight: 32, borderRadius: 11, paddingHorizontal: 10 },
  newBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 58, paddingHorizontal: 34, borderRadius: 99, backgroundColor: '#DC2626', borderWidth: 1, borderColor: '#F87171' },
  startBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 58, paddingHorizontal: 34, borderRadius: 99, overflow: 'hidden', boxShadow: '0px 16px 30px -10px rgba(239,68,68,0.75)' },
  setBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 14, borderRadius: 99, justifyContent: 'center' },
  taskBtn: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  qCard: { padding: 20, borderRadius: 28, backgroundColor: 'rgba(11,11,13,0.95)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', boxShadow: '0px 20px 40px -20px rgba(0,0,0,0.9)' },
  doneHead: { alignItems: 'center', gap: 8, paddingTop: 6 },
  doneIc: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  brk: { flexDirection: 'row', gap: 10 },
  brkBtn: { flex: 1, gap: 2, paddingVertical: 16, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(60,199,154,0.35)', backgroundColor: 'rgba(60,199,154,0.1)' },
  ask: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' },
  timeRow: { flexDirection: 'row', gap: 10 },
  time25: { flex: 2 },
  chips: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  setup: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  chooseTime: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 54, paddingHorizontal: 16, borderRadius: 16, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 42, paddingHorizontal: 13, borderRadius: 99, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  closeC: { position: 'absolute', width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', zIndex: 30 },
  wrap: { flexGrow: 1, gap: 26, paddingHorizontal: 20, paddingTop: 12 },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 8 },
  taskPill: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, height: 38, borderRadius: 99, backgroundColor: 'rgba(168,85,247,0.12)', borderWidth: 1, borderColor: 'rgba(168,85,247,0.35)' },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  time: { flex: 1, height: 86, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  timeOn: { borderColor: '#F87171' },
  customRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ctl: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24 },
  small: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  big: { width: 78, height: 78, borderRadius: 39, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 14px 34px -10px rgba(239,68,68,0.7)' },
  tools: { flexDirection: 'row', gap: 10 },
  tool: { flex: 1, gap: 4, padding: 14, borderRadius: 20, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  toolIc: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', marginBottom: 6 },
  sessions: { gap: 18 },
  day: { gap: 10 },
  dayHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 2 },
  sTask: { flex: 1 },
  badge: { paddingHorizontal: 10, height: 28, borderRadius: 99, justifyContent: 'center', backgroundColor: 'rgba(239,68,68,0.14)' },
});
