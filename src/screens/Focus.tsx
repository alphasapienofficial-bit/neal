// Pomodoro: 25 minutes of focus, a 5 minute break, and a long break after every four pomodoros.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { askToNotify, cancelFocusEnd, canNotify, scheduleFocusEnd } from '../api/notifications';
import { Glow, Grad, Shine } from '../components/Grad';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Label, Txt } from '../components/Txt';
import { Chip, Field } from '../components/ui';
import { Obsidian } from '../components/Obsidian';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { content } from '../constants/content';
import { colors, GRAD_BREAK, th } from '../constants/theme';
import { FocusData, Shape } from '../constants/types';

// tomato red, for the pomodoro itself
const TOMATO = ['#FCA5A5', '#EF4444', '#B91C1C'];
import { finish, FOCUS_CHOICES, focusedSoFar, fmt, focusedToday, leftOf, logSession, LONG_CHOICES, minsOf, nextBreak, setMode, SHORT_CHOICES, SHORT_MIN } from '../helpers/focus';
import { parse, today as todayK } from '../helpers/dates';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const niceDate = (k: string) => { const d = parse(k); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
import { useStore } from '../store';

const F = content.focus;

// Idle: nothing chosen yet, or stopped. The screen then waits for play.
export const isIdle = (f: FocusData) => !f.end && f.mode === 'focus' && f.left >= f.focus * 60;

// Everything that changes the timer. Used by the screen and the play button beside the nav.
export function useFocusActions() {
  const { focus, setFocus, toast, desk } = useStore();
  const view = desk.view === 'work' ? 'work' : 'study';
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
    setFocus((f) => { logSession(f, view, focusedSoFar(f)); f.ask = false; setMode(f, 'focus'); });
    cancelFocusEnd();
  }, [setFocus, view]);
  // Start over: a fresh pomodoro and a fresh set of four.
  const restart = useCallback(() => {
    setFocus((f) => { logSession(f, view, focusedSoFar(f)); f.ask = false; f.round = 0; setMode(f, 'focus'); });
    cancelFocusEnd();
  }, [setFocus, view]);
  // Change a length; the phase showing picks it up when it is not running.
  const setLen = useCallback((which: 'focus' | 'short' | 'long', m: number) => setFocus((f) => {
    if (which === 'focus') f.focus = m; else if (which === 'short') f.shortMin = m; else f.longMin = m;
    if (f.mode === which && !f.end) f.left = m * 60;
  }), [setFocus]);
  // Skip: a pomodoro moves on to its break (not counted as focused time); a break ends.
  const skip = useCallback(() => {
    const wasFocus = focus.mode === 'focus';
    setFocus((f) => { logSession(f, view, focusedSoFar(f)); finish(f, false); });
    cancelFocusEnd();
    if (wasFocus) run(Date.now() + minsOf(focus, nextBreak(focus)) * 60000, true);
  }, [focus, setFocus, run, view]);
  // Called every tick: ends the phase when it runs out and starts the next one.
  const check = useCallback(() => {
    if (!focus.end || leftOf(focus) > 0) return;
    const wasFocus = focus.mode === 'focus';
    const brk = nextBreak(focus);
    setFocus((f) => { finish(f, true, view); });
    Vibration.vibrate([0, 200, 100, 200]);
    if (wasFocus) { toast(brk === 'long' ? F.longNow : F.shortNow); run(Date.now() + minsOf(focus, brk) * 60000, true); }
    else toast(F.breakOver);
  }, [focus, setFocus, toast, run, view]);
  return { toggle, stop, restart, setLen, skip, check };
}

// Timer outlines on a 240 grid, each starting at the top and running clockwise, with their lengths.
// dy nudges the text down (a triangle's middle sits low); k shrinks it to fit.
const SHAPES: Record<Shape, { d: string; len: number; dy: number; k: number }> = {
  circle: { d: 'M120 12 A108 108 0 1 1 120 228 A108 108 0 1 1 120 12', len: 2 * Math.PI * 108, dy: 0, k: 1 },
  square: { d: 'M120 18 H186 A36 36 0 0 1 222 54 V186 A36 36 0 0 1 186 222 H54 A36 36 0 0 1 18 186 V54 A36 36 0 0 1 54 18 Z', len: 4 * 132 + 2 * Math.PI * 36, dy: 0, k: 1 },
  triangle: { d: 'M120 16 L226 206 L14 206 Z', len: 2 * Math.hypot(106, 190) + 212, dy: 0.1, k: 0.72 },
};

