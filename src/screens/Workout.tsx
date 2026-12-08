// Workout: a big centred Start orb with small Progress and Calories pills under it.
// Tapping the orb flips it, and the start options fill the screen with a centred close button on top.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Glow, Grad, Shine } from '../components/Grad';
import { Icon } from '../components/Icon';
import { Portal } from '../components/Portal';
import { Loader } from '../components/Loader';
import { Portal } from '../components/Portal';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { Label, Txt } from '../components/Txt';
import { Btn, Card, Chip, ProTag } from '../components/ui';
import { useBack } from '../components/useBack';
import { BurnSheet } from '../components/workout/BurnSheet';
import { PlanBuilder } from '../components/workout/PlanBuilder';
import { Session } from '../components/workout/Session';
import { content } from '../constants/content';
import { kindOf } from '../constants/exercises';
import { colors, th } from '../constants/theme';
import { MON, WEEK, fmtClock, fmtK, parse, plural, shortDate, today, weekKeys } from '../helpers/dates';
import { allPlans, archiveLive, burnOn, CUR, exCount, fmtSet, getPlan, liveCount, liveNow, newLive, stored, trainedOn } from '../helpers/gym';
import { useStore } from '../store';

const W = content.workout;

function ProgressSheet({ onClose }: { onClose: () => void }) {
  const { gym } = useStore();
  const k = today();
  const live = liveNow(gym);
  const trained = weekKeys().filter((x) => trainedOn(gym, x)).length;
  const bests = Object.entries(gym.ex).filter(([, r]) => r.best).sort((a, b) => (b[1].best!.d > a[1].best!.d ? 1 : -1)).slice(0, 12);
  const tot = gym.hist.length, sets = gym.hist.reduce((a, h) => a + (h.sets || 0), 0), time = gym.hist.reduce((a, h) => a + (h.dur || 0), 0);
  return (
    <Sheet tall onClose={onClose} eyebrow={W.weekN(trained)} title={W.progress}>
      <View style={styles.week}>
        {weekKeys().map((x) => {
          const d = parse(x), did = trainedOn(gym, x), now = x === k;
          return (
            <View key={x} style={[styles.day, did && styles.dayFull, now && styles.dayNow, x > k && { opacity: 0.45 }]}>
              {did ? <Grad radius={18} /> : null}
              <Txt size={10.5} font="semibold" color={did ? th('rgba(11,8,22,0.65)') : now ? colors.accentSoft : colors.muted}>{WEEK[d.getDay()]}</Txt>
              <Txt size={15} font="display" color={did ? colors.onAccent : colors.fg}>{String(d.getDate())}</Txt>
              <Txt size={9.5} color={did ? th('rgba(11,8,22,0.6)') : colors.faint}>{MON[d.getMonth()]}</Txt>
              <View style={[styles.dot, did && styles.dotOn]}>{did ? <Icon name="check" size={11} color="#fff" width={3.4} /> : null}</View>
            </View>
          );
        })}
      </View>
      <View style={styles.tiles}>
        {[[String(tot), W.tiles.workouts], [String(sets), W.tiles.sets], [fmtClock(time), W.tiles.time]].map(([v, l]) => (
          <View key={l} style={styles.tile}>
            <Txt size={20} font="display">{v}</Txt>
            <Txt size={11.5} color={colors.muted}>{l}</Txt>
          </View>
        ))}
      </View>
      <Label>{W.bests}</Label>
      <View style={styles.box}>
        {bests.length ? bests.map(([n, r]) => (
          <View key={n} style={styles.li}>
            <View style={{ flex: 1 }}>
              <Txt size={14.5} font="semibold">{n}</Txt>
              <Txt size={12} color={colors.muted}>{shortDate(r.best!.d)}</Txt>
            </View>
            <Txt size={14} font="display" color={colors.accentSoft}>{fmtSet(r.best, kindOf(n))}</Txt>
          </View>
        )) : <Txt size={13.5} color={colors.muted} style={styles.empty}>{W.noBests}</Txt>}
      </View>
      <Label>{W.history}</Label>
      <View style={styles.box}>
        {live && liveCount(live) ? (
          <View style={styles.li}>
            <View style={{ flex: 1 }}>
              <Txt size={14.5} font="semibold">{live.quick ? W.quick : stored(gym, live.pid || null)?.days[live.day || 0]?.name || W.quick}</Txt>
              <Txt size={12} color={colors.muted}>{`${shortDate(live.d)} · ${plural(Object.values(live.sets).reduce((a, x) => a + x.length, 0), 'set')}`}</Txt>
            </View>
            <View style={styles.tag}><Txt size={11} font="bold" color={colors.accentSoft}>{W.inProgress}</Txt></View>
          </View>
        ) : null}
        {gym.hist.length ? gym.hist.slice(0, 20).map((h) => (
          <View key={h.t} style={styles.li}>
            <View style={{ flex: 1 }}>
              <Txt size={14.5} font="semibold">{h.label}</Txt>
              <Txt size={12} color={colors.muted}>{`${shortDate(h.d)}${h.plan ? ' · ' + h.plan : ''} · ${plural(h.sets, 'set')}${h.part ? '' : ` · ${h.kcal} kcal`}`}</Txt>
            </View>
            {h.part ? <View style={styles.tag}><Txt size={11} font="bold" color={colors.muted}>{W.unfinished}</Txt></View> : <Txt size={14} font="display">{fmtClock(h.dur)}</Txt>}
          </View>
        )) : <Txt size={13.5} color={colors.muted} style={styles.empty}>{W.noHistory}</Txt>}
      </View>
    </Sheet>
  );
}

