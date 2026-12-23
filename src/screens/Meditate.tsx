// Meditate: a quiet timer. Pick a length and press Start; the ring then counts down, and while it runs you can pause,
// add a minute or end. A session of a minute or more is saved to the calm log.
import React, { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Grad, Shine } from '../components/Grad';
import { MeditateIcon } from '../components/MeditateIcon';
import { LastLine, StartOrb, StartPanel, StartStage, startOrbSize, useStartFlow } from '../components/StartFlow';
import { BigButton, Controls, Field, FormCard, useCountdown } from '../components/TimerKit';
import { chosenMins, TimeChoice } from '../components/TimeChoice';
import { Txt } from '../components/Txt';
import { Press } from '../components/Press';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { calmStreak, lastCalm, useSaveCalm } from '../helpers/calm';
import { fmtClock, shortDate, today } from '../helpers/dates';
import { useStore } from '../store';
import { Tab } from '../constants/types';

// the sliding tabs under the orb, shared with Breathe
export const CALM_TABS: { id: Tab; label: string }[] = [{ id: 'meditate', label: content.calmTabs.meditate }, { id: 'breathe', label: content.calmTabs.breathe }];

// Small Meditate / Breathe switch under the orb, text only; the open one is white.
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
const ACCENT = '#A5B4FC';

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
  const last = lastCalm(calm, 'meditate');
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
            <BreathCapsule size={orbSize} frac={timer.remain / timer.total} running={timer.running}>
              <MeditateIcon size={30} color={ACCENT} />
              <View style={{ gap: 2 }}>
                <Txt size={38} font="display" color="#FFFFFF">{fmtClock(timer.remain)}</Txt>
                <Txt size={12.5} color={colors.muted}>{timer.running ? T.letGo : T.paused}</Txt>
              </View>
            </BreathCapsule>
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
          object={<StartOrb breathe size={orbSize} flip={flow.flip} title={content.fab.startMeditate} sub={content.workout.tap} onPress={flow.open} stops={INDIGO} />}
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
  cap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 26, overflow: 'hidden', boxShadow: '0px 28px 60px -22px rgba(0,0,0,0.95)' },
  capGlow: { position: 'absolute', borderWidth: 1.5, borderColor: 'rgba(165,180,252,0.45)', backgroundColor: 'rgba(99,102,241,0.08)', boxShadow: '0px 0px 46px 6px rgba(99,102,241,0.25)' },
  capTrack: { position: 'absolute', bottom: 16, height: 4, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  screen: { flex: 1 },
});

// The running timer: a wide capsule that breathes slowly (about 4 s in and out) with a soft indigo glow,
// time left inside and a thin bar along the bottom. Now and then a short guiding line fades in above it.
const GUIDE = ['Breathe in slowly', 'Let your shoulders soften', 'Breathe out, all the way', 'Notice this moment', 'Relax your jaw', 'Feel the ground under you'];
function BreathCapsule({ size, frac, running, children }: { size: number; frac: number; running: boolean; children: ReactNode }) {
  const { width } = useWindowDimensions();
  const w = Math.min(width - 40, size * 1.45), h = Math.max(128, Math.round(size * 0.46));
  const b = useRef(new Animated.Value(0)).current, g = useRef(new Animated.Value(0)).current;
  const [line, setLine] = useState(0);
  useEffect(() => {
    if (!running) { g.setValue(0); return; }
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(b, { toValue: 1, duration: 4000, easing: ease, useNativeDriver: true }),
      Animated.timing(b, { toValue: 0, duration: 4000, easing: ease, useNativeDriver: true }),
    ]));
    loop.start();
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
    return () => { alive = false; clearTimeout(t); loop.stop(); g.stopAnimation(); };
  }, [running, b, g]);
  const sx = b.interpolate({ inputRange: [0, 1], outputRange: [1, 1.02] }), sy = b.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] });
  return (
    <View style={{ width: '100%', height: size, alignItems: 'center', justifyContent: 'center', gap: 22 }}>
      <Animated.View pointerEvents="none" style={{ opacity: g, transform: [{ translateY: g.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}>
        <Txt size={15} font="medium" color="rgba(199,210,254,0.9)" center numberOfLines={1}>{GUIDE[line]}</Txt>
      </Animated.View>
      <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View pointerEvents="none" style={[styles.capGlow, { width: w, height: h, borderRadius: h / 2, opacity: b.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.55] }), transform: [{ scaleX: b.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }, { scaleY: b.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }) }] }]} />
        <Animated.View style={[styles.cap, { width: w, height: h, borderRadius: h / 2, transform: [{ scaleX: sx }, { scaleY: sy }] }]}>
          <Grad radius={h / 2} stops={['#2A2A33', '#141418', '#070709', '#000000']} x1={0.1} y1={0} x2={0.9} y2={1} />
          <Shine radius={h / 2} alpha={0.24} />
          <Svg pointerEvents="none" width={w} height={h} style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="capRim" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.85} />
                <Stop offset="0.5" stopColor="#F7F7F7" stopOpacity={0.3} />
                <Stop offset="1" stopColor="#E5E5E5" stopOpacity={0.05} />
              </LinearGradient>
            </Defs>
            <Rect x={1} y={1} width={w - 2} height={h - 2} rx={(h - 2) / 2} stroke="url(#capRim)" strokeWidth={2} fill="none" />
          </Svg>
          {children}
          {/* time left, as a thin bar along the bottom */}
          <View style={[styles.capTrack, { left: h * 0.35, right: h * 0.35 }]}>
            <View style={{ width: `${Math.max(0, Math.min(1, frac)) * 100}%`, height: '100%', borderRadius: 99, overflow: 'hidden' }}><Grad radius={99} stops={INDIGO} x2={1} y2={0} /></View>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}