// The Pomodoro timer, shared by Study and Work: 25 minutes of focus, a 5 minute break, and after four
// pomodoros a long break. Tomatoes at the top show where you are in the set of four.
export function FocusScreen({ visible, mode, bottom, ask = 0 }: { visible: boolean; mode: 'study' | 'work'; bottom: number; ask?: number }) {
  const { focus, desk, setDesk } = useStore();
  useEffect(() => { if (visible && desk.view !== mode) setDesk((d) => { d.view = mode; }); }, [visible, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const study = desk.view === 'study';
  const purpose = ((study ? desk.studyFor : desk.workFor) || '').trim();
  const { check, toggle, stop, restart, setLen, skip } = useFocusActions();
  const { width, height } = useWindowDimensions();
  const [, setNow] = useState(0);

  // Leaving the screen stops the timer.
  const wasVisible = useRef(visible);
  useEffect(() => { if (wasVisible.current && !visible) stop(); wasVisible.current = visible; }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    check();
    if (!focus.end) return;
    const t = setInterval(() => { setNow(Date.now()); check(); }, 500);
    return () => clearInterval(t);
  }, [focus.end, check]);

  // The play button beside the nav starts or pauses.
  useEffect(() => { if (ask && visible) toggle(); }, [ask]); // eslint-disable-line react-hooks/exhaustive-deps

  const idle = isIdle(focus);
  const run = !!focus.end, left = leftOf(focus), total = Math.max(minsOf(focus, focus.mode) * 60, left);
  const isBreak = focus.mode !== 'focus';
  const size = Math.min(width * 0.78, 340, height * 0.42);
  const sh = SHAPES.circle;
  const today = focusedToday(focus);
  const round = focus.round || 0;
  const filled = focus.mode === 'long' ? 4 : round; // finished in this set of four
  const todayKey = todayK();
  const days = Object.keys(focus.log || {}).sort().reverse()
    .map((d) => [d, (focus.log?.[d]?.[study ? 'study' : 'work'] || [])] as [string, number[]])
    .filter(([, l]) => l.length).slice(0, 30);
  const label = focus.mode === 'focus' ? F.pomoN(round + 1) : focus.mode === 'short' ? F.short : F.long;

  return (
    <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
      {/* the set of four */}
      <View style={styles.tomatoes}>
        {[0, 1, 2, 3].map((i) => {
          const done = i < filled, now = !isBreak && i === round;
          return (
            <View key={i} style={[styles.tomato, done && styles.tomatoDone, now && styles.tomatoNow]}>
              {done ? <Icon name="check" size={13} color="#FFFFFF" width={3.2} /> : <Txt size={12} font="bold" color={now ? colors.fg : colors.faint}>{String(i + 1)}</Txt>}
            </View>
          );
        })}
      </View>

      <View style={{ width: size, height: size }}>
        <View style={[StyleSheet.absoluteFill, { transform: [{ scale: 1.25 }] }]}>
          <Glow spots={[{ x: 50, y: 50, r: 46, color: isBreak ? th('#3CC79A') : '#EF4444', a: idle ? 0.14 : 0.26 }]} />
        </View>
        <Svg width={size} height={size} viewBox="0 0 240 240">
          <Defs>
            <LinearGradient id="fg" x1="0" y1="0" x2="1" y2="1">
              {(isBreak ? GRAD_BREAK : TOMATO).map((c, i, arr) => <Stop key={i} offset={i / (arr.length - 1)} stopColor={c} />)}
            </LinearGradient>
          </Defs>
          <Path d={sh.d} stroke={th('#15141C')} strokeWidth={10} strokeLinejoin="round" fill={th('#07060D')} />
          <Path d={sh.d} stroke="url(#fg)" strokeWidth={10} strokeLinejoin="round" fill="none" strokeLinecap="round" strokeDasharray={`${(left / total) * sh.len} ${sh.len}`} />
        </Svg>
        <View style={[styles.center, { paddingHorizontal: size * 0.16 }]}>
          <Label color={isBreak ? colors.mintSoft : '#FCA5A5'}>{label}</Label>
          <Txt size={Math.min(50, size * 0.17)} lh={1.1} font="display" spacing={-0.03} color={colors.white} numberOfLines={1} adjustsFontSizeToFit>{fmt(left)}</Txt>
          <Txt size={13} color={colors.muted} center numberOfLines={2} style={{ maxWidth: size * 0.62 }}>{isBreak ? F.breathe : run ? (purpose ? (study ? F.studyingFor(purpose) : F.workingOn(purpose)) : F.running) : idle ? F.ready25(focus.focus) : F.paused}</Txt>
        </View>
      </View>

      <View style={styles.ctl}>
        <Press onPress={round || !idle ? restart : stop} style={styles.small} accessibilityLabel={F.resetShort}><Icon name="reset" size={18} /></Press>
        <Press onPress={toggle} buzz to={0.92} style={styles.big} accessibilityLabel={run ? F.pause : idle ? F.start : F.resume}>
          <Grad radius={36} stops={isBreak ? GRAD_BREAK : TOMATO} />
          <Shine radius={36} alpha={0.45} />
          <Icon name={run ? 'pause' : 'play'} size={28} color="#FFFFFF" />
        </Press>
        <Press onPress={skip} style={styles.small} accessibilityLabel={isBreak ? F.endBreak : F.skip}><Icon name="skip" size={18} /></Press>
      </View>

      {idle ? (
        <View style={styles.field}>
          <Field
            key={desk.view}
            label={study ? F.studyQ : F.workQ}
            placeholder={study ? F.studyPh : F.workPh}
            value={(study ? desk.studyFor : desk.workFor) || ''}
            onChangeText={(v) => setDesk((d) => { if (d.view === 'study') d.studyFor = v; else d.workFor = v; })}
            maxLength={80}
            returnKeyType="done"
          />
        </View>
      ) : null}

      {/* the three lengths, editable */}
      <View style={styles.card}>
        <Obsidian />
        {([['focus', F.lenFocus, FOCUS_CHOICES, focus.focus], ['short', F.lenShort, SHORT_CHOICES, focus.shortMin || SHORT_MIN], ['long', F.lenLong, LONG_CHOICES, focus.longMin || 15]] as const).map(([k, name, opts, cur], i) => (
          <View key={k} style={{ gap: 10 }}>
            {i ? <View style={styles.rule} /> : null}
            <View style={styles.row}>
              <Txt size={14} font="bold" style={{ flex: 1 }}>{name}</Txt>
              <Txt size={12.5} color={k === 'focus' ? '#FCA5A5' : colors.mintSoft}>{F.minN(cur)}</Txt>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {opts.map((m) => <Chip key={m} small label={String(m)} on={cur === m} onPress={() => setLen(k, m)} />)}
            </ScrollView>
          </View>
        ))}
      </View>

      {/* sessions: today first, then earlier days; each row's chips scroll, the total sits on the right */}
      <View style={styles.sessions}>
        <Label>{F.sessions}</Label>
        {days.length ? days.map(([d, list]) => (
          <View key={d} style={styles.sRow}>
            <Txt size={13} font="bold" style={styles.sDay} numberOfLines={1}>{d === todayKey ? F.today : niceDate(d)}</Txt>
            <FlatList horizontal data={list} keyExtractor={(_, i) => String(i)} showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: 6 }}
              renderItem={({ item }) => <View style={styles.sChip}><Txt size={12} font="semibold">{F.minN(item)}</Txt></View>} />
            <Txt size={13} font="display" color={study ? '#FCA5A5' : colors.mintSoft} style={styles.sTot}>{F.minN(list.reduce((a, b) => a + b, 0))}</Txt>
          </View>
        )) : <Txt size={13} color={colors.muted}>{F.noSessions}</Txt>}
      </View>
      <Txt size={13} color={colors.muted} center>{F.stat(today.n, today.min)}</Txt>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  tomatoes: { flexDirection: 'row', gap: 10 },
  tomato: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.14)', backgroundColor: 'rgba(255,255,255,0.03)' },
  tomatoDone: { backgroundColor: '#EF4444', borderColor: '#FCA5A5', boxShadow: '0px 0px 12px 0px rgba(239,68,68,0.5)' },
  tomatoNow: { borderColor: '#EF4444', borderWidth: 2 },
  field: { alignSelf: 'stretch' },
  card: { alignSelf: 'stretch', gap: 14, padding: 16, borderRadius: 22, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rule: { height: 1, backgroundColor: 'rgba(255,255,255,0.08)' },
  steps: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  sessions: { alignSelf: 'stretch', gap: 12 },
  sRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sDay: { width: 92 },
  sChip: { paddingHorizontal: 10, height: 28, borderRadius: 99, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.07)' },
  sTot: { width: 64, textAlign: 'right' },
  step: { flex: 1, alignItems: 'center', gap: 2 },
  wrap: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 24, paddingHorizontal: 16, paddingTop: 8 },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pre: { width: '30%', flexGrow: 1, height: 88, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  lock: { position: 'absolute', top: 8, right: 8, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  customRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  doneHead: { alignItems: 'center', gap: 8, paddingTop: 6 },
  doneIc: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', marginBottom: 4, boxShadow: th('0px 10px 28px -8px rgba(106,76,240,0.8)') },
  brk: { flexDirection: 'row', gap: 10 },
  brkBtn: { flex: 1, gap: 2, paddingVertical: 16, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: th('rgba(60,199,154,0.35)'), backgroundColor: th('rgba(60,199,154,0.1)') },
  play: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 60, paddingLeft: 26, paddingRight: 32, borderRadius: 99, boxShadow: th('0px 14px 34px -10px rgba(106,76,240,0.9)') },
  ctl: { flexDirection: 'row', alignItems: 'center', gap: 22 },
  small: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line},
  big: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 14px 34px -10px rgba(239,68,68,0.7)' },
});
