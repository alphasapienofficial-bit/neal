// Meditate: a quiet timer. Pick a length and press Start; the ring then counts down, and while it runs you can pause,
// add a minute or end. A session of a minute or more is saved to the calm log.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { MeditateIcon } from '../components/MeditateIcon';
import { HomeHero, streak } from '../components/HomeHero';
import { LastLine, StartOrb, StartPanel, StartStage, startOrbSize, useStartFlow } from '../components/StartFlow';
import { BigButton, Controls, Field, FormCard, useCountdown } from '../components/TimerKit';
import { chosenMins, TimeChoice } from '../components/TimeChoice';
import { Txt } from '../components/Txt';
import { Press } from '../components/Press';
import { content } from '../constants/content';
import { ACCENT as SECTION, colors } from '../constants/theme';
import { calmStreak, lastCalm, useSaveCalm } from '../helpers/calm';
import { addDays, fmtClock, shortDate, today, weekKeys } from '../helpers/dates';
import { useStore } from '../store';
import { Tab } from '../constants/types';

// the tabs under the orb, shared by Workout, Meditate and Breathe
export const CALM_TABS: { id: Tab; label: string }[] = [{ id: 'workout', label: content.calmTabs.workout }, { id: 'meditate', label: content.calmTabs.meditate }, { id: 'breathe', label: content.calmTabs.breathe }];

