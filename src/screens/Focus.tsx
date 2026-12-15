// Pomodoro: the timer actions (shared with the nav's play button and the focus pill) and the screen.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Stop } from 'react-native-svg';
import { askToNotify, cancelFocusEnd, canNotify, scheduleFocusEnd } from '../api/notifications';
import { Grad, Shine } from '../components/Grad';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { LastLine, StageRow, StartOrb, StartPanel, StartStage, startOrbSize, useStartFlow } from '../components/StartFlow';
import { BigButton, Controls, Field, FormCard, LineInput } from '../components/TimerKit';
import { chosenMins, TimeChoice } from '../components/TimeChoice';
import { TomatoIcon } from '../components/TomatoIcon';
import { Txt } from '../components/Txt';
import { Btn } from '../components/ui';
import { content } from '../constants/content';
import { colors, GRAD_BREAK } from '../constants/theme';
import { FocusData } from '../constants/types';
import { parse, shortDate, today as todayK } from '../helpers/dates';
import { finish, focusedSoFar, fmt, leftOf, logSession, minsOf, setMode } from '../helpers/focus';
import { useTicker } from '../helpers/useTicker';
import { useStore } from '../store';
import { NotesScreen } from './Notes';
import { StudyScreen } from './Study';

// tomato red, for the pomodoro itself
const TOMATO = ['#FCA5A5', '#EF4444', '#B91C1C'];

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
    setFocus((f) => { if (f.end && leftOf(f) <= 0) finish(f, true, task); }); // guarded: the tick may run twice
    Vibration.vibrate([0, 200, 100, 200]);
    if (!wasFocus) toast(F.breakOver);
  }, [focus, setFocus, toast, task]);
  // Start a focus of m minutes right away.
  const begin = useCallback((m: number) => {
    const end = Date.now() + m * 60000;
    setFocus((f) => { f.focus = m; f.ask = false; setMode(f, 'focus'); f.end = end; });
    run(end, false);
  }, [setFocus, run]);
  return { toggle, stop, skip, check, startBreak, noBreak, begin };
}

