// Meditate has two tabs. Meditate: a quiet timer with a glowing ring, lengths to pick, and your minutes,
// streak and week. Breathe: an orb that grows as you breathe in and shrinks as you breathe out.
// A finished (or ended) session of at least a minute is saved to the same log.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Vibration, View } from 'react-native';
import { Flower2, Wind } from 'lucide-react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Stop } from 'react-native-svg';
import { Grad, Shine } from '../components/Grad';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Question } from '../components/Question';
import { chosenMins, TimeChoice } from '../components/TimeChoice';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Obsidian } from '../components/Obsidian';
import { Label, Txt } from '../components/Txt';
import { Btn, Chip } from '../components/ui';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { CalmLog } from '../constants/types';
import { addDays, fmtClock, parse, today, WEEK, weekKeys } from '../helpers/dates';
import { useStore } from '../store';

const T = content.meditate;
const INDIGO = '#818CF8';
// in, hold, out, hold (seconds)
const PATTERNS: Record<string, [number, number, number, number]> = { calm: [4, 0, 6, 0], box: [4, 4, 4, 4], relax: [4, 7, 8, 0] };
const PHASE = [T.breatheIn, T.hold, T.breatheOut, T.hold];

function phaseAt(t: number, p: number[]) {
  const cycle = p.reduce((a, b) => a + b, 0);
  let x = t % cycle;
  for (let i = 0; i < 4; i++) {
    if (x < p[i]) return { i, left: p[i] - x };
    x -= p[i];
  }
  return { i: 0, left: p[0] };
}

export function calmStreak(calm: CalmLog) {
  let k = calm[today()]?.min ? today() : addDays(today(), -1), n = 0;
  while (n < 3650 && calm[k]?.min) { n++; k = addDays(k, -1); }
  return n;
}

