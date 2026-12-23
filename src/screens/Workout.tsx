// Workout: a big centred Start orb with small Progress and Calories pills under it.
// Tapping the orb flips it, and the start options fill the screen with a centred close button on top.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Glow, Grad, Shine } from '../components/Grad';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { LastLine, StageRow, StartOrb, StartPanel, StartStage, startOrbSize, useStartFlow } from '../components/StartFlow';
import { Label, Txt } from '../components/Txt';
import { Btn, Card, Chip, ProTag } from '../components/ui';
import { useBack } from '../components/useBack';
import { BurnSheet } from '../components/workout/BurnSheet';
import { PlanBuilder } from '../components/workout/PlanBuilder';
import { Session } from '../components/workout/Session';
import { WalkScreen } from '../components/workout/Walk';
import { Spinner } from '../components/Spinner';
import { TrainSetup } from '../components/workout/TrainSetup';
import { Footprints } from 'lucide-react-native';
import { content } from '../constants/content';
import { kindOf } from '../constants/exercises';
import { colors, VIOLET } from '../constants/theme';
import { Plan } from '../constants/types';
import { MON, WEEK, fmtClock, fmtK, parse, plural, shortDate, today, weekKeys } from '../helpers/dates';
import { exactFor, plansFor, archiveLive, burnOn, CUR, exCount, fmtSet, getPlan, liveCount, liveNow, newLive, stored, trainedOn } from '../helpers/gym';
import { Portal } from '../components/Portal';
import { useStore } from '../store';

