// Pomodoro: 25 minutes of focus, a 5 minute break, and a long break after every four pomodoros.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, FlatList, StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { Sheet } from '../components/Sheet';
import { GradText } from '../components/GradText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TomatoIcon } from '../components/TomatoIcon';
import { StudyScreen } from './Study';
import { NotesScreen } from './Notes';
import { askToNotify, cancelFocusEnd, canNotify, scheduleFocusEnd } from '../api/notifications';
import { Grad, Shine } from '../components/Grad';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Label, Txt } from '../components/Txt';
import { Btn, Field } from '../components/ui';
import { Obsidian } from '../components/Obsidian';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { content } from '../constants/content';
import { colors, GRAD_BREAK, th } from '../constants/theme';
import { FocusData, Shape } from '../constants/types';

// tomato red, for the pomodoro itself
const TOMATO = ['#FCA5A5', '#EF4444', '#B91C1C'];
import { finish, FOCUS_CHOICES, focusedSoFar, fmt, focusedToday, leftOf, logSession, LONG_CHOICES, minsOf, nextBreak, setMode, SHORT_CHOICES, SHORT_MIN } from '../helpers/focus';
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
  const restart = useCallback(() => {
    setFocus((f) => { logSession(f, task, focusedSoFar(f)); f.ask = false; f.round = 0; setMode(f, 'focus'); });
    cancelFocusEnd();
  }, [setFocus, task]);
  // Change a length; the phase showing picks it up when it is not running.
  const setLen = useCallback((which: 'focus' | 'short' | 'long', m: number) => setFocus((f) => {
    if (which === 'focus') f.focus = m; else if (which === 'short') f.shortMin = m; else f.longMin = m;
    if (f.mode === which && !f.end) f.left = m * 60;
  }), [setFocus]);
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
  return { toggle, stop, restart, setLen, skip, check, startBreak, noBreak };
}

// Timer outlines on a 240 grid, each starting at the top and running clockwise, with their lengths.
// dy nudges the text down (a triangle's middle sits low); k shrinks it to fit.
const SHAPES: Record<Shape, { d: string; len: number; dy: number; k: number }> = {
  circle: { d: 'M120 12 A108 108 0 1 1 120 228 A108 108 0 1 1 120 12', len: 2 * Math.PI * 108, dy: 0, k: 1 },
  square: { d: 'M120 18 H186 A36 36 0 0 1 222 54 V186 A36 36 0 0 1 186 222 H54 A36 36 0 0 1 18 186 V54 A36 36 0 0 1 54 18 Z', len: 4 * 132 + 2 * Math.PI * 36, dy: 0, k: 1 },
  triangle: { d: 'M120 16 L226 206 L14 206 Z', len: 2 * Math.hypot(106, 190) + 212, dy: 0.1, k: 0.72 },
};

// Pomodoro, in three steps: the task (one thing, no distractions), how long, then a tomato timer with the
// task and controls under it. Flash cards and notes open in sheets from the cards below. Every focus session
// is listed under Sessions by day and task.
type Step = 'task' | 'time' | 'run';
const TIMES = [5, 10, 20, 25];