export function BreatheScreen({ play, bottom, visible = true }: { play: number; bottom: number; visible?: boolean }) {
  const { calm, setCalm, toast } = useStore();
  const [pat, setPat] = useState('calm');
  const [mins, setMins] = useState(5);
  const [custom, setCustom] = useState<string | null>(null);
  const len = chosenMins(mins, custom, 120) || mins;
  const [state, setState] = useState<'idle' | 'run' | 'pause'>('idle');
  const [step, setStep] = useState<'pattern' | 'len' | 'ready'>('pattern'); // questions, then the orb
  const [t, setT] = useState(0); // seconds breathed this session
  const scale = useRef(new Animated.Value(0)).current; // 0 small … 1 full
  const p = PATTERNS[pat];
  const ph = phaseAt(t, p);
  const total = len * 60;

  // Moves the orb for the phase we are in, over the seconds left in it.
  const animate = (i: number, secs: number) => {
    scale.stopAnimation();
    if (i === 0) Animated.timing(scale, { toValue: 1, duration: secs * 1000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }).start();
    else if (i === 2) Animated.timing(scale, { toValue: 0, duration: secs * 1000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }).start();
  };

  const save = (secs: number) => {
    const min = Math.floor(secs / 60);
    if (min < 1) return;
    setCalm((c) => { const k = today(); c[k] = { min: (c[k]?.min || 0) + min, n: (c[k]?.n || 0) + 1 }; });
    toast(T.saved(min));
  };
  const stop = (secs: number) => {
    setState('idle');
    setStep('pattern');
    setT(0);
    scale.stopAnimation();
    Animated.timing(scale, { toValue: 0, duration: 600, useNativeDriver: true }).start();
    save(secs);
  };

  // one tick a second while running
  useEffect(() => {
    if (state !== 'run') return;
    const id = setInterval(() => setT((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [state]);
  useEffect(() => {
    if (state !== 'run') return;
    if (t >= total) { Vibration.vibrate([0, 200, 120, 200]); stop(total); return; }
    const now = phaseAt(t, p);
    const was = t ? phaseAt(t - 1, p) : null;
    if (!was || was.i !== now.i) { animate(now.i, now.left); if (t) Vibration.vibrate(18); }
  }, [t, state]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => { setT(0); scale.setValue(0); setState('run'); };
  const pause = () => { scale.stopAnimation(); setState('pause'); };
  const resume = () => { animate(ph.i, ph.left); setState('run'); };
  // the nav's play button starts, pauses or resumes
  useEffect(() => { if (!play) return; if (state === 'idle') start(); else if (state === 'run') pause(); else resume(); }, [play]); // eslint-disable-line react-hooks/exhaustive-deps

  const k = today(), wk = weekKeys();
  const todayMin = calm[k]?.min || 0;
  const weekMin = wk.reduce((a, d) => a + (calm[d]?.min || 0), 0);
  const weekN = wk.reduce((a, d) => a + (calm[d]?.n || 0), 0);
  const streak = calmStreak(calm);
  const orbScale = scale.interpolate({ inputRange: [0, 1], outputRange: [0.62, 1] });
  const haloScale = scale.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.18] });

  return (
    <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.wrap, styles.centre, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
      {state === 'idle' && step === 'pattern' ? (
        <Question key="p" show={visible} step={1} steps={2} label={T.askBreath} color="#A5B4FC" canNext onNext={() => setStep('len')} nextLabel={T.next} stops={INDIGO_G} onText="#0B0B2E">
          <View style={{ gap: 10 }}>
            {Object.keys(PATTERNS).map((x) => {
              const on = pat === x;
              return (
                <Press key={x} to={0.97} onPress={() => setPat(x)} style={[styles.opt, on && styles.optOn]} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={T.patterns[x]}>
                  <View style={[styles.radio, on && styles.radioOn]}>{on ? <View style={styles.radioDot} /> : null}</View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt size={16} font="bold" color={colors.fg}>{T.patterns[x]}</Txt>
                    <Txt size={13} color={on ? '#C7D2FE' : colors.muted}>{T.patternDesc[x]}</Txt>
                  </View>
                </Press>
              );
            })}
          </View>
        </Question>
      ) : state === 'idle' && step === 'len' ? (
        <Question key="l" show={visible} step={2} steps={2} onBack={() => setStep('pattern')} hint={T.patterns[pat]} label={T.forHowLong} color="#A5B4FC" canNext={!!chosenMins(mins, custom, 120)} onNext={() => setStep('ready')} nextLabel={T.next} stops={INDIGO_G} onText="#0B0B2E">
          <TimeChoice mins={mins} custom={custom} onMins={setMins} onCustom={setCustom} on="#A5B4FC" onBorder="#C7D2FE" onText="#0B0B2E" customLabel={T.custom} customPh={T.customPh} />
        </Question>
      ) : (
        <FadeIn k="run">
          <View style={styles.stage}>
            <Ripples on={state === 'run'} />
            <Animated.View style={[styles.halo, { opacity: scale.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.6] }), transform: [{ scale: haloScale }] }]} />
            <Animated.View style={{ transform: [{ scale: orbScale }] }}>
              <Svg width={240} height={240}>
                <Defs>
                  <RadialGradient id="orb" cx="40%" cy="35%" r="70%">
                    <Stop offset="0" stopColor="#E0E7FF" />
                    <Stop offset="0.45" stopColor="#818CF8" />
                    <Stop offset="1" stopColor="#312E81" />
                  </RadialGradient>
                </Defs>
                <Circle cx={120} cy={120} r={118} fill="url(#orb)" />
                <Circle cx={120} cy={120} r={117} stroke="rgba(255,255,255,0.35)" strokeWidth={1.2} fill="none" />
              </Svg>
            </Animated.View>
            <View style={styles.mid} pointerEvents="none">
              <Txt size={22} font="head" color="#FFFFFF" center>{state === 'idle' ? T.patterns[pat] : state === 'pause' ? T.paused : PHASE[ph.i]}</Txt>
              {state !== 'idle' ? <Txt size={15} font="semibold" color="rgba(255,255,255,0.8)" center>{String(Math.ceil(ph.left))}</Txt> : null}
            </View>
          </View>

          <Txt size={34} font="display" center>{fmtClock(Math.max(0, total - t))}</Txt>
          {state === 'idle' ? (
            <Press onPress={start} buzz to={0.94} style={styles.go} accessibilityLabel={T.start}>
              <Grad radius={99} stops={INDIGO_G} />
              <Shine radius={99} alpha={0.4} />
              <Icon name="play" size={18} color="#0B0B2E" />
              <Txt size={16} font="bold" color="#0B0B2E">{T.start}</Txt>
            </Press>
          ) : (
          <View style={styles.ctl}>
            <Press onPress={() => stop(t)} style={styles.small} accessibilityLabel={T.end}><Icon name="stop" size={18} /></Press>
            <Press onPress={state === 'run' ? pause : resume} buzz to={0.92} style={styles.bigBtn} accessibilityLabel={state === 'run' ? T.pause : T.resume}>
              <Grad radius={38} stops={['#C7D2FE', '#818CF8', '#6366F1']} />
              <Shine radius={38} alpha={0.4} />
              <Icon name={state === 'run' ? 'pause' : 'play'} size={28} color="#0B0B2E" />
            </Press>
          </View>
          )}
        </FadeIn>
      )}
    </KeyboardAwareScrollView>
  );
}

