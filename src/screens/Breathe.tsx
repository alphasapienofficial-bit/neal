// Breathe (in blue): pick a rhythm and a length and press Start; then an orb grows as you breathe in and
// shrinks as you breathe out. A session of a minute or more is saved to the calm log.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { StartOrb, StartPanel, useStartFlow } from '../components/StartFlow';
import { BigButton, Controls, Field, FormCard, Pills, useCountdown } from '../components/TimerKit';
import { chosenMins, TimeChoice } from '../components/TimeChoice';
import { Txt } from '../components/Txt';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { useSaveCalm } from '../helpers/calm';
import { fmtClock } from '../helpers/dates';

const T = content.meditate;
const BLUE = ['#BFDBFE', '#60A5FA', '#2563EB'] as const;
const ON_BLUE = '#0A1A3F';
const ACCENT = '#60A5FA';

// Seconds of each phase: in, hold, out, hold.
type Rhythm = 'calm' | 'box' | 'relax';
const RHYTHMS: Record<Rhythm, [number, number, number, number]> = { calm: [4, 0, 6, 0], box: [4, 4, 4, 4], relax: [4, 7, 8, 0] };
const PHASE = [T.breatheIn, T.hold, T.breatheOut, T.hold];

// Which phase we are in after `t` seconds, and how many seconds of it are left.
function phaseAt(t: number, p: number[]) {
  let x = t % p.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 4; i++) {
    if (x < p[i]) return { i, left: p[i] - x };
    x -= p[i];
  }
  return { i: 0, left: p[0] };
}

export function BreatheScreen({ play, bottom }: { play: number; bottom: number }) {
  const save = useSaveCalm('breathe');
  const timer = useCountdown(save);
  const [rhythm, setRhythm] = useState<Rhythm>('calm');
  const [mins, setMins] = useState(5);
  const [custom, setCustom] = useState<string | null>(null);
  const chosen = chosenMins(mins, custom, 120);
  const { height } = useWindowDimensions();
  const size = Math.min(250, Math.round(height * 0.32));

  // seconds breathed so far, and the phase that puts us in
  const t = timer.started ? timer.total - timer.remain : 0;
  const ph = phaseAt(t, RHYTHMS[rhythm]);

  // The orb: grows over a breath in, shrinks over a breath out, waits on a hold.
  const scale = useRef(new Animated.Value(0)).current;
  const last = useRef(-1);
  useEffect(() => {
    if (!timer.running) { last.current = -1; scale.stopAnimation(); if (!timer.started) Animated.timing(scale, { toValue: 0, duration: 500, useNativeDriver: true }).start(); return; }
    if (ph.i === last.current) return;
    last.current = ph.i;
    if (t > 0) Vibration.vibrate(15);
    if (ph.i === 0 || ph.i === 2) Animated.timing(scale, { toValue: ph.i === 0 ? 1 : 0, duration: ph.left * 1000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }).start();
  });

  const flow = useStartFlow();
  const orbSize = Math.min(300, Math.round(height * 0.4));
  const start = () => { if (chosen) { flow.done(); scale.setValue(0); timer.start(chosen * 60); } };
  const toggle = () => (timer.running ? timer.pause() : timer.resume());
  // the nav's play button
  useEffect(() => { if (play) (timer.started ? toggle() : flow.open()); }, [play]); // eslint-disable-line react-hooks/exhaustive-deps

  const orb = scale.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });
  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.screen, { paddingBottom: bottom }]}>
      {timer.started ? (
        <>
          <View style={[styles.stage, { height: size }]}>
            <Animated.View style={{ transform: [{ scale: orb }] }}>
              <Svg width={size} height={size}>
                <Defs>
                  <RadialGradient id="breatheOrb" cx="40%" cy="35%" r="70%">
                    <Stop offset="0" stopColor="#EFF6FF" />
                    <Stop offset="0.45" stopColor="#60A5FA" />
                    <Stop offset="1" stopColor="#1E3A8A" />
                  </RadialGradient>
                </Defs>
                <Circle cx={size / 2} cy={size / 2} r={size / 2 - 2} fill="url(#breatheOrb)" />
              </Svg>
            </Animated.View>
            <View style={styles.mid} pointerEvents="none">
              <Txt size={22} font="head" color="#FFFFFF" center>{timer.running ? PHASE[ph.i] : T.paused}</Txt>
              {timer.running ? <Txt size={17} font="semibold" color="rgba(255,255,255,0.85)">{String(ph.left)}</Txt> : null}
            </View>
          </View>

          <Txt size={40} font="display" center>{fmtClock(timer.remain)}</Txt>
          <Controls running={timer.running} onStop={timer.stop} onToggle={toggle} stops={BLUE} text={ON_BLUE} labels={{ stop: T.end, pause: T.pause, resume: T.resume }} />
        </>
      ) : (
        <StartOrb size={orbSize} flip={flow.flip} title={content.fab.startBreathe} sub={content.workout.tap} onPress={flow.open} stops={BLUE} />
      )}
      {flow.shown ? (
        <StartPanel flip={flow.flip} onClose={flow.close} eyebrow={content.fab.startBreathe} title={T.askBreath}>
          <FormCard>
            <Field label={content.form.rhythm} hint={T.patternDesc[rhythm]}>
              <Pills items={(Object.keys(RHYTHMS) as Rhythm[]).map((id) => ({ id, label: T.patterns[id] }))} value={rhythm} onChange={setRhythm} on={ACCENT} onText={ON_BLUE} />
            </Field>
            <Field label={content.form.duration}>
              <TimeChoice mins={mins} custom={custom} onMins={setMins} onCustom={setCustom} on={ACCENT} onText={ON_BLUE} customLabel={T.custom} customPh={T.customPh} />
            </Field>
            <BigButton label={T.start} onPress={start} stops={BLUE} text={ON_BLUE} disabled={!chosen} />
          </FormCard>
        </StartPanel>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 20, paddingTop: 6, gap: 22 },
  stage: { alignItems: 'center', justifyContent: 'center' },
  mid: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 2 },
});