function FadeUp({ children, k }: { children: React.ReactNode; k: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { v.setValue(0); Animated.timing(v, { toValue: 1, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [k, v]);
  return <Animated.View style={{ alignSelf: 'stretch', gap: 16, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }}>{children}</Animated.View>;
}

// A tomato: the body is the timer ring, leaves and a stem on top.
function Tomato({ size, frac, isBreak }: { size: number; frac: number; isBreak: boolean }) {
  const R = 92, C = 2 * Math.PI * R;
  return (
    <Svg width={size} height={size} viewBox="0 0 240 240">
      <Defs>
        <RadialGradient id="tBody" cx="38%" cy="38%" r="70%">
          <Stop offset="0" stopColor={isBreak ? '#134E3A' : '#5B0F0F'} />
          <Stop offset="1" stopColor={isBreak ? '#06140F' : '#1A0404'} />
        </RadialGradient>
        <LinearGradient id="tRing" x1="0" y1="0" x2="1" y2="1">
          {(isBreak ? GRAD_BREAK : TOMATO).map((c, i, arr) => <Stop key={i} offset={i / (arr.length - 1)} stopColor={c} />)}
        </LinearGradient>
      </Defs>
      <G transform="translate(120 132) scale(1.1 0.96)">
        <Circle r={R + 6} fill="url(#tBody)" />
        <Circle r={R} stroke="rgba(255,255,255,0.07)" strokeWidth={9} fill="none" />
        <Circle r={R} stroke="url(#tRing)" strokeWidth={9} fill="none" strokeLinecap="round" strokeDasharray={`${Math.max(0.001, frac) * C} ${C}`} transform="rotate(-90)" />
        <Path d="M-44 -62 Q-30 -88 0 -84 Q30 -88 44 -62" stroke="rgba(255,255,255,0.12)" strokeWidth={6} strokeLinecap="round" fill="none" />
      </G>
      <Path d="M120 46 L104 30 L116 38 L112 22 L120 36 L128 22 L124 38 L136 30 L120 46 Z" fill="#22C55E" stroke="#16A34A" strokeWidth={2} strokeLinejoin="round" />
      <Path d="M120 30 Q121 20 126 14" stroke="#16A34A" strokeWidth={4} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

// The timer: a red disc with a light ring that runs down (green on a break).
function RedTimer({ size, frac, isBreak }: { size: number; frac: number; isBreak: boolean }) {
  const R = 104, C = 2 * Math.PI * R;
  return (
    <Svg width={size} height={size} viewBox="0 0 240 240">
      <Defs>
        <RadialGradient id="disc" cx="40%" cy="35%" r="75%">
          <Stop offset="0" stopColor={isBreak ? '#34D399' : '#F87171'} />
          <Stop offset="0.55" stopColor={isBreak ? '#059669' : '#DC2626'} />
          <Stop offset="1" stopColor={isBreak ? '#064E3B' : '#7F1D1D'} />
        </RadialGradient>
      </Defs>
      <Circle cx={120} cy={120} r={R - 10} fill="url(#disc)" />
      <Circle cx={120} cy={120} r={R} stroke="rgba(255,255,255,0.08)" strokeWidth={8} fill="none" />
      <Circle cx={120} cy={120} r={R} stroke={isBreak ? '#A7F3D0' : '#FECACA'} strokeWidth={8} fill="none" strokeLinecap="round" strokeDasharray={`${Math.max(0.001, frac) * C} ${C}`} transform="rotate(-90 120 120)" />
    </Svg>
  );
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const niceDate = (k: string) => { const d = parse(k); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };

// A question in big type, word by word so it wraps; the words in `hi` get the violet gradient.
function Ask({ text, hi }: { text: string; hi: string[] }) {
  return (
    <View style={styles.ask}>
      {text.split(' ').map((w, i) => {
        const bare = w.replace(/[?.,!]/g, '');
        return hi.includes(bare)
          ? <View key={i} style={{ flexDirection: 'row' }}><GradText size={30} font="head" lh={1.3} stops={['#D8B4FE', '#A855F7', '#7C3AED']}>{bare}</GradText>{w !== bare ? <Txt size={30} font="head" lh={1.3}>{w.slice(bare.length)}</Txt> : null}<Txt size={30} font="head" lh={1.3}> </Txt></View>
          : <Txt key={i} size={30} font="head" lh={1.3}>{w + ' '}</Txt>;
      })}
    </View>
  );
}

export function FocusScreen({ visible, bottom, ask = 0, onImmersive, onClose }: { visible: boolean; mode?: 'study' | 'work'; bottom: number; ask?: number; onImmersive?: (on: boolean) => void; onClose?: () => void }) {
  const { focus, desk, setDesk, setFocus } = useStore();
  const { check, toggle, stop, skip, startBreak, noBreak } = useFocusActions();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [, setNow] = useState(0);
  const idle = isIdle(focus);
  const [step, setStep] = useState<Step>(idle ? 'task' : 'run');
  const [custom, setCustom] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'' | 'cards' | 'notes'>('');
  const [cardAdd, setCardAdd] = useState(0);
  const task = (desk.what || '').trim();
  const v = useRef(new Animated.Value(0)).current; // 0 below and hidden, 1 shown, 2 gone up

  // Each visit starts at the first question, which rises in once the loading screen has gone.
  useEffect(() => {
    if (!visible) return;
    if (isIdle(focus)) setStep('task');
    v.setValue(0);
    const t = setTimeout(() => Animated.timing(v, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(), 120);
    return () => clearTimeout(t);
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  // the questions hide the top bar and the nav
  useEffect(() => { onImmersive?.(visible && step !== 'run'); }, [visible, step]); // eslint-disable-line react-hooks/exhaustive-deps
  // The current step rises out, the next one rises in.
  const advance = (next: Step, then?: () => void) => {
    Animated.timing(v, { toValue: 2, duration: 260, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => {
      then?.();
      setStep(next);
      v.setValue(0);
      Animated.timing(v, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    });
  };

  // Leaving the screen stops the timer.
  const wasVisible = useRef(visible);
  useEffect(() => { if (wasVisible.current && !visible) { stop(); setStep('task'); setCustom(null); } wasVisible.current = visible; }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    check();
    if (!focus.end) return;
    const t = setInterval(() => { setNow(Date.now()); check(); }, 500);
    return () => clearInterval(t);
  }, [focus.end, check]);
  useEffect(() => { if (ask && visible && step === 'run') toggle(); }, [ask]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (min: number) => advance('run', () => {
    const end = Date.now() + min * 60000;
    setFocus((f) => { f.focus = min; f.ask = false; f.round = f.round || 0; setMode(f, 'focus'); f.end = end; });
    setCustom(null);
  });
  // Stop keeps you on the timer: the minutes so far are saved and it waits at the start again.
  const end = () => stop();

  const run = !!focus.end, left = leftOf(focus), total = Math.max(minsOf(focus, focus.mode) * 60, left);
  const isBreak = focus.mode !== 'focus';
  const size = Math.min(width * 0.82, 340, height * 0.44);
  const round = focus.round || 0;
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
  const anim = { opacity: v.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 1, 0] }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1, 2], outputRange: [28, 0, -28] }) }] };
  const immersive = step !== 'run';

  return (
    <>
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.wrap, immersive ? { justifyContent: 'center', paddingTop: insets.top + 84, paddingBottom: insets.bottom + 84 } : { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        <Animated.View style={[{ gap: 22 }, anim]}>
          {step === 'task' ? (
            <>
              <Ask text={F.askTask} hi={['task']} />
              <Txt size={15} color={colors.muted}>{F.askTaskSub}</Txt>
              <Field value={desk.what || ''} onChangeText={(x) => setDesk((d) => { d.what = x; })} placeholder={F.taskPh} maxLength={80} returnKeyType="next" onSubmitEditing={() => task && advance('time')} />
              <Btn label={F.next} icon="arrow" onPress={() => advance('time')} disabled={!task} />
            </>
          ) : step === 'time' ? (
            <>
              <View style={styles.taskPill}><TomatoIcon size={16} color="#C084FC" /><Txt size={14} font="bold" numberOfLines={1} style={{ flexShrink: 1 }}>{task}</Txt></View>
              <Ask text={F.howLongFocus} hi={['deep', 'focus']} />
              <Txt size={15} color={colors.muted}>{F.howLongSub}</Txt>
              <View style={styles.timeRow}>
                {[5, 10, 15].map((m) => (
                  <Press key={m} to={0.95} onPress={() => go(m)} style={styles.time} accessibilityLabel={F.minN(m)}>
                    <Txt size={30} font="display">{String(m)}</Txt>
                    <Txt size={12} color={colors.muted}>{F.min}</Txt>
                  </Press>
                ))}
              </View>
              <View style={styles.timeRow}>
                <Press to={0.95} onPress={() => go(25)} style={[styles.time, styles.time25]} accessibilityLabel={F.minN(25)}>
                  <Txt size={30} font="display">25</Txt>
                  <Txt size={12} color={colors.muted}>{F.classic}</Txt>
                </Press>
                <Press to={0.95} onPress={() => setCustom(custom === null ? '' : null)} style={[styles.time, custom !== null && styles.timeOn]} accessibilityLabel={F.custom}>
                  <Icon name="edit" size={22} />
                  <Txt size={12} color={colors.muted}>{F.custom}</Txt>
                </Press>
              </View>
              {custom !== null ? (
                <View style={styles.customRow}>
                  <View style={{ flex: 1 }}><Field value={custom} onChangeText={(x) => setCustom(x.replace(/[^0-9]/g, ''))} keyboardType="number-pad" autoFocus maxLength={3} placeholder="45" right={<Txt size={14} color={colors.muted} style={{ paddingRight: 12 }}>{F.min}</Txt>} /></View>
                  <Btn label={F.go} onPress={() => { const n = Math.round(Number(custom)); if (n >= 1 && n <= 180) go(n); }} style={{ height: 52 }} />
                </View>
              ) : null}
              <Press onPress={() => advance('task')} style={{ alignSelf: 'flex-start' }}><Txt size={13.5} font="semibold" color={colors.muted}>{F.changeTask}</Txt></Press>
            </>
          ) : (
            <>
              <View style={{ alignItems: 'center' }}>
                <View style={{ width: size, height: size }}>
                  <RedTimer size={size} frac={left / total} isBreak={isBreak} />
                  <View style={[styles.center, { paddingHorizontal: size * 0.18 }]} pointerEvents="none">
                    {isBreak ? <Txt size={11.5} font="bold" spacing={0.12} color="#D1FAE5">{(focus.mode === 'short' ? F.short : F.long).toUpperCase()}</Txt> : null}
                    <Txt size={Math.min(48, size * 0.16)} font="display" spacing={-0.03} color="#FFFFFF" numberOfLines={1} adjustsFontSizeToFit>{fmt(left)}</Txt>
                    <Txt size={14} font="bold" color="#FFFFFF" center numberOfLines={2}>{isBreak ? F.breathe : task || F.untitled}</Txt>
                    {!run ? <Txt size={12} color="rgba(255,255,255,0.75)">{left >= total ? F.tapPlayGo : F.paused}</Txt> : null}
                  </View>
                </View>
              </View>
              <View style={styles.ctl}>
                <Press onPress={end} style={styles.small} accessibilityLabel={F.stop}><Icon name="stop" size={18} /></Press>
                <Press onPress={toggle} buzz to={0.92} style={styles.big} accessibilityLabel={run ? F.pause : F.resume}>
                  <Grad radius={40} stops={isBreak ? GRAD_BREAK : TOMATO} />
                  <Shine radius={40} alpha={0.45} />
                  <Icon name={run ? 'pause' : 'play'} size={28} color="#FFFFFF" />
                </Press>
                <Press onPress={skip} style={styles.small} accessibilityLabel={F.skip}><Icon name="skip" size={18} /></Press>
              </View>
              <View style={styles.chips}>
                {([['cards', 'doc', F.toolCards, '#60A5FA'], ['notes', 'edit', F.toolNotes, '#FBBF24']] as const).map(([k, ic, t, c]) => (
                  <Press key={k} to={0.95} onPress={() => setSheet(k)} style={styles.chip} accessibilityLabel={t}>
                    <Icon name={ic} size={16} color={c} />
                    <Txt size={14} font="bold">{t}</Txt>
                  </Press>
                ))}
              </View>
              <View style={styles.sessions}>
                <Label>{F.sessions}</Label>
                {days.length ? days.map(({ d, byTask, total: tot }) => (
                  <View key={d} style={styles.day}>
                    <View style={styles.dayHead}>
                      <Txt size={12.5} font="bold" spacing={0.08} color={d === todayKey ? '#C084FC' : colors.muted}>{(d === todayKey ? F.today : niceDate(d)).toUpperCase()}</Txt>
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
            </>
          )}
        </Animated.View>
      </KeyboardAwareScrollView>

      {visible && immersive ? (
        <Press onPress={onClose} style={[styles.closeC, { top: insets.top + 14, left: (width - 48) / 2 }]} accessibilityLabel={F.close}>
          <Icon name="close" size={22} color={colors.fg} width={2.4} />
        </Press>
      ) : null}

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
      {sheet === 'notes' ? (
        <Sheet tall onClose={() => setSheet('')} title={F.toolNotes}>
          <NotesScreen bottom={0} embedded />
        </Sheet>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  doneHead: { alignItems: 'center', gap: 8, paddingTop: 6 },
  doneIc: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  brk: { flexDirection: 'row', gap: 10 },
  brkBtn: { flex: 1, gap: 2, paddingVertical: 16, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(60,199,154,0.35)', backgroundColor: 'rgba(60,199,154,0.1)' },
  ask: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' },
  timeRow: { flexDirection: 'row', gap: 10 },
  time25: { flex: 2 },
  chips: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 18, borderRadius: 99, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  closeC: { position: 'absolute', width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', zIndex: 30 },
  wrap: { flexGrow: 1, gap: 26, paddingHorizontal: 20, paddingTop: 12 },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 2 },
  taskPill: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, height: 38, borderRadius: 99, backgroundColor: 'rgba(168,85,247,0.12)', borderWidth: 1, borderColor: 'rgba(168,85,247,0.35)' },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  time: { flex: 1, height: 86, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  timeOn: { borderColor: '#F87171' },
  customRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ctl: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24 },
  small: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  big: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 14px 34px -10px rgba(239,68,68,0.7)' },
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