// The full-screen start options. It flips in from the orb.
function StartScreen({ flip, onClose, onQuick, onPlan, onBuild }: { flip: Animated.Value; onClose: () => void; onQuick: () => void; onPlan: (id: string, day: number) => void; onBuild: (id: string | null) => void }) {
  const { gym, pro, openPro } = useStore();
  const insets = useSafeAreaInsets();
  const [plans, setPlans] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [pday, setPday] = useState(0);
  const gate = () => { if (pro) return true; openPro(W.proWhy); return false; };
  const act = stored(gym, gym.active);
  useBack(onClose);
  return (
    <Portal>
      <Animated.View style={[StyleSheet.absoluteFill, styles.start, {
        opacity: flip.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [0, 0, 1, 1] }),
        transform: [{ perspective: 1200 }, { rotateY: flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['-90deg', '-90deg', '0deg'] }) }],
      }]}>
        <View style={[StyleSheet.absoluteFill, { height: 420 }]}><Glow spots={[{ x: 50, y: 0, r: 70, color: th('#5B3FE0'), a: 0.35 }]} /></View>
        <Press onPress={onClose} style={[styles.closeC, { top: insets.top + 12 }]} accessibilityLabel="Close">
          <Icon name="close" size={22} color={colors.fg} width={2.4} />
        </Press>
        <ScrollView style={{ marginTop: insets.top + 76 }} contentContainerStyle={[styles.startInner, { paddingBottom: insets.bottom + 76 }]} showsVerticalScrollIndicator={false}>
          <View style={{ alignItems: 'center', gap: 4, marginBottom: 8 }}>
            <Label color={colors.accentSoft}>{W.eyebrow}</Label>
            <Txt size={26} font="display" center spacing={-0.02}>{W.how}</Txt>
          </View>
          {act ? (
            <Card onPress={() => gate() && onPlan(act.id, act.next || 0)} style={styles.resume}>
              <View style={styles.rsIc}><Grad radius={22} /><Icon name="play" size={16} color={colors.onAccent} /></View>
              <View style={{ flex: 1 }}>
                <Txt size={11.5} color={colors.muted}>{W.upNext(act.name)}</Txt>
                <Txt size={16} font="bold">{act.days[act.next || 0]?.name}</Txt>
                <Txt size={12} color={colors.muted}>{W.dayOf((act.next || 0) + 1, act.days.length, act.days[act.next || 0]?.items.length || 0)}</Txt>
              </View>
              {!pro ? <ProTag /> : <Txt size={13} font="bold" color={colors.accentSoft}>{W.cont}</Txt>}
            </Card>
          ) : null}
          <Card onPress={onQuick} style={styles.opt}>
            <View style={styles.optIc}><Grad radius={16} /><Icon name="bolt" size={22} color={colors.onAccent} /></View>
            <View style={{ flex: 1 }}>
              <Txt size={17} font="bold">{W.quick}</Txt>
              <Txt size={13} color={colors.muted}>{W.quickSub}</Txt>
            </View>
            <Icon name="chev" size={18} color={colors.muted} />
          </Card>
          <Card onPress={() => gate() && setPlans(!plans)} style={[styles.opt, plans && styles.optOn]}>
            <View style={[styles.optIc, styles.optIc2]}><Icon name="plans" size={22} color={colors.accentSoft} /></View>
            <View style={{ flex: 1 }}>
              <Txt size={17} font="bold">{W.plans}</Txt>
              <Txt size={13} color={colors.muted}>{W.plansSub}</Txt>
            </View>
            {!pro ? <ProTag /> : <Icon name={plans ? 'up' : 'down'} size={18} color={colors.muted} />}
          </Card>
          {plans && pro ? (
            <View style={{ gap: 10 }}>
              {allPlans(gym).map((p) => {
                const on = sel === p.id, c = CUR[p.id], d = p.days[pday] || p.days[0];
                return (
                  <Card key={p.id} pad={0} style={[on && styles.optOn]}>
                    <Press to={0.99} onPress={() => { setSel(on ? null : p.id); setPday(stored(gym, p.id) ? p.next || 0 : 0); }} style={styles.plHead}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Txt size={16} font="bold">{p.name}</Txt>
                        <Txt size={12.5} color={colors.muted}>{`${c ? c.blurb : W.yourPlan} · ${W.perDay(exCount(p))}`}</Txt>
                      </View>
                      <View style={styles.tag}><Txt size={11.5} font="bold" color={colors.accentSoft}>{plural(p.days.length, 'day')}</Txt></View>
                    </Press>
                    {on ? (
                      <View style={styles.plBody}>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                          {p.days.map((x, i) => <Chip key={i} small label={x.name + (i === (p.next || 0) && stored(gym, p.id) ? ` · ${W.nextTag}` : '')} on={i === pday} onPress={() => setPday(i)} />)}
                        </ScrollView>
                        <Txt size={13} color={colors.muted} lh={1.5}>{d.items.length ? d.items.map((x) => x.name).join(' · ') : W.noEx}</Txt>
                        <View style={styles.row}>
                          <Btn label={W.start(d.name)} onPress={() => onPlan(p.id, pday)} style={{ flex: 1.3 }} />
                          <Btn label={W.editPlan} kind="ghost" onPress={() => onBuild(p.id)} style={{ flex: 1 }} />
                        </View>
                      </View>
                    ) : null}
                  </Card>
                );
              })}
              <Press onPress={() => onBuild(null)} style={styles.dash}><Txt size={14.5} font="bold" color={colors.accentSoft}>{W.createPlan}</Txt></Press>
            </View>
          ) : null}
        </ScrollView>
      </Animated.View>
    </Portal>
  );
}

