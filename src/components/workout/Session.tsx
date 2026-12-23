// A workout in progress: the clock, the exercise list, logging sets and the summary.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { content } from '../../constants/content';
import { kindOf, partOf } from '../../constants/exercises';
import { ArrowRight, Flame, Layers, Play, Target } from 'lucide-react-native';
import { colors, VIOLET, VIOLET_SOLID } from '../../constants/theme';
import { GymData, Live, PlanItem, SetEntry } from '../../constants/types';
import { fmtClock, longDay, plural, today } from '../../helpers/dates';
import { better, fmtSet, liveCount, liveElapsed, liveKcal, liveNow, pauseLive, stored } from '../../helpers/gym';
import { useEssentials } from '../../helpers/essentials';
import { fin, isTask, toggle } from '../../helpers/habits';
import { useStore } from '../../store';
import { Fab } from '../Fab';
import { Grad, Shine } from '../Grad';
import { Icon } from '../Icon';
import { Portal } from '../Portal';
import { Press } from '../Press';
import { Sheet } from '../Sheet';
import { Label, Txt } from '../Txt';
import { Btn } from '../ui';
import { useBack } from '../useBack';
import { Dialog } from '../Dialog';
import { Obsidian } from '../Obsidian';
import { ExerciseSheet } from './ExerciseSheet';
import { LibrarySheet } from './LibrarySheet';
import { Spinner } from '../Spinner';

const W = content.session;
const GREEN = '#22C55E';
type Ses = Pick<Live, 'quick' | 'pid' | 'day'>;

const itemsOf = (g: GymData, s: Ses): PlanItem[] => (s.quick ? g.quick : stored(g, s.pid || null)?.days[s.day || 0]?.items || []);

// The workout in progress lives in gym.live, so leaving keeps it for Resume and a new one starts clean.

const H_ON = '#FFFFFF', H_SOFT = 'rgba(255,255,255,0.58)';

// A shimmer that keeps crossing the hero: a wide, soft diagonal band of light with a brighter core,
// plus a thin glint running along the top edge. It stops while the workout is paused.
function HeroSweep() {
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(x, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      Animated.delay(700),
      Animated.timing(x, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [x]);
  const band = x.interpolate({ inputRange: [0, 1], outputRange: [-220, 560] });
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 28, overflow: 'hidden' }]}>
      <Animated.View style={[styles.sweep, { transform: [{ translateX: band }, { rotate: '20deg' }] }]}>
        <Grad stops={['rgba(255,255,255,0)', 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.2)', 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0)']} x1={0} y1={0} x2={1} y2={0} />
      </Animated.View>
      <Animated.View style={[styles.sweepCore, { transform: [{ translateX: band }, { rotate: '20deg' }] }]}>
        <Grad stops={['rgba(255,255,255,0)', 'rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']} x1={0} y1={0} x2={1} y2={0} />
      </Animated.View>
      <Animated.View style={[styles.glint, { transform: [{ translateX: band }] }]}>
        <Grad stops={['rgba(255,255,255,0)', 'rgba(255,255,255,0.9)', 'rgba(255,255,255,0)']} x1={0} y1={0} x2={1} y2={0} />
      </Animated.View>
    </View>
  );
}

