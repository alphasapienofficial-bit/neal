// Breathe (in blue): pick a rhythm and a length and press Start; then an orb grows as you breathe in and
// shrinks as you breathe out. A session of a minute or more is saved to the calm log.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import { CalmTabs } from './Meditate';
import { HomeHero, streak } from '../components/HomeHero';
import { LastLine, StartOrb, StartPanel, StartStage, startOrbSize, useStartFlow } from '../components/StartFlow';
import { Grad } from '../components/Grad';
import { Tab } from '../constants/types';
import { BigButton, Controls, Field, FormCard, Pills, useCountdown } from '../components/TimerKit';
import { chosenMins, TimeChoice } from '../components/TimeChoice';
import { Txt } from '../components/Txt';
import { content } from '../constants/content';
import { ACCENT as SECTION, colors } from '../constants/theme';
import { lastCalm, useSaveCalm } from '../helpers/calm';
import { addDays, fmtClock, shortDate, today, weekKeys } from '../helpers/dates';
import { useStore } from '../store';

const T = content.meditate;
const BLUE = ['#BFDBFE', '#60A5FA', '#2563EB'] as const;
const ON_BLUE = '#0A1A3F';
const ACCENT = SECTION.breathe;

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

export function BreatheScreen({ play, bottom, visible, onTab }: { play: number; bottom: number; visible: boolean; onTab: (t: Tab) => void }) {
  const { calm, pro, openPro } = useStore();
  const save = useSaveCalm('breathe');
  const timer = useCountdown(save);
  const [rhythm, setRhythm] = useState<Rhythm>('calm');
  const [mins, setMins] = useState(5);
  const [custom, setCustom] = useState<string | null>(null);
  // Free: 5 minutes only; 10, 25 and your own length are Pro
  useEffect(() => { if (!pro) { setMins(5); setCustom(null); } }, [pro]);
  const chosen = chosenMins(mins, custom, 120);
  const { width, height } = useWindowDimensions();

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
  // when a session ends (stopped or finished), flip the orb back in
  const wasOn = useRef(false);
  useEffect(() => { if (wasOn.current && !timer.started) flow.flipIn(); wasOn.current = timer.started; }, [timer.started]); // eslint-disable-line react-hooks/exhaustive-deps
  const lastB = lastCalm(calm, 'breathe');
  const heroD = (() => {
    const k = today(), mins = (d: string) => (calm[d]?.b || 0), wk = weekKeys(k);
    return { today: Math.round(mins(k)), week: Math.round(wk.reduce((a, d) => a + mins(d), 0)), days: wk.filter((d) => mins(d) > 0).length, streak: streak((d) => mins(d) > 0, k, addDays) };
  })();
  const orbSize = startOrbSize(width, height);
  const start = () => { if (chosen) { flow.done(); scale.setValue(0); timer.start(chosen * 60); } };
  const toggle = () => (timer.running ? timer.pause() : timer.resume());
  // the nav's play button
  useEffect(() => { if (play) (timer.started ? toggle() : flow.open()); }, [play]); // eslint-disable-line react-hooks/exhaustive-deps

  const orb = scale.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] });
  return (
    <View style={styles.screen}>
      {timer.started ? (
        <StartStage
          size={orbSize}
          bottom={bottom}
          object={
            // a calm blue disc that grows on the breath in and shrinks on the breath out, inside a thin ring
            <View style={{ width: orbSize, height: orbSize, alignItems: 'center', justifyContent: 'center' }}>
              <View style={[styles.ring, { width: orbSize, height: orbSize, borderRadius: orbSize / 2 }]} />
              <Animated.View style={[styles.disc, { width: orbSize - 16, height: orbSize - 16, borderRadius: (orbSize - 16) / 2, transform: [{ scale: orb }] }]}>
                <Grad radius={(orbSize - 16) / 2} stops={BLUE} x1={0.2} y1={0} x2={0.8} y2={1} />
              </Animated.View>
              <View style={styles.mid} pointerEvents="none">
                <Txt size={22} font="head" color="#FFFFFF" center>{timer.running ? PHASE[ph.i] : T.paused}</Txt>
                {timer.running ? <Txt size={17} font="semibold" color="rgba(255,255,255,0.9)">{String(ph.left)}</Txt> : null}
              </View>
            </View>
          }
          below={
            <>
              <Txt size={28} font="display" center>{fmtClock(timer.remain)}</Txt>
              <Controls running={timer.running} onStop={timer.stop} onToggle={toggle} stops={BLUE} text={ON_BLUE} labels={{ stop: T.end, pause: T.pause, resume: T.resume }} />
            </>
          }
        />
      ) : (
        <StartStage
          size={orbSize}
          bottom={bottom}
          top={<HomeHero accent={SECTION.breathe} id="bHero" title={content.heroT.breath} value={heroD.today} unit="min" goal={5} stats={[{ label: content.heroT.week, value: `${heroD.week} min` }, { label: content.heroT.daysWk, value: `${heroD.days}/7` }, { label: content.heroT.streak, value: content.heroT.days(heroD.streak) }]} />}
          object={<StartOrb size={orbSize} flip={flow.flip} title={content.fab.startBreathe} onPress={flow.open} accent={SECTION.breathe} id="bOrb" />}
          below={
            <>
              <CalmTabs tab="breathe" onTab={onTab} />
              <LastLine text={lastB ? content.lastLine.breathe(lastB.m, shortDate(lastB.d)) : content.lastLine.noBreathe} />
            </>
          }
        />
      )}
      {flow.shown ? (
        <StartPanel flip={flow.flip} onClose={flow.close} eyebrow={content.fab.startBreathe} title={T.askBreath}>
          <FormCard>
            <Field label={content.form.rhythm} hint={T.patternDesc[rhythm]}>
              <Pills items={(Object.keys(RHYTHMS) as Rhythm[]).map((id) => ({ id, label: T.patterns[id] }))} value={rhythm} onChange={setRhythm} on={ACCENT} onText={ON_BLUE} />
            </Field>
            <Field label={content.form.duration}>
              <TimeChoice mins={mins} custom={custom} onMins={setMins} onCustom={setCustom} on={ACCENT} onText={ON_BLUE} customLabel={T.custom} customPh={T.customPh} free={pro ? undefined : 5} onLocked={(id) => openPro(T.proWhy(id, 'breath work'))} />
            </Field>
            <BigButton label={T.start} onPress={start} stops={BLUE} text={ON_BLUE} disabled={!chosen} />
          </FormCard>
        </StartPanel>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  ring: { position: 'absolute', borderWidth: 1.5, borderColor: 'rgba(96,165,250,0.35)' },
  disc: { overflow: 'hidden', boxShadow: '0px 0px 50px 6px rgba(59,130,246,0.35)' },
  mid: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 2 },
});