export function WorkoutScreen({ play, plan = 0, burn, setBurn, bottom }: { play: number; plan?: number; burn: boolean; setBurn: (b: boolean) => void; bottom: number }) {
  const { gym, setGym } = useStore();
  const { width, height } = useWindowDimensions();
  const [start, setStart] = useState(false);
  const [progress, setProgress] = useState(false);
  const [running, setRunning] = useState(false);
  const [builder, setBuilder] = useState<{ id: string | null } | null>(null);
  const flip = useRef(new Animated.Value(0)).current;

  const open = () => {
    setStart(true);
    flip.setValue(0);
    Animated.timing(flip, { toValue: 1, duration: 520, easing: Easing.bezier(0.3, 0.7, 0.2, 1), useNativeDriver: true }).start();
  };
  // a short loader covers the switch into the workout
  const [loading, setLoading] = useState(0);
  const close = (after?: () => void) => Animated.timing(flip, { toValue: 0, duration: 380, easing: Easing.in(Easing.ease), useNativeDriver: true }).start(() => { setStart(false); after?.(); });
  // Starting a workout always begins a fresh one; an unfinished one from today is replaced.
  const quick = () => { setGym((g) => { archiveLive(g); g.quick = []; g.live = newLive({ quick: true }); }); setRunning(true); setLoading((n) => n + 1); setStart(false); flip.setValue(0); };
  const startPlan = (id: string, day: number) => {
    setGym((g) => {
      if (!stored(g, id)) { const p = getPlan(g, id); if (p) g.plans.push(p); }
      g.active = id;
      archiveLive(g);
      g.live = newLive({ pid: id, day });
    });
    setRunning(true);
    setLoading((n) => n + 1);
    setStart(false);
    flip.setValue(0);
  };

  // Past midnight, yesterday's unfinished workout moves to history.
  useEffect(() => { if (gym.live && gym.live.d !== today()) setGym((g) => archiveLive(g)); }, [gym.live, setGym]);

  // The nav's play button: first opens the options, then starts a Quick workout.
  useEffect(() => {
    if (!play || running) return;
    if (start) quick(); else open();
  }, [play]); // eslint-disable-line react-hooks/exhaustive-deps

  // Home's + → Workout plan opens the plan builder.
  useEffect(() => { if (plan) setBuilder({ id: null }); }, [plan]);

  // Home's + → Workout plan opens the plan builder.
  useEffect(() => { if (plan) setBuilder({ id: null }); }, [plan]);

  const act = stored(gym, gym.active);
  const burnt = burnOn(gym, today());
  const trained = weekKeys().filter((x) => trainedOn(gym, x)).length;
  const size = Math.min(width * 0.74, height * 0.4, 320);
  const last = gym.hist[0];
  // An unfinished workout from today, offered under the orb.
  const live = liveNow(gym);
  const liveItems = live ? (live.quick ? gym.quick : stored(gym, live.pid || null)?.days[live.day || 0]?.items || []) : [];
  const liveLabel = live ? (live.quick ? W.quick : stored(gym, live.pid || null)?.days[live.day || 0]?.name || W.quick) : '';
  const liveDone = live ? liveItems.filter((x) => live.done.includes(x.name) || (live.sets[x.name] || []).length).length : 0;

  return (
    <>
      <View style={[styles.wrap, { paddingBottom: bottom }]}>
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={{ opacity: flip.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [1, 1, 0, 0] }), transform: [{ perspective: 1200 }, { rotateY: flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', '90deg', '90deg'] }) }] }}>
            <Press onPress={open} to={0.95} style={[styles.orb, { width: size, height: size, borderRadius: size / 2 }]} accessibilityLabel={content.fab.startWorkout}>
              <Grad radius={size / 2} stops={[th('#2A2A33'), th('#141418'), th('#070709'), th('#000000')]} x1={0.15} y1={0} x2={0.85} y2={1} />
              <Shine radius={size / 2} alpha={0.28} />
              <Svg pointerEvents="none" width={size} height={size} style={StyleSheet.absoluteFill}>
                <Defs>
                  <LinearGradient id="orbRim" x1="0" y1="0" x2="1" y2="1">
                    <Stop offset="0" stopColor={th('#E4DCFF')} stopOpacity={0.9} />
                    <Stop offset="0.45" stopColor={th('#A58BFF')} stopOpacity={0.35} />
                    <Stop offset="1" stopColor={th('#6A4CF0')} stopOpacity={0.05} />
                  </LinearGradient>
                </Defs>
                <Circle cx={size / 2} cy={size / 2} r={size / 2 - 1.5} stroke="url(#orbRim)" strokeWidth={2} fill="none" />
              </Svg>
              <View style={styles.orbIc}><Grad radius={34} /><Icon name="play" size={28} color={colors.onAccent} /></View>
              <Txt size={22} font="display" spacing={-0.02}>{content.fab.startWorkout}</Txt>
              <Txt size={13} color={colors.muted}>{act ? W.next(act.days[act.next || 0]?.name || '') : W.tap}</Txt>
            </Press>
          </Animated.View>
        </View>
        {live && !running ? (
          <Press onPress={() => setRunning(true)} to={0.96} buzz style={styles.resumeBtn} accessibilityLabel={W.resume}>
            <View style={styles.resumeIc}><Grad radius={17} /><Icon name="play" size={14} color={colors.onAccent} /></View>
            <View style={{ flexShrink: 1 }}>
              <Txt size={14} font="bold">{W.resume}</Txt>
              <Txt size={12} color={colors.muted} numberOfLines={1}>{W.resumeSub(liveLabel, liveDone, liveItems.length)}</Txt>
            </View>
            <Icon name="chev" size={15} color={colors.muted} />
          </Press>
        ) : null}
        <View style={styles.pills}>
          <Press onPress={() => setProgress(true)} style={styles.pill} accessibilityLabel={W.progress}>
            <Icon name="dumbbell" size={15} color={colors.accentSoft} />
            <Txt size={13} font="bold">{W.progress}</Txt>
            <View style={styles.pillN}><Txt size={11} font="bold" color={colors.onAccent}>{`${trained}/7`}</Txt></View>
          </Press>
          <Press onPress={() => setBurn(true)} style={styles.pill} accessibilityLabel={W.burnTitle}>
            <Icon name="flame" size={15} color={colors.accentSoft} />
            <Txt size={13} font="bold">{`${fmtK(burnt)} kcal`}</Txt>
            <Icon name="plus" size={13} color={colors.muted} width={2.4} />
          </Press>
        </View>
        {last ? <Txt size={12} color={colors.faint}>{`${W.lastWorkout} · ${last.label} · ${shortDate(last.d)}`}</Txt> : null}
      </View>

      {start ? <StartScreen flip={flip} onClose={() => close()} onQuick={quick} onPlan={startPlan} onBuild={(id) => setBuilder({ id })} /> : null}
      {progress ? <ProgressSheet onClose={() => setProgress(false)} /> : null}
      {burn ? <BurnSheet onClose={() => setBurn(false)} /> : null}
      {builder ? <PlanBuilder id={builder.id} onClose={() => setBuilder(null)} onSaved={() => {}} /> : null}
      {running ? <Session onEnd={() => setRunning(false)} /> : null}
      {loading ? <Portal><Loader key={loading} onDone={() => setLoading(0)} ms={900} /></Portal> : null}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 16 },
  orb: { alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: th('0px 28px 60px -22px rgba(0,0,0,0.95)') },
  ring: { position: 'absolute', borderWidth: 1, borderColor: th('rgba(255,255,255,0.07)') },
  orbIc: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', marginBottom: 6, boxShadow: th('0px 12px 30px -8px rgba(106,76,240,0.95)') },
  pills: { flexDirection: 'row', gap: 10, marginTop: 14 },
  resumeBtn: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 14, height: 56, paddingLeft: 11, paddingRight: 16, borderRadius: 99, backgroundColor: colors.surf2, borderWidth: 1, borderColor: th('rgba(165,139,255,0.5)'), boxShadow: th('0px 12px 28px -12px rgba(106,76,240,0.8)') },
  resumeIc: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 40, paddingHorizontal: 14, borderRadius: 99, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line},
  pillN: { height: 20, paddingHorizontal: 7, borderRadius: 99, justifyContent: 'center', backgroundColor: colors.accent },
  start: { backgroundColor: th('#030305'), zIndex: 42, elevation: 42 },
  startInner: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 18, gap: 12 },
  closeC: { position: 'absolute', alignSelf: 'center', zIndex: 2, width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.lineHi },
  resume: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rsIc: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 88 },
  optOn: { borderColor: th('rgba(165,139,255,0.55)') },
  optIc: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  optIc2: { backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  plHead: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 },
  plBody: { gap: 12, paddingHorizontal: 16, paddingBottom: 16 },
  row: { flexDirection: 'row', gap: 10 },
  tag: { paddingHorizontal: 9, height: 24, borderRadius: 99, justifyContent: 'center', backgroundColor: th('rgba(165,139,255,0.12)') },
  dash: { height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: th('rgba(165,139,255,0.45)') },
  week: { flexDirection: 'row', gap: 5 },
  day: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 18, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  dayFull: { borderColor: 'transparent' },
  dayNow: { borderWidth: 1.5, borderColor: colors.accent },
  dot: { marginTop: 5, width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.surf3, alignItems: 'center', justifyContent: 'center' },
  dotOn: { backgroundColor: '#000', borderColor: '#000' },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, gap: 2, padding: 12, borderRadius: 16, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  box: { borderRadius: 18, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  li: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.line },
  empty: { padding: 14 },
});