// Small Workout / Meditate / Breathe switch under the orb, text only; the open one is white.
export function CalmTabs({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  return (
    <View style={styles.ctabs}>
      {CALM_TABS.map((t) => {
        const on = t.id === tab;
        return (
          <Press key={t.id} onPress={() => onTab(t.id)} to={0.95} style={[styles.ctab, on && styles.ctabOn]} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.label}>
            <Txt size={12.5} font="semibold" color={on ? '#000000' : colors.muted}>{t.label}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

const T = content.meditate;
export const INDIGO = ['#C7D2FE', '#818CF8', '#6366F1'] as const;
export const ON_INDIGO = '#0B0B2E';
const ACCENT = SECTION.meditate;

export function MeditateScreen({ play, bottom, visible, onTab }: { play: number; bottom: number; visible: boolean; onTab: (t: Tab) => void }) {
  const { calm, pro, openPro } = useStore();
  const save = useSaveCalm('meditate');
  const timer = useCountdown(save);
  const [mins, setMins] = useState(10);
  const [custom, setCustom] = useState<string | null>(null);
  // Free: 5 minutes only; 10, 25 and your own length are Pro
  useEffect(() => { if (!pro) { setMins(5); setCustom(null); } }, [pro]);
  const chosen = chosenMins(mins, custom, 180);
  const { width, height } = useWindowDimensions();

  const flow = useStartFlow();
  // when a session ends (stopped or finished), flip the orb back in
  const wasOn = useRef(false);
  useEffect(() => { if (wasOn.current && !timer.started) flow.flipIn(); wasOn.current = timer.started; }, [timer.started]); // eslint-disable-line react-hooks/exhaustive-deps
  const last = lastCalm(calm, 'meditate');
  const heroD = (() => {
    const k = today(), mins = (d: string) => Math.max(0, (calm[d]?.min || 0) - (calm[d]?.b || 0)), wk = weekKeys(k);
    return { today: Math.round(mins(k)), week: Math.round(wk.reduce((a, d) => a + mins(d), 0)), days: wk.filter((d) => mins(d) > 0).length, streak: streak((d) => mins(d) > 0, k, addDays) };
  })();
  const orbSize = startOrbSize(width, height);
  const start = () => { if (chosen) { flow.done(); timer.start(chosen * 60); } };
  const toggle = () => (timer.running ? timer.pause() : timer.resume());
  // the nav's play button
  useEffect(() => { if (play) (timer.started ? toggle() : flow.open()); }, [play]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={styles.screen}>
      {timer.started ? (
        <StartStage
          size={orbSize}
          bottom={bottom}
          object={
            <MeditateGlow size={orbSize} frac={timer.remain / timer.total} running={timer.running} time={fmtClock(timer.remain)} note={timer.running ? '' : T.paused} />
          }
          below={
            <Controls
              running={timer.running}
              onStop={timer.stop}
              onToggle={toggle}
              stops={INDIGO}
              text={ON_INDIGO}
              extra={{ label: T.plusMin, caption: '+1', onPress: timer.addMinute }}
              labels={{ stop: T.end, pause: T.pause, resume: T.resume }}
            />
          }
        />
      ) : (
        <StartStage
          size={orbSize}
          bottom={bottom}
          top={<HomeHero accent={SECTION.meditate} id="mHero" title={content.heroT.calm} value={heroD.today} unit="min" goal={10} stats={[{ label: content.heroT.week, value: `${heroD.week} min` }, { label: content.heroT.daysWk, value: `${heroD.days}/7` }, { label: content.heroT.streak, value: content.heroT.days(heroD.streak) }]} />}
          object={<StartOrb size={orbSize} flip={flow.flip} title={content.fab.startMeditate} onPress={flow.open} accent={SECTION.meditate} id="mOrb" />}
          below={
            <>
              <CalmTabs tab="meditate" onTab={onTab} />
              <LastLine text={last ? content.lastLine.meditate(last.m, shortDate(last.d)) : content.lastLine.noMeditate} />
            </>
          }
        />
      )}
      {flow.shown ? (
        <StartPanel flip={flow.flip} onClose={flow.close} eyebrow={content.fab.startMeditate} title={T.askSit}>
          <FormCard>
            <Field label={content.form.duration} hint={T.statLine(calm[today()]?.min || 0, calmStreak(calm))}>
              <TimeChoice mins={mins} custom={custom} onMins={setMins} onCustom={setCustom} on={ACCENT} onText={ON_INDIGO} customLabel={T.custom} customPh={T.customPh} free={pro ? undefined : 5} onLocked={(id) => openPro(T.proWhy(id, 'meditation'))} />
            </Field>
            <BigButton label={T.start} onPress={start} stops={INDIGO} text={ON_INDIGO} disabled={!chosen} />
          </FormCard>
        </StartPanel>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  ctabs: { flexDirection: 'row', alignSelf: 'center', gap: 2, padding: 3, borderRadius: 99, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  ctab: { height: 30, paddingHorizontal: 16, borderRadius: 99, justifyContent: 'center' },
  ctabOn: { backgroundColor: '#FFFFFF' },
  wave: { position: 'absolute', borderWidth: 1.5, borderColor: 'rgba(165,180,252,0.7)' },
  aura: { position: 'absolute', backgroundColor: 'rgba(99,102,241,0.16)', boxShadow: '0px 0px 60px 20px rgba(99,102,241,0.35)' },
  screen: { flex: 1 },
});

// The running timer: the meditation figure, glowing softly in indigo. It breathes slowly (about 4 s in and
// 4 s out), rising a little as it breathes in, while rings of light ripple out behind it. A thin ring around
// it empties as time runs down. Now and then a short guiding line fades in above it. All of it rests when paused.
const GUIDE = ['Breathe in slowly', 'Let your shoulders soften', 'Breathe out, all the way', 'Notice this moment', 'Relax your jaw', 'Feel the ground under you'];
export function MeditateGlow({ size, frac, running, time, note }: { size: number; frac: number; running: boolean; time: string; note: string }) {
  const box = Math.round(Math.max(140, size - 96)), ringR = box / 2 - 3, c = 2 * Math.PI * ringR, fig = Math.round(box * 0.42);
  const b = useRef(new Animated.Value(0)).current, g = useRef(new Animated.Value(0)).current;
  const waves = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];
  const [line, setLine] = useState(0);
  useEffect(() => {
    if (!running) { g.setValue(0); return; }
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(b, { toValue: 1, duration: 4000, easing: ease, useNativeDriver: true }),
      Animated.timing(b, { toValue: 0, duration: 4000, easing: ease, useNativeDriver: true }),
    ]));
    loop.start();
    // three ripples, a third of a cycle apart
    const rip = waves.map((w, i) => Animated.loop(Animated.sequence([
      Animated.delay(i * 2000),
      Animated.timing(w, { toValue: 1, duration: 6000, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(w, { toValue: 0, duration: 0, useNativeDriver: true }),
    ])));
    rip.forEach((x) => x.start());
    let n = 0, alive = true;
    const show = () => {
      if (!alive) return;
      setLine(n++ % GUIDE.length);
      Animated.sequence([
        Animated.timing(g, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.delay(3500),
        Animated.timing(g, { toValue: 0, duration: 900, useNativeDriver: true }),
        Animated.delay(5000),
      ]).start(({ finished }) => { if (finished) t = setTimeout(show, 50); });
    };
    let t = setTimeout(show, 1200);
    return () => { alive = false; clearTimeout(t); loop.stop(); rip.forEach((x) => x.stop()); g.stopAnimation(); };
  }, [running, b, g]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={{ width: '100%', height: size, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      {/* a guiding line now and then (or "Paused") */}
      <View style={{ height: 20, justifyContent: 'center' }}>
        {note ? <Txt size={14} font="medium" color={colors.muted} center>{note}</Txt> : (
          <Animated.View pointerEvents="none" style={{ opacity: g, transform: [{ translateY: g.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}>
            <Txt size={15} font="medium" color="rgba(199,210,254,0.9)" center numberOfLines={1}>{GUIDE[line]}</Txt>
          </Animated.View>
        )}
      </View>
      <View style={{ width: box, height: box, alignItems: 'center', justifyContent: 'center' }}>
        {/* rippling rings of light */}
        {waves.map((w, i) => (
          <Animated.View key={i} pointerEvents="none" style={[styles.wave, { width: box * 0.5, height: box * 0.5, borderRadius: box * 0.25, opacity: w.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.5, 0] }), transform: [{ scale: w.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.9] }) }] }]} />
        ))}
        {/* a soft indigo glow that swells with each breath */}
        <Animated.View pointerEvents="none" style={[styles.aura, { width: box * 0.62, height: box * 0.62, borderRadius: box * 0.31, opacity: b.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0.9] }), transform: [{ scale: b.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.08] }) }] }]} />
        {/* time left: a thin ring that empties */}
        <Svg pointerEvents="none" width={box} height={box} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="medRing" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#C7D2FE" />
              <Stop offset="1" stopColor="#6366F1" />
            </LinearGradient>
          </Defs>
          <Circle cx={box / 2} cy={box / 2} r={ringR} stroke="rgba(255,255,255,0.08)" strokeWidth={3} fill="none" />
          <Circle cx={box / 2} cy={box / 2} r={ringR} stroke="url(#medRing)" strokeWidth={3} fill="none" strokeLinecap="round"
            strokeDasharray={`${c * Math.max(0, Math.min(1, frac))} ${c}`} transform={`rotate(-90 ${box / 2} ${box / 2})`} />
        </Svg>
        {/* the figure, breathing and rising slightly */}
        <Animated.View style={{ transform: [{ translateY: b.interpolate({ inputRange: [0, 1], outputRange: [3, -5] }) }, { scale: b.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }] }}>
          <MeditateIcon size={fig} color="#E0E7FF" />
        </Animated.View>
      </View>
      <Txt size={38} font="display" color="#FFFFFF" lh={1.15}>{time}</Txt>
    </View>
  );
}