export function Session({ onEnd }: { onEnd: () => void }) {
  const { gym, setGym, confirm, celebrate, profile, toast, habits, setHabits } = useStore();
  const ess = useEssentials();
  const live = liveNow(gym);
  const [ses] = useState<Ses>(() => { const l = liveNow(gym); return { quick: l?.quick, pid: l?.pid, day: l?.day }; });
  const sesSets = (name: string) => live?.sets[name] || [];
  const isDone = (_g: GymData, name: string) => !!live?.done.includes(name);
  const setsToday = (_g: GymData, name: string) => sesSets(name);
  const insets = useSafeAreaInsets();
  const [, tick] = useState(0);
  const [cur, setCur] = useState<string | null>(null);
  // An empty quick workout first says what comes next, fills a short bar, then opens the exercise list.
  const [intro, setIntro] = useState(!!ses.quick && !live?.clock && !gym.quick.length);
  const [lib, setLib] = useState(false);
  const introBar = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!intro) return;
    Animated.timing(introBar, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start(() => { setIntro(false); setLib(true); });
  }, [intro]); // eslint-disable-line react-hooks/exhaustive-deps
  const [justDone, setJustDone] = useState<string | null>(null);
  const [edit, setEdit] = useState(false);
  // The clock starts with the first saved set and survives leaving and resuming.
  const t0 = live?.clock || 0;
  const [summary, setSummary] = useState<null | { tiles: [string, string][]; prs: string[]; rows: [string, string][]; day: string; next: string }>(null);

  const plan = ses.quick ? null : stored(gym, ses.pid || null);
  const items = itemsOf(gym, ses);
  const label = ses.quick ? content.workout.quick : plan?.days[ses.day || 0]?.name || '';
  const eyebrow = ses.quick ? longDay() : plan ? `${plan.name} · Day ${(ses.day || 0) + 1} of ${plan.days.length}` : '';
  const done = items.filter((x) => isDone(gym, x.name)).length;
  const anySets = !!live && liveCount(live) > 0;
  // the two muscle groups with the most exercises in this workout ("+2" for any others).
  // When the list changes, a small spinner shows for a moment before the new groups appear.
  const hit = (() => {
    const by: Record<string, number> = {};
    items.forEach((x) => { const p = partOf(x.name); by[p] = (by[p] || 0) + 1; });
    const g = Object.keys(by).sort((a, b) => by[b] - by[a]);
    return { top: g.length ? g.slice(0, 2).join(', ') : '–', more: g.length > 2 ? `+${g.length - 2}` : '' };
  })();
  const [hitBusy, setHitBusy] = useState(false);
  const firstHit = useRef(true);
  useEffect(() => {
    if (firstHit.current) { firstHit.current = false; return; }
    setHitBusy(true);
    const t = setTimeout(() => setHitBusy(false), 650);
    return () => clearTimeout(t);
  }, [hit.top, hit.more]);

  // Resuming picks the clock back up where it was left.
  useEffect(() => { setGym((g) => { if (g.live) pauseLive(g.live, false); }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const paused = !!live?.pausedAt;
  const togglePause = () => setGym((g) => { if (g.live) pauseLive(g.live, !g.live.pausedAt); });

  // Past midnight the unfinished workout is dropped; close this screen too.
  useEffect(() => { if (!live && !summary) onEnd(); }, [live, summary]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setInterval(() => {
      tick((n) => n + 1);
    }, 250);
    return () => clearInterval(t);
  }, []);

  // Change the list this session works on: the quick list, or the plan day.
  const mutItems = (fn: (it: PlanItem[]) => void) => setGym((g) => {
    if (ses.quick) fn(g.quick);
    else { const p = stored(g, ses.pid || null); if (p) fn(p.days[ses.day || 0].items); }
  });

  const saveSet = (name: string, entry: SetEntry, msg: { c: 'ok' | 'win'; t: string }) => {
    const kind = kindOf(name), rec = gym.ex[name] || {}, prev = rec.last;
    const priorBest = (rec.log || []).filter((e) => e.d < entry.d).reduce<SetEntry | null>((a, e) => (better(e, a, kind) ? e : a), null);
    const pr = !!priorBest && better(entry, priorBest, kind) && better(entry, rec.best, kind);
    const n = setsToday(gym, name).length + 1;
    setGym((g) => {
      if (g.live) {
        if (!g.live.clock) g.live.clock = Date.now();
        pauseLive(g.live, false); // logging a set restarts a paused clock
        g.live.end = Date.now();
        g.live.sets[name] = [...(g.live.sets[name] || []), entry];
        g.live.done = g.live.done.filter((x) => x !== name);
      }
      const r = g.ex[name] || {};
      r.last = entry;
      if (better(entry, r.best, kind)) r.best = entry;
      r.log = [...(r.log || []), entry].slice(-40);
      g.ex[name] = r;
    });
    msg.c = pr ? 'win' : 'ok';
    msg.t = (pr ? W.newBest : prev && better(entry, prev, kind) ? W.beatLast : '') + W.saved(n);
    Vibration.vibrate(pr ? [0, 60, 60, 120] : 30);
  };
  const markDone = (name: string) => {
    setGym((g) => {
      const t = today(), keep: Record<string, string[]> = {};
      Object.keys(g.done).sort().slice(-14).forEach((k) => { keep[k] = g.done[k]; });
      keep[t] = [...new Set([...(keep[t] || []), name])];
      g.done = keep;
      if (g.live && !g.live.done.includes(name)) { g.live.done.push(name); g.live.end = Date.now(); }
    });
    setCur(null);
  };

  const finish = () => {
    const t = today(), doneNames = live?.done || [];
    let sets = 0, reps = 0, vol = 0;
    const prs: string[] = [], rows: [string, string][] = [];
    items.forEach(({ name }) => {
      const kind = kindOf(name);
      const rec = gym.ex[name] || {}, td = setsToday(gym, name);
      if (!td.length && !doneNames.includes(name)) return;
      sets += td.length;
      td.forEach((e) => { if (kind === 'r' || kind === 'b') reps += e.r; if (kind === 'r') vol += (e.w || 0) * e.r; });
      if (rec.best && rec.best.d === t && td.some((e) => e.w === rec.best!.w && e.r === rec.best!.r) && (rec.log || []).some((e) => e.d < t)) prs.push(`${name}: ${fmtSet(rec.best, kind)}`);
      rows.push([name, td.length ? td.map((e) => fmtSet(e, kind)).join(' · ') : W.markedDone]);
    });
    const dur = Math.round(liveElapsed(live)), kcal = liveKcal(live, profile.weightKg || 70);
    let next = '';
    setGym((g) => {
      g.hist.unshift({ t: Date.now(), d: t, label, plan: plan ? plan.name : '', dur, sets, vol: Math.round(vol), ex: rows.length, kcal });
      g.hist = g.hist.slice(0, 120);
      g.live = null; // finished: keep the log, clear the card states
      const p = ses.quick ? null : stored(g, ses.pid || null);
      if (p) { p.next = ((ses.day || 0) + 1) % p.days.length; g.active = p.id; if (p.days.length > 1) next = p.days[p.next].name; }
    });
    if (plan && plan.days.length > 1) next = plan.days[((ses.day || 0) + 1) % plan.days.length].name;
    const T = content.workout.tiles;
    setCur(null);
    setSummary({
      tiles: [[`${rows.length}/${items.length}`, T.exercises], [String(sets), T.sets], [String(reps), T.reps], [fmtClock(dur), T.time], [`≈${kcal}`, T.kcal], [String(prs.length), T.bests]],
      prs, rows, day: `${label} · ${longDay()}`, next,
    });
    celebrate();
    askHabit();
  };
  // A habit called Workout or Exercise that is due and not done today: after the summary shows, ask
  // whether this workout should tick it.
  // First Essentials: ask before ticking Workout for today. Then any older habit named like a workout.
  const askHabit = () => ess.ask('workout', askOld);
  const askOld = () => {
    const t = today();
    const match = habits.habits.filter((h) => !isTask(h) && /work\s*out|exercis/i.test(h.name) && h.next <= t && !fin(h, t));
    if (!match.length) return;
    const ids = match.map((h) => h.id);
    setTimeout(() => confirm({
      title: match.length === 1 ? W.habitAskTitle(match[0].name) : W.habitAskMany(match.length),
      text: W.habitAskText, ok: W.habitAskOk,
      onOk: () => {
        let msg = '';
        const next = JSON.parse(JSON.stringify(habits));
        next.habits.forEach((h: typeof match[number]) => { if (ids.includes(h.id) && !fin(h, today())) msg = toggle(next, h).msg || msg; });
        setHabits(() => next);
        if (msg) toast(msg);
      },
    }), 600);
  };
  const [ending, setEnding] = useState(false);
  const askFinish = () => {
    const left = items.filter((x) => !isDone(gym, x.name)).length;
    confirm({ title: W.finishTitle, text: left ? W.finishLeft(left) : W.finishAll, ok: W.finish, onOk: finish });
  };
  // Leaving keeps an unfinished workout for Resume. One with nothing logged is simply dropped.
  const leave = () => {
    if (summary) { onEnd(); return; }
    if (!live || !liveCount(live)) { setGym((g) => { g.live = null; }); onEnd(); return; }
    setGym((g) => { if (g.live) pauseLive(g.live, true); }); // the clock waits while you are away
    toast(W.paused);
    onEnd();
  };
  useBack(() => (edit ? setEdit(false) : leave()), !cur && !lib);

  const move = (i: number, by: number) => mutItems((it) => { const j = i + by; if (j < 0 || j >= it.length) return; [it[i], it[j]] = [it[j], it[i]]; });
  const removeAt = (name: string) => confirm({
    title: W.removeTitle(name), text: W.removeText, ok: W.remove, danger: true,
    onOk: () => mutItems((it) => { const k = it.findIndex((x) => x.name === name); if (k > -1) it.splice(k, 1); }),
  });

  return (
    <Portal>
      <View style={[StyleSheet.absoluteFill, styles.wrap, { paddingTop: insets.top + 6 }]}>
        <Press onPress={leave} style={styles.closeC} accessibilityLabel={W.leave}><Icon name="close" size={20} width={2.4} /></Press>
        {/* The hero: what you're doing, then calories, time and sets so far, then how many exercises are done */}
        <View style={styles.hero}>
          <Obsidian />
          {/* while the workout is running, a soft light sweeps across the card */}
          {!paused ? <HeroSweep /> : null}
          <View style={styles.heroTop}>
            <Txt size={11.5} font="bold" spacing={0.12} color={H_SOFT} numberOfLines={1} style={{ flex: 1 }}>{eyebrow.toUpperCase()}</Txt>
            {anySets ? <View style={styles.livePill}><View style={[styles.liveDot, paused && { backgroundColor: H_SOFT }]} /><Txt size={10.5} font="bold" color={H_ON}>{paused ? W.pausedTag : W.liveTag}</Txt></View> : null}
          </View>
          <Txt size={26} lh={1.12} font="display" spacing={-0.03} color={H_ON} numberOfLines={2}>{label}</Txt>
          <View style={styles.stats}>
            {[
              { Ic: Flame, v: `${liveKcal(live, profile.weightKg || 70)}`, u: 'kcal', l: W.kcalLabel },
              { Ic: Target, v: hit.top, u: hit.more, l: W.musclesLabel, wide: true },
              { Ic: Layers, v: `${live ? liveCount(live) : 0}`, u: '', l: W.setsLabel },
            ].map(({ Ic, v, u, l, wide }: { Ic: typeof Flame; v: string; u: string; l: string; wide?: boolean }) => (
              <View key={l} style={[styles.stat, wide && { flex: 1.7 }]}>
                <Ic size={15} color={H_ON} strokeWidth={2.4} />
                {wide && hitBusy ? (
                  <View style={{ height: 24, justifyContent: 'center' }}><Spinner size={20} thick={3.5} stops={['#FFFFFF', 'rgba(255,255,255,0.5)']} track="rgba(255,255,255,0.12)" /></View>
                ) : wide ? (
                  <View style={{ height: 24, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Txt size={13.5} font="head" color={H_ON} numberOfLines={1} style={{ flexShrink: 1 }}>{v}</Txt>
                    {u ? <Txt size={10.5} font="bold" color={H_SOFT} numberOfLines={1}>{u}</Txt> : null}
                  </View>
                ) : (
                  <View style={{ height: 24, flexDirection: 'row', alignItems: 'baseline', gap: 2 }}>
                    <Txt size={19} font="head" color={H_ON}>{v}</Txt>
                    {u ? <Txt size={11} font="bold" color={H_SOFT}>{u}</Txt> : null}
                  </View>
                )}
                <Txt size={10.5} font="semibold" color={H_SOFT} numberOfLines={1}>{l}</Txt>
              </View>
            ))}
          </View>
          <View style={styles.heroProg}>
            <View style={styles.prog}><View style={{ width: `${items.length ? (done / items.length) * 100 : 0}%`, height: '100%', borderRadius: 99, backgroundColor: H_ON }} /></View>
            <Txt size={12} font="bold" color={H_ON}>{W.doneOf(done, items.length)}</Txt>
          </View>
        </View>
        <ScrollView contentContainerStyle={[styles.list, { paddingBottom: 200 + insets.bottom }]} showsVerticalScrollIndicator={false}>
          {items.length ? items.map(({ name, kind }, i) => {
            const d = isDone(gym, name), n = setsToday(gym, name).length;
            return (
              // An exercise card, all the same height: its number (a tick once done), the name, the muscle group
              // and sets so far, and a round button: play to start, arrow to carry on. Done cards turn green.
              <Press key={name} to={0.98} disabled={edit} onPress={() => setCur(name)} style={[styles.ex, n && !d ? styles.exGoing : null, d && styles.exDone]}>
                {d ? null : <Obsidian />}
                <View style={[styles.numC, d && styles.numDone]}>
                  {d ? <Icon name="check" size={17} color={colors.white} width={3.2} />
                    : <Txt size={15} font="head" color={n ? '#FFFFFF' : 'rgba(255,255,255,0.75)'}>{i + 1}</Txt>}
                </View>
                <View style={{ flex: 1, gap: 5, minWidth: 0 }}>
                  <Txt size={15.5} font="semibold" numberOfLines={1} color={colors.fg}>{name}</Txt>
                  <View style={styles.exSub}>
                    <Txt size={12} color={d ? '#86EFAC' : colors.muted} numberOfLines={1}>{partOf(name)}</Txt>
                    {n ? <><View style={[styles.sep, d && { backgroundColor: '#86EFAC' }]} /><Txt size={12} font="semibold" color={d ? '#86EFAC' : '#C4B5FD'}>{`${n} ${n === 1 ? 'set' : 'sets'}`}</Txt></> : null}
                  </View>
                </View>
                {edit ? (
                  <View style={styles.er}>
                    <Press disabled={!i} onPress={() => move(i, -1)} style={[styles.erBtn, !i && { opacity: 0.3 }]}><Icon name="up" size={16} /></Press>
                    <Press disabled={i >= items.length - 1} onPress={() => move(i, 1)} style={[styles.erBtn, i >= items.length - 1 && { opacity: 0.3 }]}><Icon name="down" size={16} /></Press>
                    <Press onPress={() => removeAt(name)} style={styles.erBtn}><Icon name="close" size={15} color={colors.danger} /></Press>
                  </View>
                ) : d ? (
                  <View style={styles.doneTag}><Txt size={11.5} font="bold" color="#86EFAC">{W.doneWord}</Txt></View>
                ) : n ? (
                  <Press onPress={() => setCur(name)} to={0.9} style={[styles.goBtn, styles.goOn]} accessibilityLabel={`${W.cont} ${name}`}>
                    <Grad radius={22} stops={VIOLET} />
                    <ArrowRight size={19} color="#FFFFFF" strokeWidth={2.6} />
                  </Press>
                ) : (
                  <Press onPress={() => setCur(name)} to={0.9} style={styles.goBtn} accessibilityLabel={`${W.start} ${name}`}>
                    <Grad radius={22} stops={['#FFFFFF', '#E4E4E7']} />
                    <Play size={16} color="#000000" fill="#000000" style={{ marginLeft: 2 }} />
                  </Press>
                )}
              </Press>
            );
          }) : (
            <View style={styles.empty}>
              <Txt size={16} font="semibold">{edit ? W.noneLeft : W.nothing}</Txt>
              <Txt size={13.5} color={colors.muted}>{W.nothingSub}</Txt>
            </View>
          )}
        </ScrollView>
        {/* edit sits on top of the big add button */}
        <View style={[styles.fabs, { bottom: insets.bottom + (anySets && !edit ? 84 : 20) }]}>
          {items.length ? (
            <Press onPress={() => setEdit(!edit)} style={[styles.editFab, edit && styles.editOn]} accessibilityLabel={edit ? W.doneEditing : W.edit}>
              <Icon name={edit ? 'check' : 'edit'} size={19} color={edit ? colors.onAccent : colors.fg} width={2.4} />
            </Press>
          ) : null}
          {!edit ? (
            <Fab label={W.add} onPress={() => setLib(true)} />
          ) : null}
        </View>
        <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]} pointerEvents="box-none">
          {anySets && !edit ? (
            // The workout clock, centred: pause/resume on the left, End on the right.
            <View style={[styles.clock, paused && styles.clockPaused]}>
              <Press onPress={togglePause} to={0.9} style={styles.clockBtn} accessibilityLabel={paused ? W.resumeClock : W.pauseClock}>
                <Icon name={paused ? 'play' : 'pause'} size={14} color={colors.fg} />
              </Press>
              <Txt size={20} font="display" spacing={-0.02} color={paused ? colors.muted : colors.fg} style={styles.clockTxt}>{fmtClock(liveElapsed(live))}</Txt>
              <Press onPress={() => setEnding(true)} to={0.92} style={styles.endBtn} accessibilityLabel={W.end}>
                <Grad radius={99} />
                <Txt size={13.5} font="bold" color={colors.onAccent}>{W.end}</Txt>
              </Press>
            </View>
          ) : null}
        </View>
      </View>

      {ending ? (
        <Dialog onClose={() => setEnding(false)} eyebrow={W.end} title={W.endTitle}>
          <Txt size={14} lh={1.5} color={colors.muted}>{(() => { const left = items.filter((x) => !isDone(gym, x.name)).length; return left ? W.finishLeft(left) : W.finishAll; })()}</Txt>
          <View style={{ gap: 10 }}>
            <Btn label={W.finish} icon="check" onPress={() => { setEnding(false); finish(); }} />
            <Btn label={W.pauseLeave} kind="ghost" icon="pause" onPress={() => { setEnding(false); leave(); }} />
          </View>
        </Dialog>
      ) : null}
      {cur ? (
        <ExerciseSheet
          key={cur}
          name={cur}
          pos={W.exOf(items.findIndex((x) => x.name === cur) + 1, items.length)}
          sets={sesSets(cur)}
          done={isDone(gym, cur)}
          onSaveSet={(e, m) => saveSet(cur, e, m)}
          onDone={() => { markDone(cur); setJustDone(cur); }}
          onClose={() => setCur(null)}
        />
      ) : null}
      {intro ? (
        <Dialog onClose={() => {}} eyebrow={W.start} title={W.letsAdd}>
          <Txt size={14} color={colors.muted}>{W.letsAddSub}</Txt>
          <View style={styles.introTrack}><Animated.View style={[styles.introFill, { width: introBar.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]}><Grad radius={99} stops={VIOLET} /></Animated.View></View>
        </Dialog>
      ) : null}
      {justDone ? (() => {
        const next = items.find((x) => x.name !== justDone && !isDone(gym, x.name));
        return (
          <Dialog onClose={() => setJustDone(null)} eyebrow={justDone} title={W.exDone}>
            <View style={styles.okRing}><Icon name="check" size={30} color="#FFFFFF" width={3.2} /></View>
            <Txt size={14.5} color={colors.muted} center>{next ? W.exDoneText(justDone) : W.allDoneEx}</Txt>
            <View style={{ gap: 10 }}>
              {next ? <Btn label={W.startNext(next.name)} icon="play" onPress={() => { setJustDone(null); setCur(next.name); }} /> : null}
              <Btn label={W.later} kind="ghost" onPress={() => setJustDone(null)} />
            </View>
          </Dialog>
        );
      })() : null}
      {lib ? <LibrarySheet target={label} items={items} onAdd={(x) => mutItems((it) => { if (!it.some((y) => y.name === x.name)) it.push(x); })} onRemove={(n) => (sesSets(n).length ? toast(content.library.keepLogged(n)) : mutItems((it) => { const k = it.findIndex((y) => y.name === n); if (k > -1) it.splice(k, 1); }))} onClose={() => setLib(false)} /> : null}
      {summary ? (
        <Sheet onClose={onEnd} eyebrow={summary.day} title={W.summary} footer={(close) => <Btn label={W.ok} onPress={close} />}>
          <View style={styles.tiles}>
            {summary.tiles.map(([v, l]) => (
              <View key={l} style={styles.tile}>
                <Txt size={20} font="display">{v}</Txt>
                <Txt size={11.5} color={colors.muted}>{l}</Txt>
              </View>
            ))}
          </View>
          {summary.prs.length ? (
            <View style={styles.prs}>
              <Txt size={14} font="bold" color={colors.accentSoft}>{W.prs}</Txt>
              {summary.prs.map((p) => <Txt key={p} size={13.5}>{p}</Txt>)}
            </View>
          ) : null}
          <View style={{ gap: 8 }}>
            {summary.rows.length ? summary.rows.map(([n, s]) => (
              <View key={n} style={styles.sumRow}>
                <Txt size={14.5} font="semibold">{n}</Txt>
                <Txt size={12.5} color={colors.muted}>{s}</Txt>
              </View>
            )) : <Txt size={14} color={colors.muted}>{W.noSetsSaved}</Txt>}
          </View>
          {summary.next ? <Txt size={14} font="semibold" color={colors.accentSoft}>{W.nextTime(summary.next)}</Txt> : null}
        </Sheet>
      ) : null}
    </Portal>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.bg, zIndex: 40, elevation: 40, paddingHorizontal: 16, gap: 12 },
  closeC: { alignSelf: 'center', width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.lineHi },
  hero: { gap: 12, paddingVertical: 16, paddingHorizontal: 18, borderRadius: 28, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', boxShadow: '0px 18px 40px -20px rgba(0,0,0,0.9)' },
  sweep: { position: 'absolute', top: -80, bottom: -80, left: 0, width: 190 },
  sweepCore: { position: 'absolute', top: -80, bottom: -80, left: 70, width: 50 },
  glint: { position: 'absolute', top: 0, left: 20, width: 150, height: 1.5 },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, height: 82, justifyContent: 'space-between', paddingVertical: 10, paddingHorizontal: 11, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 22, paddingHorizontal: 8, borderRadius: 99, backgroundColor: 'rgba(34,197,94,0.14)', borderWidth: 1, borderColor: 'rgba(34,197,94,0.4)' },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#22C55E' },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 },
  clock: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: 12, height: 58, paddingHorizontal: 7, borderRadius: 99, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.lineHi, boxShadow: '0px 14px 30px -14px rgba(0,0,0,0.9)' },
  clockTxt: { minWidth: 74, textAlign: 'center' },
  endBtn: { height: 44, paddingHorizontal: 20, borderRadius: 99, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  clockPaused: { borderColor: 'rgba(247,247,247,0.23)' },
  clockBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf3 },
  heroProg: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  prog: { flex: 1, height: 6, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  fabs: { position: 'absolute', right: 18, alignItems: 'center', gap: 12, zIndex: 5 },
  editFab: { width: 48, height: 48, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.lineHi, boxShadow: '0px 10px 24px rgba(0,0,0,0.6)' },
  editOn: { backgroundColor: colors.accent, borderColor: 'transparent' },
  addFab: { width: 66, height: 66, borderRadius: 24, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 16px 36px -10px rgba(229,229,229,0.43)' },
  list: { gap: 10, paddingTop: 4 },
  ex: { flexDirection: 'row', alignItems: 'center', gap: 13, height: 78, paddingLeft: 14, paddingRight: 12, borderRadius: 22, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  exGoing: { borderColor: 'rgba(167,139,250,0.55)', boxShadow: '0px 12px 30px -16px rgba(124,58,237,0.6)' },
  sep: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.faint },
  goBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', boxShadow: '0px 8px 18px -8px rgba(255,255,255,0.45)' },
  goOn: { boxShadow: '0px 8px 20px -6px rgba(124,58,237,0.8)' },
  doneTag: { paddingHorizontal: 10, height: 26, borderRadius: 99, justifyContent: 'center', backgroundColor: 'rgba(34,197,94,0.14)', borderWidth: 1, borderColor: 'rgba(34,197,94,0.4)' },
  exSub: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  exDone: { borderColor: 'rgba(34,197,94,0.4)', backgroundColor: '#0A2214' },
  introTrack: { height: 8, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  introFill: { height: 8, borderRadius: 99, overflow: 'hidden' },
  okRing: { alignSelf: 'center', width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: '#22C55E', boxShadow: '0px 0px 30px 4px rgba(34,197,94,0.5)' },
  numC: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  numDone: { backgroundColor: GREEN, borderColor: GREEN, boxShadow: '0px 6px 14px -5px rgba(34,197,94,0.7)' },
  er: { flexDirection: 'row', gap: 6 },
  erBtn: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  empty: { padding: 24, gap: 4, alignItems: 'center' },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '30%', flexGrow: 1, padding: 12, borderRadius: 16, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line, gap: 2 },
  prs: { padding: 14, borderRadius: 16, gap: 4, backgroundColor: 'rgba(247,247,247,0.04)', borderWidth: 1, borderColor: 'rgba(247,247,247,0.14)' },
  sumRow: { gap: 2, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.line },
});