function FadeIn({ children, k }: { children: React.ReactNode; k: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { v.setValue(0); Animated.timing(v, { toValue: 1, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [k, v]);
  return <Animated.View style={{ gap: 18, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }}>{children}</Animated.View>;
}

// Soft rings drifting out from the middle while a session runs.
function Ripples({ on }: { on: boolean }) {
  const a = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    if (!on) { a.forEach((v) => { v.stopAnimation(); v.setValue(0); }); return; }
    const loops = a.map((v, i) => Animated.loop(Animated.sequence([Animated.delay(i * 1400), Animated.timing(v, { toValue: 1, duration: 4200, easing: Easing.out(Easing.quad), useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true })])));
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [on, a]);
  return (
    <>
      {a.map((v, i) => (
        <Animated.View key={i} pointerEvents="none" style={[styles.ripple, { opacity: v.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.5, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1.45] }) }] }]} />
      ))}
    </>
  );
}

const INDIGO_G = ['#C7D2FE', '#818CF8', '#6366F1'];

// The Meditate tab: a simple timer. Start, pause, +1 minute, end. A slow halo turns behind the ring.
export function MeditateScreen({ play, bottom, visible = true }: { play: number; bottom: number; visible?: boolean }) {
  const { calm, setCalm, toast } = useStore();
  const [mins, setMins] = useState(10);
  const [custom, setCustom] = useState<string | null>(null);
  const len = chosenMins(mins, custom, 180) || mins;
  const [step, setStep] = useState<'len' | 'ready'>('len'); // the question, then the ring
  const [endAt, setEndAt] = useState(0); // running: when it ends
  const [left, setLeft] = useState(0); // paused: seconds left (0 = not started)
  const [total, setTotal] = useState(600);
  const [, setNow] = useState(0);
  const spin = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const running = !!endAt, started = running || left > 0;
  const remain = running ? Math.max(0, Math.round((endAt - Date.now()) / 1000)) : started ? left : len * 60;

  useEffect(() => {
    const l = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 24000, easing: Easing.linear, useNativeDriver: true }));
    l.start();
    return () => l.stop();
  }, [spin]);
  useEffect(() => {
    if (!running) { glow.stopAnimation(); Animated.timing(glow, { toValue: 0, duration: 500, useNativeDriver: true }).start(); return; }
    const l = Animated.loop(Animated.sequence([Animated.timing(glow, { toValue: 1, duration: 3000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(glow, { toValue: 0, duration: 3000, easing: Easing.inOut(Easing.sin), useNativeDriver: true })]));
    l.start();
    return () => l.stop();
  }, [running, glow]);

  const save = (secs: number) => {
    const min = Math.floor(secs / 60);
    if (min < 1) return;
    setCalm((c) => { const k = today(); c[k] = { min: (c[k]?.min || 0) + min, n: (c[k]?.n || 0) + 1 }; });
    toast(T.saved(min));
  };
  const end = () => { const done = total - remain; setEndAt(0); setLeft(0); save(done); setStep('len'); };
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= endAt) { Vibration.vibrate([0, 300, 160, 300]); setEndAt(0); setLeft(0); save(total); setStep('len'); }
    }, 500);
    return () => clearInterval(id);
  }, [running, endAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => { setTotal(len * 60); setEndAt(Date.now() + len * 60000); setLeft(0); };
  const pause = () => { setLeft(remain); setEndAt(0); };
  const resume = () => { setEndAt(Date.now() + left * 1000); };
  const plus = () => { setTotal((t) => t + 60); if (running) setEndAt((e) => e + 60000); else setLeft((l) => l + 60); };
  const toggle = () => (!started ? start() : running ? pause() : resume());
  useEffect(() => { if (play) toggle(); }, [play]); // eslint-disable-line react-hooks/exhaustive-deps

  const k = today(), wk = weekKeys();
  const todayMin = calm[k]?.min || 0;
  const weekMin = wk.reduce((a, d) => a + (calm[d]?.min || 0), 0);
  const weekN = wk.reduce((a, d) => a + (calm[d]?.n || 0), 0);
  const streak = calmStreak(calm);
  const R = 112, C = 2 * Math.PI * R;
  const frac = started ? remain / total : 1;

  return (
    <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.wrap, styles.centre, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
      {!started && step === 'len' ? (
        <Question key="m" show={visible} hint={T.statLine(todayMin, streak)} label={T.askSit} color="#A5B4FC" canNext={!!chosenMins(mins, custom, 180)} onNext={() => setStep('ready')} nextLabel={T.next} stops={INDIGO_G} onText="#0B0B2E">
          <TimeChoice mins={mins} custom={custom} onMins={setMins} onCustom={setCustom} on="#A5B4FC" onBorder="#C7D2FE" onText="#0B0B2E" customLabel={T.custom} customPh={T.customPh} />
        </Question>
      ) : (
        <FadeIn k="run">
          <View style={styles.stage}>
            <Animated.View pointerEvents="none" style={[styles.halo2, { opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.75] }), transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
              <Svg width={300} height={300}>
                <Defs>
                  <RadialGradient id="hA" cx="30%" cy="30%" r="55%">
                    <Stop offset="0" stopColor="#818CF8" stopOpacity="0.55" />
                    <Stop offset="1" stopColor="#818CF8" stopOpacity="0" />
                  </RadialGradient>
                  <RadialGradient id="hB" cx="72%" cy="70%" r="55%">
                    <Stop offset="0" stopColor="#C084FC" stopOpacity="0.45" />
                    <Stop offset="1" stopColor="#C084FC" stopOpacity="0" />
                  </RadialGradient>
                </Defs>
                <Circle cx={150} cy={150} r={150} fill="url(#hA)" />
                <Circle cx={150} cy={150} r={150} fill="url(#hB)" />
              </Svg>
            </Animated.View>
            <Svg width={260} height={260}>
              <Defs>
                <LinearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor="#E0E7FF" />
                  <Stop offset="0.5" stopColor="#818CF8" />
                  <Stop offset="1" stopColor="#A855F7" />
                </LinearGradient>
              </Defs>
              <Circle cx={130} cy={130} r={R + 8} fill="#07060D" />
              <Circle cx={130} cy={130} r={R} stroke="rgba(255,255,255,0.07)" strokeWidth={8} fill="none" />
              <Circle cx={130} cy={130} r={R} stroke="url(#ring)" strokeWidth={8} fill="none" strokeLinecap="round" strokeDasharray={`${frac * C} ${C}`} transform="rotate(-90 130 130)" />
            </Svg>
            <View style={styles.mid} pointerEvents="none">
              <Flower2 size={22} color="#A5B4FC" />
              <Txt size={46} font="display" spacing={-0.03} color="#FFFFFF">{fmtClock(remain)}</Txt>
              <Txt size={13} color={colors.muted}>{!started ? T.sitStill : running ? T.letGo : T.paused}</Txt>
            </View>
          </View>

          {!started ? (
            <Press onPress={start} buzz to={0.94} style={styles.go} accessibilityLabel={T.start}>
              <Grad radius={99} stops={INDIGO_G} />
              <Shine radius={99} alpha={0.4} />
              <Icon name="play" size={18} color="#0B0B2E" />
              <Txt size={16} font="bold" color="#0B0B2E">{T.start}</Txt>
            </Press>
          ) : (
          <View style={styles.ctl}>
            <Press onPress={end} style={styles.small} accessibilityLabel={T.end}><Icon name="stop" size={18} /></Press>
            <Press onPress={toggle} buzz to={0.92} style={styles.bigBtn} accessibilityLabel={running ? T.pause : T.resume}>
              <Grad radius={38} stops={INDIGO_G} />
              <Shine radius={38} alpha={0.4} />
              <Icon name={running ? 'pause' : 'play'} size={28} color="#0B0B2E" />
            </Press>
            <Press onPress={plus} style={styles.small} accessibilityLabel={T.plusMin}><Txt size={14} font="display">+1</Txt></Press>
          </View>
          )}
        </FadeIn>
      )}
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  centre: { flexGrow: 1, justifyContent: 'center' },
  qCard: { gap: 18, padding: 22, borderRadius: 28, backgroundColor: 'rgba(11,11,13,0.95)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', boxShadow: '0px 20px 40px -20px rgba(0,0,0,0.9)' },
  qIc: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(129,140,248,0.12)', borderWidth: 1, borderColor: 'rgba(165,180,252,0.3)' },
  seg: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.05)' },
  segBtn: { flex: 1, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: '#A5B4FC' },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  optOn: { backgroundColor: 'rgba(129,140,248,0.16)', borderColor: '#818CF8' },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: '#A5B4FC' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#A5B4FC' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { minWidth: 66, height: 42, paddingHorizontal: 14, borderRadius: 99, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  pillOn: { backgroundColor: '#A5B4FC', borderColor: '#C7D2FE' },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  optOn: { borderColor: '#818CF8', backgroundColor: 'rgba(129,140,248,0.08)' },
  radio: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.25)' },
  radioOn: { backgroundColor: '#A5B4FC', borderColor: '#A5B4FC' },
  lenGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  lenBox: { width: '30%', flexGrow: 1, height: 80, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  lenOn: { backgroundColor: '#A5B4FC', borderColor: '#C7D2FE' },
  ripple: { position: 'absolute', width: 250, height: 250, borderRadius: 125, borderWidth: 1.5, borderColor: 'rgba(165,180,252,0.6)' },
  halo2: { position: 'absolute', width: 300, height: 300 },
  lens: { gap: 8, paddingHorizontal: 2 },
  go: { alignSelf: 'stretch', justifyContent: 'center', flexDirection: 'row', alignItems: 'center', gap: 10, height: 58, paddingLeft: 26, paddingRight: 32, borderRadius: 99, boxShadow: '0px 12px 30px -10px rgba(129,140,248,0.8)' },
  ctl: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22 },
  small: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  bigBtn: { width: 78, height: 78, borderRadius: 39, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 12px 30px -10px rgba(129,140,248,0.8)' },
  wrap: { paddingHorizontal: 20, paddingTop: 4, gap: 18 },
  stage: { height: 300, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: 280, height: 280, borderRadius: 140, backgroundColor: 'rgba(129,140,248,0.18)', borderWidth: 1, borderColor: 'rgba(165,180,252,0.35)', boxShadow: `0px 0px 60px 10px ${INDIGO}55` },
  mid: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 4 },
  acts: { flexDirection: 'row', gap: 10 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, gap: 6, padding: 14, borderRadius: 20, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  weekBox: { gap: 14, padding: 16, borderRadius: 22, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  weekHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  week: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  col: { flex: 1, alignItems: 'center', gap: 8 },
  track: { width: '100%', maxWidth: 26, height: 80, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.06)', justifyContent: 'flex-end', overflow: 'hidden' },
  bar: { width: '100%', borderRadius: 8, backgroundColor: INDIGO },
});
