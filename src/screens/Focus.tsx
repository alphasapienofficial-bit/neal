// Focus: one big ring. Play opens a sheet to choose the length; once running, the bottom bar
// turns into the timer's controls. A finished focus asks about a short or long break.
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { askToNotify, cancelFocusEnd, canNotify, scheduleFocusEnd } from '../api/notifications';
import { Glow, Grad, Shine } from '../components/Grad';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { Label, Txt } from '../components/Txt';
import { Btn, Field, Seg } from '../components/ui';
import { Dialog } from '../components/Dialog';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { content } from '../constants/content';
import { colors, GRAD, GRAD_BREAK } from '../constants/theme';
import { FocusData, FocusMode, Shape } from '../constants/types';
import { finish, fmt, focusedToday, FREE_MIN, leftOf, minsOf, PRESETS, setMode } from '../helpers/focus';
import { useStore } from '../store';

const F = content.focus;

// Idle: nothing chosen yet, or stopped. The screen then waits for play.
export const isIdle = (f: FocusData) => !f.end && f.mode === 'focus' && f.left >= f.focus * 60;

// Everything that changes the timer. Used by the screen, the centre nav button and the control bar.
export function useFocusActions() {
  const { focus, setFocus, toast } = useStore();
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
  const begin = useCallback((min: number) => {
    const end = Date.now() + min * 60000;
    setFocus((f) => { f.focus = min; f.ask = false; setMode(f, 'focus'); f.end = end; });
    run(end, false);
  }, [setFocus, run]);
  const reset = useCallback(() => {
    const wasRunning = !!focus.end, end = Date.now() + minsOf(focus, focus.mode) * 60000;
    setFocus((f) => { setMode(f, f.mode); if (wasRunning) f.end = end; });
    cancelFocusEnd();
    if (wasRunning) run(end, focus.mode !== 'focus');
  }, [focus, setFocus, run]);
  const stop = useCallback(() => {
    setFocus((f) => { f.ask = false; setMode(f, 'focus'); });
    cancelFocusEnd();
  }, [setFocus]);
  const addMinute = useCallback(() => {
    const end = focus.end ? focus.end + 60000 : 0;
    setFocus((f) => { if (f.end) f.end += 60000; else f.left += 60; });
    if (end) run(end, focus.mode !== 'focus');
  }, [focus, setFocus, run]);
  const startBreak = useCallback((m: FocusMode) => {
    const end = Date.now() + minsOf(focus, m) * 60000;
    setFocus((f) => { f.ask = false; setMode(f, m, true); f.end = end; });
    run(end, true);
  }, [focus, setFocus, run]);
  // Called every tick: ends the timer when it runs out.
  const check = useCallback(() => {
    if (!focus.end || leftOf(focus) > 0) return;
    const wasFocus = focus.mode === 'focus';
    setFocus((f) => { finish(f); });
    Vibration.vibrate([0, 200, 100, 200]);
    if (!wasFocus) toast(F.breakOver);
  }, [focus, setFocus, toast]);
  return { toggle, begin, reset, stop, addMinute, startBreak, skipBreak: stop, check };
}

// Timer outlines on a 240 grid, each starting at the top and running clockwise, with their lengths.
// dy nudges the text down (a triangle's middle sits low); k shrinks it to fit.
const SHAPES: Record<Shape, { d: string; len: number; dy: number; k: number }> = {
  circle: { d: 'M120 12 A108 108 0 1 1 120 228 A108 108 0 1 1 120 12', len: 2 * Math.PI * 108, dy: 0, k: 1 },
  square: { d: 'M120 18 H186 A36 36 0 0 1 222 54 V186 A36 36 0 0 1 186 222 H54 A36 36 0 0 1 18 186 V54 A36 36 0 0 1 54 18 Z', len: 4 * 132 + 2 * Math.PI * 36, dy: 0, k: 1 },
  triangle: { d: 'M120 16 L226 206 L14 206 Z', len: 2 * Math.hypot(106, 190) + 212, dy: 0.1, k: 0.72 },
};