const W = content.workout;
const TS = content.trainSetup;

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
              <Txt size={10.5} font="semibold" color={did ? 'rgba(11,8,22,0.65)' : now ? colors.accentSoft : colors.muted}>{WEEK[d.getDay()]}</Txt>
              <Txt size={15} font="display" color={did ? colors.onAccent : colors.fg}>{String(d.getDate())}</Txt>
              <Txt size={9.5} color={did ? 'rgba(11,8,22,0.6)' : colors.faint}>{MON[d.getMonth()]}</Txt>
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
function StartScreen({ flip, onClose, onQuick, onWalk, onPlan, onBuild, onSetup }: { flip: Animated.Value; onClose: () => void; onQuick: () => void; onWalk: () => void; onPlan: (id: string, day: number) => void; onBuild: (id: string | null) => void; onSetup: () => void }) {
  const { gym, pro, openPro, prefs } = useStore();
  const train = prefs.train;
  const list = plansFor(gym, train);
  const [plans, setPlans] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [pday, setPday] = useState(0);
  const gate = () => { if (pro) return true; openPro(W.proWhy); return false; };
  const act = stored(gym, gym.active);
  return (
    <StartPanel flip={flip} onClose={onClose} eyebrow={W.eyebrow} title={W.how}>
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
          {/* a clear break between carrying on and starting something new */}
          {act ? <Txt size={12} font="bold" color={colors.muted} style={styles.orNew}>{W.orNew.toUpperCase()}</Txt> : null}
          <Card onPress={onQuick} style={styles.opt} label={W.quick}>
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
            <View style={{ gap: 12 }}>
              {/* your equipment and goals, which pick the plans shown; tap to change them */}
              {train ? (
                <Press onPress={onSetup} to={0.97} style={styles.trainChip} accessibilityLabel={TS.change}>
                  <Txt size={12.5} font="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>{`${TS.equip[train.eq]} · ${train.goals.map((g) => TS.goal[g]).join(', ')}`}</Txt>
                  <Txt size={12.5} font="bold" color={colors.accentSoft}>{TS.change}</Txt>
                </Press>
              ) : null}
              {/* create your own first (violet), a divider, then the plans; tap one to see its days below */}
              <FlashList
                horizontal
                data={[null, 'div', ...list] as (Plan | null | 'div')[]}
                keyExtractor={(p) => (p === null ? 'new' : p === 'div' ? 'div' : p.id)}
                showsHorizontalScrollIndicator={false}
                style={styles.pRow}
                contentContainerStyle={styles.pRowIn}
                ItemSeparatorComponent={() => <View style={{ width: 10 }} />}
                renderItem={({ item: p }) => p === 'div' ? <View style={styles.pDiv} /> : p === null ? (
                  <Press onPress={() => onBuild(null)} to={0.96} style={[styles.pCard, styles.pNew]} accessibilityLabel={W.createShort}>
                    <Grad radius={24} stops={VIOLET} />
                    <Shine radius={24} alpha={0.35} />
                    <View style={[styles.pIc, styles.pNewIc]}><Icon name="plus" size={22} color="#FFFFFF" width={2.8} /></View>
                    <View style={{ flex: 1 }} />
                    <Txt size={17} lh={1.2} font="display" color="#FFFFFF">{W.createShort}</Txt>
                    <Txt size={12} color="rgba(255,255,255,0.8)" lh={1.35}>{W.createSub}</Txt>
                  </Press>
                ) : (
                  <Press onPress={() => { const on = sel === p.id; setSel(on ? null : p.id); setPday(stored(gym, p.id) ? p.next || 0 : 0); }} to={0.96} style={[styles.pCard, sel === p.id && styles.pOn]} accessibilityLabel={p.name} accessibilityState={{ selected: sel === p.id }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <View style={styles.pIc}><Icon name="plans" size={20} color={colors.accentSoft} /></View>
                      {CUR[p.id] && exactFor(CUR[p.id], train) ? <View style={styles.best}><Txt size={10} font="bold" color="#000000">{TS.bestMatch.toUpperCase()}</Txt></View> : null}
                    </View>
                    <View style={{ flex: 1 }} />
                    <Txt size={17} lh={1.2} font="display" numberOfLines={2}>{p.name}</Txt>
                    <Txt size={12} color={colors.muted} lh={1.35} numberOfLines={2}>{CUR[p.id] ? CUR[p.id].blurb : W.yourPlan}</Txt>
                    <View style={[styles.tag, { alignSelf: 'flex-start', marginTop: 4 }]}><Txt size={11.5} font="bold" color={colors.accentSoft} numberOfLines={1}>{CUR[p.id] ? CUR[p.id].tag : plural(p.days.length, 'day')}</Txt></View>
                  </Press>
                )}
              />
              {(() => {
                const p = sel ? list.find((x) => x.id === sel) : null;
                if (!p) return <Txt size={13} color={colors.faint} center>{W.pickPlan}</Txt>;
                const d = p.days[pday] || p.days[0];
                return (
                  <Card pad={0} style={styles.optOn}>
                    <View style={styles.plHead}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Txt size={16} font="bold">{p.name}</Txt>
                        <Txt size={12.5} color={colors.muted}>{W.perDay(exCount(p))}</Txt>
                      </View>
                    </View>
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
                  </Card>
                );
              })()}
            </View>
          ) : null}
          {/* a small extra at the bottom: go for a walk instead */}
          <Press onPress={onWalk} to={0.96} style={styles.walkPill} accessibilityLabel={W.walk}>
            <Footprints size={16} color="#34D399" strokeWidth={2.3} />
            <Txt size={13.5} font="semibold">{W.walk}</Txt>
            <Icon name="chev" size={14} color={colors.muted} />
          </Press>
    </StartPanel>
  );
}