// ---------- the Pomodoro screen ----------
// Two states:
//   setup   — the start orb; it flips into a panel asking for the task and the length
//   running — the pomodoro box (a slab on top that presses down, a ticked ring inside) with Stop, Pause, Skip
// A break runs in the same box in green. Flash cards, Sessions and Notes open in sheets from the chips.

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const niceDate = (k: string) => { const d = parse(k); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
const RED = '#F87171';
const W_TAP = content.workout.tap;

// The box: a slab on top that presses down while a session runs, and a dial with minute ticks round the edge,
// a thick ring that empties as time runs, and the time, task and a seconds dot inside.
function PomodoroBox({ size, running, isBreak, frac, secs, children }: { size: number; running: boolean; isBreak: boolean; frac: number; secs?: number; children: React.ReactNode }) {
  const slab = useRef(new Animated.Value(running ? 1 : 0)).current;
  useEffect(() => { Animated.spring(slab, { toValue: running ? 1 : 0, useNativeDriver: true, speed: 16, bounciness: 7 }).start(); }, [running, slab]);
  const c = size / 2, sw = 16, r = c - 22, C = 2 * Math.PI * r;
  const f = Math.max(0, Math.min(1, frac));
  const g = isBreak ? ['#A7F3D0', '#34D399', '#059669'] : ['#FECACA', '#F87171', '#DC2626'];
  const id = isBreak ? 'pomB' : 'pomF';
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * 2 * Math.PI, long = i % 5 === 0, r1 = c - 4, r2 = c - (long ? 11 : 8);
    return { x1: c + r1 * Math.sin(a), y1: c - r1 * Math.cos(a), x2: c + r2 * Math.sin(a), y2: c - r2 * Math.cos(a), long };
  });
  const dot = secs === undefined ? null : { x: c + (c - 7) * Math.sin((secs / 60) * 2 * Math.PI), y: c - (c - 7) * Math.cos((secs / 60) * 2 * Math.PI) };
  return (
    <View style={styles.device}>
      <Animated.View style={[styles.slabWrap, { transform: [{ translateY: slab.interpolate({ inputRange: [0, 1], outputRange: [0, 12] }) }] }]}>
        <View style={styles.slab}>
          <Grad radius={16} stops={isBreak ? GRAD_BREAK : TOMATO} />
          <Shine radius={16} alpha={0.5} />
        </View>
      </Animated.View>
      <View style={styles.body}>
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={g[0]} />
                <Stop offset="0.5" stopColor={g[1]} />
                <Stop offset="1" stopColor={g[2]} />
              </LinearGradient>
            </Defs>
            {ticks.map((t, i) => <Line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke={t.long ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.16)'} strokeWidth={t.long ? 2 : 1.2} strokeLinecap="round" />)}
            <Circle cx={c} cy={c} r={r} stroke="rgba(255,255,255,0.07)" strokeWidth={sw} fill="none" />
            {f > 0 ? <Circle cx={c} cy={c} r={r} stroke={`url(#${id})`} strokeWidth={sw} fill="none" strokeLinecap="round" strokeDasharray={`${f * C} ${C}`} transform={`rotate(-90 ${c} ${c})`} /> : null}
            {dot ? <Circle cx={dot.x} cy={dot.y} r={4} fill="#FFFFFF" /> : null}
          </Svg>
          <View style={[styles.face, { maxWidth: size * 0.62 }]}>{children}</View>
        </View>
      </View>
    </View>
  );
}

export function FocusScreen({ visible, bottom, ask = 0 }: { visible: boolean; bottom: number; ask?: number }) {
  const { focus, desk, setDesk, pro, openPro } = useStore();
  const { check, toggle, stop, skip, startBreak, noBreak, begin } = useFocusActions();
  const [task, setTask] = useState(''); // typed in setup; saved to the store on Start
  const [mins, setMins] = useState(25);
  const [custom, setCustom] = useState<string | null>(null);
  // Free: 5 minutes only; 10, 25 and your own length are Pro
  useEffect(() => { if (!pro) { setMins(5); setCustom(null); } }, [pro]);
  const [sheet, setSheet] = useState<'' | 'cards' | 'notes' | 'sessions'>('');
  const [cardAdd, setCardAdd] = useState(0);
  const { width, height } = useWindowDimensions();

  const idle = isIdle(focus), isBreak = focus.mode !== 'focus', running = !!focus.end;
  const left = leftOf(focus), total = Math.max(minsOf(focus, focus.mode) * 60, left, 1);
  const chosen = chosenMins(mins, custom);
  const state: 'setup' | 'running' = !idle || isBreak || focus.ask ? 'running' : 'setup';
  const flow = useStartFlow();
  // the last focus session, for the line under the orb
  const lastDay = Object.keys(focus.log || {}).filter((d) => focus.log?.[d]?.length).sort().pop();
  const lastF = lastDay ? { d: lastDay, t: focus.log![lastDay]!.slice(-1)[0].t } : null;
  const orb = startOrbSize(width, height);

  // redraw twice a second while a phase runs; after each draw, end the phase if its time is up
  useTicker(running);
  useEffect(() => { check(); });
  // leaving the tab with nothing running starts over (going to the background is not leaving)
  useEffect(() => {
    if (!visible && isIdle(focus) && focus.mode === 'focus') setTask('');
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => {
    if (!task.trim() || !chosen) return;
    setDesk((d) => { d.what = task.trim(); });
    flow.done();
    begin(chosen);
  };
  const end = () => { stop(); setTask(''); };
  // the nav's play button: start from setup, otherwise pause or resume
  useEffect(() => { if (ask && visible) (state === 'setup' ? flow.open() : toggle()); }, [ask]); // eslint-disable-line react-hooks/exhaustive-deps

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
    <View style={styles.screen}>
      {state === 'setup' ? (
        <StartStage
          size={orb}
          bottom={bottom}
          object={<StartOrb size={orb} flip={flow.flip} title={content.fab.startFocus} sub={W_TAP} onPress={flow.open} stops={TOMATO} />}
          below={
            <>
              <StageRow>
                {([['cards', 'doc', F.toolCards, '#60A5FA'], ['sessions', 'cal', F.sessions, RED], ['notes', 'edit', F.toolNotes, '#FBBF24']] as const).map(([k, ic, t, c]) => (
                  <Press key={k} to={0.95} onPress={() => setSheet(k)} style={styles.chip} accessibilityLabel={t}>
                    <Icon name={ic} size={16} color={c} />
                    <Txt size={13} font="semibold">{t}</Txt>
                  </Press>
                ))}
              </StageRow>
              <LastLine text={lastF ? content.lastLine.focus(lastF.t || F.untitled, shortDate(lastF.d)) : content.lastLine.noFocus} />
            </>
          }
        />
      ) : (
        <StartStage
          size={orb}
          bottom={bottom}
          object={
            <PomodoroBox size={orb - 64} running={running} isBreak={isBreak} frac={left / total} secs={(total - left) % 60}>
              {isBreak ? <Txt size={12} font="semibold" spacing={0.12} color="#6EE7B7">{(focus.mode === 'short' ? F.short : F.long).toUpperCase()}</Txt> : <TomatoIcon size={20} color={RED} />}
              <Txt size={44} font="display" color="#FFFFFF">{fmt(left)}</Txt>
              <Txt size={13} font="medium" color={colors.muted} center numberOfLines={2}>{isBreak ? F.breathe : (desk.what || '').trim() || F.untitled}</Txt>
            </PomodoroBox>
          }
          below={
            <>
              <Controls running={running} onStop={end} onToggle={toggle} stops={isBreak ? GRAD_BREAK : TOMATO} extra={{ label: F.skip, icon: 'skip', onPress: skip }} labels={{ stop: F.stop, pause: F.pause, resume: F.resume }} />
              <StageRow>
                {([['cards', 'doc', F.toolCards, '#60A5FA'], ['sessions', 'cal', F.sessions, RED], ['notes', 'edit', F.toolNotes, '#FBBF24']] as const).map(([k, ic, t, c]) => (
                  <Press key={k} to={0.95} onPress={() => setSheet(k)} style={styles.chip} accessibilityLabel={t}>
                    <Icon name={ic} size={16} color={c} />
                    <Txt size={13} font="semibold">{t}</Txt>
                  </Press>
                ))}
              </StageRow>
            </>
          }
        />
      )}

      {flow.shown ? (
        <StartPanel flip={flow.flip} onClose={flow.close} eyebrow={content.fab.startFocus} title={F.askTask}>
          <FormCard>
            <Field label={F.taskLabel}>
              <LineInput value={task} onChange={setTask} placeholder={F.taskPh} color={RED} label={F.askTask} />
            </Field>
            <Field label={content.form.duration}>
              <TimeChoice mins={mins} custom={custom} onMins={setMins} onCustom={setCustom} on="#EF4444" onText="#FFFFFF" customLabel={F.custom} customPh={F.customPh} free={pro ? undefined : 5} onLocked={(id) => openPro(F.proWhy(id))} />
            </Field>
            <BigButton label={F.start} onPress={start} stops={TOMATO} disabled={!task.trim() || !chosen} />
          </FormCard>
        </StartPanel>
      ) : null}
      {visible && focus.ask ? (
        <Sheet onClose={noBreak} footer={<Btn label={F.skipBreak} kind="text" onPress={noBreak} />}>
          <View style={styles.doneHead}>
            <View style={styles.doneIc}><Grad radius={26} stops={TOMATO} /><Icon name="check" size={24} color="#FFFFFF" width={3} /></View>
            <Txt size={22} font="head" center>{F.doneTitle}</Txt>
            <Txt size={14} color={colors.muted} center>{F.doneText}</Txt>
          </View>
          <View style={styles.brk}>
            {(['short', 'long'] as const).map((m) => (
              <Press key={m} onPress={() => startBreak(m)} style={styles.brkBtn} accessibilityLabel={m === 'short' ? F.shortBtn : F.longBtn}>
                <Txt size={16} font="semibold">{m === 'short' ? F.shortBtn : F.longBtn}</Txt>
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
                  <Txt size={12} font="semibold" spacing={0.08} color={d === todayKey ? RED : colors.muted}>{(d === todayKey ? F.today : niceDate(d)).toUpperCase()}</Txt>
                  <Txt size={12} font="semibold" color={colors.muted}>{F.minN(tot)}</Txt>
                </View>
                {byTask.map((g) => (
                  <View key={g.t} style={styles.sRow}>
                    <Txt size={14} font="semibold" numberOfLines={1} style={styles.sTask}>{g.t}</Txt>
                    <View style={styles.badges}>
                      {g.mins.slice(-4).map((m, i) => <View key={i} style={styles.badge}><Txt size={12} font="semibold" color="#FECACA">{F.minN(m)}</Txt></View>)}
                    </View>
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  device: { alignSelf: 'center', alignItems: 'center', paddingTop: 28 },
  slabWrap: { position: 'absolute', top: 4, alignSelf: 'center' },
  slab: { width: 96, height: 40, borderTopLeftRadius: 18, borderTopRightRadius: 18, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, overflow: 'hidden' },
  body: { padding: 18, borderRadius: 48, backgroundColor: '#141417', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  face: { alignItems: 'center', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 13, borderRadius: 99, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  doneHead: { alignItems: 'center', gap: 8, paddingTop: 6 },
  doneIc: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  brk: { flexDirection: 'row', gap: 10 },
  brkBtn: { flex: 1, gap: 2, paddingVertical: 16, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(60,199,154,0.35)', backgroundColor: 'rgba(60,199,154,0.1)' },
  sessions: { gap: 18 },
  day: { gap: 10 },
  dayHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 2 },
  sTask: { flex: 1 },
  badges: { flexDirection: 'row', gap: 6 },
  badge: { paddingHorizontal: 10, height: 28, borderRadius: 99, justifyContent: 'center', backgroundColor: 'rgba(239,68,68,0.14)' },
});