export function FocusScreen({ visible, bottom, ask = 0 }: { visible: boolean; bottom: number; ask?: number }) {
  const { focus, pro, openPro, desk, setDesk } = useStore();
  const study = desk.view === 'study';
  const purpose = ((study ? desk.studyFor : desk.workFor) || '').trim();
  const { begin, startBreak, skipBreak, check, toggle, stop, addMinute } = useFocusActions();
  const [picking, setPicking] = useState(false);
  const { width, height } = useWindowDimensions();
  const [, setNow] = useState(0);
  const [custom, setCustom] = useState<string | null>(null);

  useEffect(() => {
    check();
    if (!focus.end) return;
    const t = setInterval(() => { setNow(Date.now()); check(); }, 500);
    return () => clearInterval(t);
  }, [focus.end, check]);

  // Home's Study / Work buttons open the time picker when nothing is running.
  useEffect(() => { if (ask && !focus.end) setPicking(true); }, [ask]); // eslint-disable-line react-hooks/exhaustive-deps

  const idle = isIdle(focus);
  const run = !!focus.end, left = leftOf(focus), total = Math.max(minsOf(focus, focus.mode) * 60, left);
  const isBreak = focus.mode !== 'focus';
  const size = Math.min(width * 0.86, 390, height * 0.5);
  const shape: Shape = desk.shape || 'circle';
  const sh = SHAPES[shape];
  const today = focusedToday(focus);
  const label = { focus: study ? F.study : F.work, short: F.short, long: F.long }[focus.mode];

  const choose = (n: number | 'c') => {
    if (n !== FREE_MIN && !pro) { openPro(F.proWhy(String(n))); return; }
    if (n === 'c') { setCustom(String(focus.focus > 1 ? focus.focus : 25)); return; }
    begin(n);
    setPicking(false);
  };

  return (
    <>
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        {/* the timer's shape */}
        <View style={styles.shapes}>
          {(['circle', 'square', 'triangle'] as Shape[]).map((k) => {
            const on = shape === k;
            return (
              <Press key={k} onPress={() => setDesk((d) => { d.shape = k; })} to={0.9} style={[styles.shapeBtn, on && styles.shapeOn]} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={F.shapes[k]}>
                <Svg width={18} height={18} viewBox="0 0 240 240">
                  <Path d={SHAPES[k].d} stroke={on ? colors.onAccent : colors.muted} strokeWidth={26} strokeLinejoin="round" fill="none" />
                </Svg>
              </Press>
            );
          })}
        </View>
        <View style={{ width: size, height: size }}>
          <View style={[StyleSheet.absoluteFill, { transform: [{ scale: 1.25 }] }]}>
            <Glow spots={[{ x: 50, y: 50, r: 46, color: isBreak ? '#3CC79A' : '#7A5CFF', a: idle ? 0.18 : 0.32 }]} />
          </View>
          <Svg width={size} height={size} viewBox="0 0 240 240">
            <Defs>
              <LinearGradient id="fg" x1="0" y1="0" x2="1" y2="1">
                {(isBreak ? GRAD_BREAK : GRAD).map((c, i, arr) => <Stop key={i} offset={i / (arr.length - 1)} stopColor={c} />)}
              </LinearGradient>
            </Defs>
            <Path d={sh.d} stroke="#15141C" strokeWidth={10} strokeLinejoin="round" fill="#07060D" />
            {!idle ? <Path d={sh.d} stroke="url(#fg)" strokeWidth={10} strokeLinejoin="round" fill="none" strokeLinecap="round" strokeDasharray={`${(left / total) * sh.len} ${sh.len}`} /> : null}
          </Svg>
          <View style={[styles.center, { paddingTop: size * sh.dy * 2, paddingHorizontal: size * 0.16 }]}>
            <Label color={isBreak ? colors.mintSoft : colors.accentSoft}>{label}</Label>
            {idle ? (
              <>
                <Txt size={Math.min(44, size * 0.13 * sh.k)} lh={1.1} font="display" spacing={-0.03} color={colors.white}>{F.ready}</Txt>
                <Txt size={13} color={colors.muted} center style={{ maxWidth: size * 0.6 }}>{F.tapPlay}</Txt>
              </>
            ) : (
              <>
                <Txt size={Math.min(72, size * 0.2 * sh.k)} lh={1} font="display" spacing={-0.04} color={colors.white}>{fmt(left)}</Txt>
                <Txt size={13} color={colors.muted} center numberOfLines={2} style={{ maxWidth: size * 0.62 }}>{isBreak ? F.breathe : purpose ? (study ? F.studyingFor(purpose) : F.workingOn(purpose)) : run ? F.running : F.paused}</Txt>
              </>
            )}
          </View>
        </View>
        {idle ? (
          <Press onPress={() => setPicking(true)} buzz to={0.94} style={styles.play} accessibilityLabel={F.start}>
            <Grad radius={99} />
            <Shine radius={99} alpha={0.45} />
            <Icon name="play" size={22} color={colors.onAccent} />
            <Txt size={16} font="bold" color={colors.onAccent}>{F.start}</Txt>
          </Press>
        ) : (
          // Just three: stop, play/pause, and +1 min (or skip on a break).
          <View style={styles.ctl}>
            <Press onPress={stop} style={styles.small} accessibilityLabel={F.stop}><Icon name="stop" size={18} /></Press>
            <Press onPress={toggle} buzz to={0.92} style={styles.big} accessibilityLabel={run ? F.pause : F.resume}>
              <Grad radius={36} stops={isBreak ? GRAD_BREAK : GRAD} />
              <Shine radius={36} alpha={0.5} />
              <Icon name={run ? 'pause' : 'play'} size={28} color={colors.onAccent} />
            </Press>
            {isBreak
              ? <Press onPress={stop} style={styles.small} accessibilityLabel={F.skip}><Icon name="skip" size={18} /></Press>
              : <Press onPress={addMinute} style={styles.small} accessibilityLabel={F.plusMin}><Txt size={14} font="display">+1</Txt></Press>}
          </View>
        )}
        <Txt size={13} color={colors.muted} center>{F.stat(today.n, today.min)}</Txt>
      </KeyboardAwareScrollView>

      {visible && picking ? (
        <Dialog onClose={() => { setPicking(false); setCustom(null); }} eyebrow={F.focus} title={F.setUp}>
            <>
              <Seg<'study' | 'work'>
                value={desk.view}
                onChange={(v) => setDesk((d) => { d.view = v; })}
                items={[{ id: 'study', label: F.study }, { id: 'work', label: F.work }]}
              />
              <Field
                key={desk.view}
                label={study ? F.studyQ : F.workQ}
                placeholder={study ? F.studyPh : F.workPh}
                value={(study ? desk.studyFor : desk.workFor) || ''}
                onChangeText={(v) => setDesk((d) => { if (d.view === 'study') d.studyFor = v; else d.workFor = v; })}
                maxLength={80}
                returnKeyType="done"
              />
              <Label>{F.howLong}</Label>
              <View style={styles.grid}>
                {[...PRESETS, 'c' as const].map((n) => {
                  const locked = n !== FREE_MIN && !pro;
                  return (
                    <Press key={String(n)} onPress={() => choose(n)} style={styles.pre} accessibilityLabel={n === 'c' ? F.custom : `${n} minutes${locked ? ', Pro' : ''}`}>
                      {n === FREE_MIN ? <Grad radius={20} /> : null}
                      <Txt size={n === 'c' ? 16 : 26} font="display" color={n === FREE_MIN ? colors.onAccent : locked ? colors.faint : colors.fg}>{n === 'c' ? F.custom : String(n)}</Txt>
                      {n !== 'c' ? <Txt size={11.5} font="semibold" color={n === FREE_MIN ? 'rgba(11,8,22,0.65)' : colors.faint}>{F.min}</Txt> : null}
                      {locked ? <View style={styles.lock}><Grad radius={10} /><Icon name="lock" size={11} color={colors.onAccent} width={2.8} /></View> : null}
                    </Press>
                  );
                })}
              </View>
              {custom !== null ? (
                <View style={styles.customRow}>
                  <View style={{ flex: 1 }}>
                    <Field value={custom} onChangeText={(v) => setCustom(v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" autoFocus maxLength={3} placeholder="25" right={<Txt size={14} color={colors.muted} style={{ paddingRight: 10 }}>{F.min}</Txt>} />
                  </View>
                  <Btn label={F.start} icon="play" onPress={() => {
                    const n = Math.round(Number(custom));
                    if (!(n >= 1 && n <= 180)) return;
                    begin(n);
                    setPicking(false);
                  }} style={{ height: 52 }} />
                </View>
              ) : null}
            </>
        </Dialog>
      ) : null}

      {visible && focus.ask ? (
        <Sheet onClose={skipBreak} footer={<Btn label={F.skipBreak} kind="text" onPress={skipBreak} />}>
          <View style={styles.doneHead}>
            <View style={styles.doneIc}><Grad radius={26} /><Icon name="check" size={24} color={colors.onAccent} width={3} /></View>
            <Txt size={22} font="display" center>{F.doneTitle}</Txt>
            <Txt size={14.5} color={colors.muted} center>{F.doneText}</Txt>
          </View>
          <View style={styles.brk}>
            {(['short', 'long'] as const).map((m) => (
              <Press key={m} onPress={() => startBreak(m)} style={styles.brkBtn}>
                <Txt size={16} font="bold">{m === 'short' ? F.shortBtn : F.longBtn}</Txt>
                <Txt size={13} color={colors.mintSoft}>{m === 'short' ? F.shortLen : F.longLen}</Txt>
              </Press>
            ))}
          </View>
        </Sheet>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 24, paddingHorizontal: 16, paddingTop: 8 },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 8 },
  shapes: { flexDirection: 'row', gap: 6, padding: 4, borderRadius: 99, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  shapeBtn: { width: 40, height: 34, borderRadius: 99, alignItems: 'center', justifyContent: 'center' },
  shapeOn: { backgroundColor: colors.accent },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pre: { width: '30%', flexGrow: 1, height: 88, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  lock: { position: 'absolute', top: 8, right: 8, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  customRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  doneHead: { alignItems: 'center', gap: 8, paddingTop: 6 },
  doneIc: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', marginBottom: 4, boxShadow: '0px 10px 28px -8px rgba(106,76,240,0.8)' },
  brk: { flexDirection: 'row', gap: 10 },
  brkBtn: { flex: 1, gap: 2, paddingVertical: 16, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(60,199,154,0.35)', backgroundColor: 'rgba(60,199,154,0.1)' },
  play: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 60, paddingLeft: 26, paddingRight: 32, borderRadius: 99, boxShadow: '0px 14px 34px -10px rgba(106,76,240,0.9)' },
  ctl: { flexDirection: 'row', alignItems: 'center', gap: 22 },
  small: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  big: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 14px 34px -10px rgba(106,76,240,0.9)' },
});