export function WorkoutScreen({ play, plan = 0, burn, setBurn, bottom }: { play: number; plan?: number; burn: boolean; setBurn: (b: boolean) => void; bottom: number }) {
  const { gym, setGym, prefs } = useStore();
  const { width, height } = useWindowDimensions();
  const [progress, setProgress] = useState(false);
  const [running, setRunning] = useState(false);
  const [walking, setWalking] = useState(false);
  const [builder, setBuilder] = useState<{ id: string | null } | null>(null);
  const flow = useStartFlow();
  // Starting a workout always begins a fresh one; an unfinished one from today is replaced.
  // A black screen with a spinner covers this screen while the workout opens
  const [loading, setLoading] = useState(false);
  // the first time, Start workout asks about equipment and goals before showing the options
  const [setup, setSetup] = useState<null | 'first' | 'change'>(null);
  const openStart = () => (prefs.train ? flow.open() : setSetup('first'));
  const launch = () => {
    setLoading(true);
    setTimeout(() => { setRunning(true); flow.done(); setTimeout(() => setLoading(false), 500); }, 350);
  };
  const walk = () => { setLoading(true); setTimeout(() => { setWalking(true); flow.done(); setTimeout(() => setLoading(false), 500); }, 350); };
  const quick = () => { setGym((g) => { archiveLive(g); g.quick = []; g.live = newLive({ quick: true }); }); launch(); };
  const startPlan = (id: string, day: number) => {
    setGym((g) => {
      if (!stored(g, id)) { const p = getPlan(g, id); if (p) g.plans.push(p); }
      g.active = id;
      archiveLive(g);
      g.live = newLive({ pid: id, day });
    });
    launch();
  };

  // Past midnight, yesterday's unfinished workout moves to history.
  useEffect(() => { if (gym.live && gym.live.d !== today()) setGym((g) => archiveLive(g)); }, [gym.live, setGym]);

  // The nav's play button: first opens the options, then starts a Quick workout.
  useEffect(() => {
    if (!play || running) return;
    if (flow.shown) quick(); else openStart();
  }, [play]); // eslint-disable-line react-hooks/exhaustive-deps

  // Home's + → Workout plan opens the plan builder.
  useEffect(() => { if (plan) setBuilder({ id: null }); }, [plan]);

  const act = stored(gym, gym.active);
  const burnt = burnOn(gym, today());
  const trained = weekKeys().filter((x) => trainedOn(gym, x)).length;
  const size = startOrbSize(width, height);
  const last = gym.hist[0];
  // An unfinished workout from today, offered under the orb.
  const live = liveNow(gym);
  const liveItems = live ? (live.quick ? gym.quick : stored(gym, live.pid || null)?.days[live.day || 0]?.items || []) : [];
  const liveLabel = live ? (live.quick ? W.quick : stored(gym, live.pid || null)?.days[live.day || 0]?.name || W.quick) : '';
  const liveDone = live ? liveItems.filter((x) => live.done.includes(x.name) || (live.sets[x.name] || []).length).length : 0;

  return (
    <>
      <StartStage
        size={size}
        bottom={bottom}
        object={
          <StartOrb size={size} flip={flow.flip} title={content.fab.startWorkout} sub={act ? W.next(act.days[act.next || 0]?.name || '') : W.tap} onPress={openStart} breathe />
        }
        below={
          <>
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
            <StageRow>
              <Press onPress={() => setProgress(true)} style={styles.pill} accessibilityLabel={W.progress}>
                <Icon name="dumbbell" size={15} color={colors.accentSoft} />
                <Txt size={13} font="bold">{W.progress}</Txt>
                {/* this week, a dot per day: white with a black tick if you trained, dark if not */}
                <View style={styles.days}>
                  {weekKeys().map((k) => {
                    const did = trainedOn(gym, k), now = k === today(), later = k > today();
                    return (
                      <View key={k} style={[styles.dayDot, did && styles.dayDotOn, now && !did && styles.dayDotNow, later && { opacity: 0.45 }]}>
                        {did ? <Icon name="check" size={9} color="#000000" width={3.6} /> : null}
                      </View>
                    );
                  })}
                </View>
              </Press>
            </StageRow>
            <LastLine text={last ? `${W.lastWorkout} · ${last.label} · ${shortDate(last.d)}` : content.lastLine.noWorkout} />
          </>
        }
      />

      {flow.shown ? <StartScreen flip={flow.flip} onClose={flow.close} onQuick={quick} onWalk={walk} onPlan={startPlan} onBuild={(id) => setBuilder({ id })} onSetup={() => setSetup('change')} /> : null}
      {setup ? <TrainSetup onClose={() => setSetup(null)} onSaved={() => { if (setup === 'first') flow.open(); }} /> : null}
      {progress ? <ProgressSheet onClose={() => setProgress(false)} /> : null}
      {burn ? <BurnSheet onClose={() => setBurn(false)} /> : null}
      {builder ? <PlanBuilder id={builder.id} onClose={() => setBuilder(null)} onSaved={() => {}} /> : null}
      {running ? <Session onEnd={() => setRunning(false)} /> : null}
      {walking ? <WalkScreen onClose={() => setWalking(false)} /> : null}
      {loading ? (
        <Portal>
          <View style={styles.loader}><Spinner /></View>
        </Portal>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  loader: { ...StyleSheet.absoluteFillObject, zIndex: 200, elevation: 200, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' },
  orNew: { letterSpacing: 1.2, marginTop: 14, marginBottom: 2, paddingHorizontal: 4 },
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 16 },
  orb: { alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: '0px 28px 60px -22px rgba(0,0,0,0.95)' },
  ring: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  orbIc: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', marginBottom: 6, boxShadow: '0px 12px 30px -8px rgba(229,229,229,0.43)' },
  pills: { flexDirection: 'row', gap: 10, marginTop: 14 },
  resumeBtn: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 14, height: 56, paddingLeft: 11, paddingRight: 16, borderRadius: 99, backgroundColor: colors.surf2, borderWidth: 1, borderColor: 'rgba(247,247,247,0.23)', boxShadow: '0px 12px 28px -12px rgba(229,229,229,0.36)' },
  resumeIc: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 36, paddingHorizontal: 12, borderRadius: 99, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  days: { flexDirection: 'row', gap: 3, marginLeft: 3 },
  dayDot: { width: 15, height: 15, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' },
  dayDotOn: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF', boxShadow: '0px 0px 6px rgba(255,255,255,0.4)' },
  dayDotNow: { borderColor: 'rgba(255,255,255,0.75)', borderWidth: 1.5 },
  start: { backgroundColor: '#030305', zIndex: 42, elevation: 42 },
  startInner: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 18, gap: 12 },
  closeC: { position: 'absolute', alignSelf: 'center', zIndex: 2, width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.lineHi },
  resume: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rsIc: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 88 },
  optOn: { borderColor: 'rgba(247,247,247,0.25)' },
  optIc: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  optIc2: { backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  walkPill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: 8, height: 40, paddingHorizontal: 16, marginTop: 10, borderRadius: 99, backgroundColor: 'rgba(52,211,153,0.08)', borderWidth: 1, borderColor: 'rgba(52,211,153,0.3)' },
  plHead: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 },
  plBody: { gap: 12, paddingHorizontal: 16, paddingBottom: 16 },
  row: { flexDirection: 'row', gap: 10 },
  tag: { paddingHorizontal: 9, height: 24, borderRadius: 99, justifyContent: 'center', backgroundColor: 'rgba(247,247,247,0.05)' },
  trainChip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, height: 38, paddingHorizontal: 14, borderRadius: 99, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  best: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: '#FFFFFF' },
  pRow: { marginHorizontal: -20 },
  pRowIn: { paddingHorizontal: 20, paddingBottom: 4 },
  pCard: { width: 150, height: 200, padding: 14, gap: 6, borderRadius: 24, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  pOn: { borderColor: 'rgba(167,139,250,0.7)', backgroundColor: 'rgba(124,58,237,0.12)' },
  pNew: { overflow: 'hidden', borderWidth: 0, backgroundColor: 'transparent', boxShadow: '0px 0px 22px 0px rgba(124,58,237,0.45)' },
  pIc: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(167,139,250,0.14)' },
  pNewIc: { backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  pDiv: { width: 1, height: 150, alignSelf: 'center', backgroundColor: 'rgba(255,255,255,0.16)' },
  dash: { height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(247,247,247,0.2)' },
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
