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
import { StartPanel, StartSlab, StartStage, startOrbSize, useStartFlow } from '../components/StartFlow';
import { Label, Txt } from '../components/Txt';
import { Btn, Card, Chip, ProTag } from '../components/ui';
import { useBack } from '../components/useBack';
import { BurnSheet } from '../components/workout/BurnSheet';
import { PlanBuilder } from '../components/workout/PlanBuilder';
import { Session } from '../components/workout/Session';
import { WalkScreen } from '../components/workout/Walk';
import { Spinner } from '../components/Spinner';
import { TrainSetup } from '../components/workout/TrainSetup';
import { Footprints, TrendingUp } from 'lucide-react-native';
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
      <View style={styles.trTiles}>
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
  const act = stored(gym, gym.active);
  const [plans, setPlans] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [pday, setPday] = useState(0);
  const gate = () => { if (pro) return true; openPro(W.proWhy); return false; };
  // the plan list, in three parts: the one you're following, your own, then the ready-made ones for you
  const all = plansFor(gym, train);
  const mine = all.filter((p) => !CUR[p.id]);
  const curated = all.filter((p) => CUR[p.id]);
  const [ptab, setPtab] = useState<'mine' | 'curated'>(mine.length ? 'mine' : 'curated');
  const open = (p: Plan) => { const on = sel === p.id; setSel(on ? null : p.id); setPday(stored(gym, p.id) ? p.next || 0 : 0); };

  // one plan as a row; tapped, it opens its days and exercises underneath with Start and Edit
  const row = (p: Plan, sub: string, badge?: string, now?: boolean) => {
    const on = sel === p.id, d = p.days[pday] || p.days[0];
    if (!badge && p.id === act?.id) badge = W.currentTag;
    return (
      <View key={p.id} style={[styles.plRow, on && styles.optOn, now && styles.plNow]}>
        <Press onPress={() => open(p)} to={0.98} style={styles.plRowHead} accessibilityLabel={p.name} accessibilityState={{ expanded: on }}>
          <View style={[styles.pIc, now && styles.pIcNow]}>{now ? <Icon name="play" size={16} color="#000000" /> : <Icon name="plans" size={18} color={colors.accentSoft} />}</View>
          <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Txt size={15.5} font="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>{p.name}</Txt>
              {badge ? <View style={styles.best}><Txt size={9.5} font="bold" color="#000000">{badge.toUpperCase()}</Txt></View> : null}
            </View>
            <Txt size={12} color={colors.muted} numberOfLines={1}>{sub}</Txt>
          </View>
          <Icon name={on ? 'up' : 'down'} size={16} color={colors.muted} />
        </Press>
        {on && d ? (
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
      </View>
    );
  };

  const tiles = [
    { key: 'quick', label: W.quickTile, sub: W.quickTileSub, run: onQuick, ic: <><Grad radius={18} /><Icon name="bolt" size={22} color={colors.onAccent} /></>, icStyle: null },
    { key: 'plan', label: W.planTile, sub: pro ? W.planTileSub : 'PRO', run: () => gate() && setPlans(!plans), ic: <Icon name="plans" size={22} color={colors.accentSoft} />, icStyle: styles.optIc2 },
    { key: 'walk', label: W.walkTile, sub: W.walkTileSub, run: onWalk, ic: <Footprints size={22} color="#34D399" strokeWidth={2.3} />, icStyle: styles.walkIc },
  ];
  return (
    <StartPanel flip={flip} onClose={onClose} eyebrow={W.eyebrow} title={W.how}>
      {/* the plan you're on, first, with a Continue button for its next day */}
      {act ? (
        <View style={styles.cont}>
          <View style={{ flex: 1, gap: 3, minWidth: 0 }}>
            <Txt size={11} font="bold" color={colors.muted} style={{ letterSpacing: 0.8 }}>{W.yourPlanNow.toUpperCase()}</Txt>
            <Txt size={16} font="semibold" numberOfLines={1}>{act.name}</Txt>
            <Txt size={12.5} color={colors.muted} numberOfLines={1}>{W.upNextDay(act.days[act.next || 0]?.name || '', (act.next || 0) + 1, act.days.length)}</Txt>
          </View>
          <Press onPress={() => gate() && onPlan(act.id, act.next || 0)} to={0.94} style={styles.contBtn} accessibilityLabel={`${W.cont} ${act.name}`}>
            <Icon name="play" size={14} color="#000000" />
            <Txt size={14} font="head" color="#000000">{W.cont}</Txt>
            {!pro ? <ProTag /> : null}
          </Press>
        </View>
      ) : null}
      {act ? <Txt size={12} font="bold" color={colors.muted} style={styles.orNew}>{W.orNew.toUpperCase()}</Txt> : null}
      {/* Quick, Plan, Walk side by side: Quick and Walk start right away, Plan opens the list below */}
      <View style={styles.tiles}>
        {tiles.map((t) => {
          const on = t.key === 'plan' && plans && pro;
          return (
            <Press key={t.key} onPress={t.run} to={0.95} style={[styles.trTile, on && styles.trTileOn]} accessibilityLabel={t.label} accessibilityState={t.key === 'plan' ? { expanded: on } : undefined}>
              <View style={[styles.trTileIc, t.icStyle]}>{t.ic}</View>
              <Txt size={15} font="bold" center>{t.label}</Txt>
              <Txt size={11.5} font={t.sub === 'PRO' ? 'bold' : 'regular'} color={t.sub === 'PRO' ? '#F5C04A' : colors.muted} center numberOfLines={1}>{t.sub}</Txt>
            </Press>
          );
        })}
      </View>

      {plans && pro ? (
        <View style={{ gap: 12 }}>
          {/* Your plans | Curated plans */}
          <View style={styles.ptabs}>
            {([['mine', W.yourPlans], ['curated', W.curatedPlans]] as const).map(([id, label]) => (
              <Press key={id} onPress={() => { setPtab(id); setSel(null); }} style={[styles.ptab, ptab === id && styles.ptabOn]} accessibilityRole="tab" accessibilityState={{ selected: ptab === id }} accessibilityLabel={label}>
                <Txt size={13.5} font="semibold" color={ptab === id ? '#000000' : colors.muted}>{label}</Txt>
              </Press>
            ))}
          </View>
          {ptab === 'mine' ? (
            <View style={{ gap: 8 }}>
              {mine.map((p) => row(p, plural(p.days.length, 'day')))}
              <Press onPress={() => onBuild(null)} to={0.98} style={styles.plNew} accessibilityLabel={W.createShort}>
                <View style={[styles.pIc, styles.pNewIc]}><Grad radius={12} stops={VIOLET} /><Icon name="plus" size={18} color="#FFFFFF" width={2.8} /></View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt size={15.5} font="semibold">{W.createShort}</Txt>
                  <Txt size={12} color={colors.muted} numberOfLines={1}>{W.createSub}</Txt>
                </View>
                <Icon name="chev" size={16} color={colors.muted} />
              </Press>
            </View>
          ) : (
            <View style={{ gap: 8 }}>
              {train ? (
                <Press onPress={onSetup} hitSlop={8} style={[styles.trainChip, { alignSelf: 'flex-start' }]} accessibilityLabel={TS.change}>
                  <Txt size={11.5} font="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>{`${TS.equip[train.eq]} · ${train.goals.map((g) => TS.goal[g]).join(', ')}`}</Txt>
                  <Txt size={11.5} font="bold" color={colors.accentSoft}>{TS.change}</Txt>
                </Press>
              ) : null}
              {curated.map((p) => row(p, CUR[p.id].tag, exactFor(CUR[p.id], train) ? TS.bestMatch : undefined))}
            </View>
          )}
        </View>
      ) : null}
    </StartPanel>
  );
}

// The progress chip above the nav. It takes turns showing three things, sliding up from one to the next:
// "View progress" (its arrow nudging to the right), the last workout with its date, then this week's dots.
function ProgressChip({ onPress, last }: { onPress: () => void; last: { label: string; date: string } | null }) {
  const { gym } = useStore();
  const [slide, setSlide] = useState(0);
  const t = useRef(new Animated.Value(1)).current, nudge = useRef(new Animated.Value(0)).current;
  // the run: View progress rests 5 s, then last workout and this week show for 2.5 s each, then back again
  useEffect(() => {
    let alive = true, timer: ReturnType<typeof setTimeout>;
    const go = (next: number) => {
      Animated.timing(t, { toValue: 0, duration: 200, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(({ finished }) => {
        if (!finished || !alive) return;
        setSlide(next);
        Animated.timing(t, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
        timer = setTimeout(() => go((next + 1) % 3), next === 0 ? 5000 : 2500);
      });
    };
    timer = setTimeout(() => go(1), 5000);
    return () => { alive = false; clearTimeout(timer); };
  }, [t]);
  // the arrow's nudge, twice, each time "View progress" comes round
  useEffect(() => {
    if (slide !== 0) return;
    const one = [Animated.timing(nudge, { toValue: 1, duration: 180, useNativeDriver: true }), Animated.timing(nudge, { toValue: 0, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true })];
    const a = Animated.sequence([Animated.delay(450), ...one, Animated.delay(120), ...one]);
    a.start();
    return () => a.stop();
  }, [slide, nudge]);
  const move = { opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] };
  return (
    <Press onPress={onPress} to={0.97} style={styles.progChip} accessibilityLabel={W.viewProgress}>
      <View style={styles.progIc}><TrendingUp size={15} color={colors.accentSoft} strokeWidth={2.4} /></View>
      <Animated.View style={[{ flex: 1, justifyContent: 'center', minWidth: 0 }, move]}>
        {slide === 0 ? (
          <Txt size={13.5} font="semibold">{W.viewProgress}</Txt>
        ) : slide === 1 ? (
          <View style={{ gap: 2 }}>
            <Txt size={10.5} font="bold" color={colors.muted} style={{ letterSpacing: 0.6 }}>{W.lastWorkout.toUpperCase()}</Txt>
            <Txt size={13} font="semibold" numberOfLines={1}>{last ? last.date : content.lastLine.noWorkout}</Txt>
          </View>
        ) : (
          <View style={{ gap: 4 }}>
            <Txt size={10.5} font="bold" color={colors.muted} style={{ letterSpacing: 0.6 }}>{W.thisWeek.toUpperCase()}</Txt>
            <View style={[styles.days, { marginLeft: 0 }]}>
              {weekKeys().map((k) => {
                const did = trainedOn(gym, k), now = k === today(), later = k > today();
                return (
                  <View key={k} style={[styles.dayDot, did && styles.dayDotOn, now && !did && styles.dayDotNow, later && { opacity: 0.45 }]}>
                    {did ? <Icon name="check" size={9} color="#000000" width={3.6} /> : null}
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </Animated.View>
      <View style={[styles.progGo, slide === 0 && styles.progGoOn]}>
        <Animated.View style={{ transform: [{ translateX: nudge.interpolate({ inputRange: [0, 1], outputRange: [0, 3] }) }] }}>
          <Icon name="chev" size={13} color={slide === 0 ? '#000000' : colors.fg} width={2.6} />
        </Animated.View>
      </View>
    </Press>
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
        bottom={bottom + 52}
        object={
          <StartSlab size={size} flip={flow.flip} title={content.fab.startWorkout} sub={act ? W.next(act.days[act.next || 0]?.name || '') : W.tap} onPress={openStart} />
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
          </>
        }
      />

      {/* progress and last workout in one chip, just above the nav */}
      <View pointerEvents="box-none" style={[styles.progWrap, { bottom: bottom + 4 }]}>
        <ProgressChip onPress={() => setProgress(true)} last={last ? { label: last.label, date: shortDate(last.d) } : null} />
      </View>
      {flow.shown ? <StartScreen flip={flow.flip} onClose={flow.close} onQuick={quick} onWalk={walk} onPlan={startPlan} onBuild={(id) => setBuilder({ id })} onSetup={() => setSetup('change')} /> : null}
      {setup ? <TrainSetup onClose={() => setSetup(null)} onSaved={() => { if (setup === 'first') flow.open(); }} /> : null}
      {progress ? <ProgressSheet onClose={() => setProgress(false)} /> : null}
      {burn ? <BurnSheet onClose={() => setBurn(false)} /> : null}
      {builder ? <PlanBuilder id={builder.id} onClose={() => setBuilder(null)} onSaved={() => {}} /> : null}
      {running ? <Session onEnd={() => { setRunning(false); flow.flipIn(); }} /> : null}
      {walking ? <WalkScreen onClose={() => { setWalking(false); flow.flipIn(); }} /> : null}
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
  plHead: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 },
  plBody: { gap: 12, paddingHorizontal: 16, paddingBottom: 16 },
  row: { flexDirection: 'row', gap: 10 },
  tag: { paddingHorizontal: 9, height: 24, borderRadius: 99, justifyContent: 'center', backgroundColor: 'rgba(247,247,247,0.05)' },
  walkIc: { backgroundColor: 'rgba(52,211,153,0.12)', borderWidth: 1, borderColor: 'rgba(52,211,153,0.4)' },
  progWrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  progChip: { flexDirection: 'row', alignItems: 'center', gap: 9, width: 196, height: 48, paddingHorizontal: 6, borderRadius: 24, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', boxShadow: '0px 10px 24px -12px rgba(0,0,0,0.9)' },
  progGo: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  progGoOn: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
  progIc: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(167,139,250,0.14)' },
  cont: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 22, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  contBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: '#FFFFFF' },
  ptabs: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: 99, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  ptab: { flex: 1, height: 36, borderRadius: 99, alignItems: 'center', justifyContent: 'center' },
  ptabOn: { backgroundColor: '#FFFFFF' },
  trTiles: { flexDirection: 'row', gap: 10 },
  trTile: { flex: 1, alignItems: 'center', gap: 6, paddingTop: 16, paddingBottom: 14, paddingHorizontal: 6, borderRadius: 22, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  trTileOn: { borderColor: colors.accentSoft, backgroundColor: 'rgba(124,58,237,0.1)' },
  trTileIc: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: colors.surf2, marginBottom: 2 },
  plRow: { borderRadius: 18, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  plNow: { borderColor: 'rgba(255,255,255,0.4)' },
  plRowHead: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  pIcNow: { backgroundColor: '#FFFFFF' },
  plNew: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(167,139,250,0.5)' },
  trainChip: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1, height: 30, paddingHorizontal: 12, borderRadius: 99, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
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
