// Workout: this week, calories burnt, the start orb (Quick workout free, plans with Pro), and progress.
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Glow, Grad, Shine } from '../components/Grad';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Label, Txt } from '../components/Txt';
import { Btn, Card, Chip, ProTag } from '../components/ui';
import { BurnSheet } from '../components/workout/BurnSheet';
import { PlanBuilder } from '../components/workout/PlanBuilder';
import { Ses, Session } from '../components/workout/Session';
import { content } from '../constants/content';
import { kindOf } from '../constants/exercises';
import { colors } from '../constants/theme';
import { MON, WEEK, fmtClock, fmtK, parse, plural, shortDate, today, weekKeys } from '../helpers/dates';
import { allPlans, burnOn, CUR, exCount, fmtSet, getPlan, gymKcalOn, stored, trainedOn } from '../helpers/gym';
import { useStore } from '../store';

const W = content.workout;

export function WorkoutScreen({ play, burn, setBurn, bottom }: { play: number; burn: boolean; setBurn: (b: boolean) => void; bottom: number }) {
  const { gym, setGym, pro, openPro } = useStore();
  const [start, setStart] = useState(false);
  const [plans, setPlans] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [pday, setPday] = useState(0);
  const [ses, setSes] = useState<Ses | null>(null);
  const [builder, setBuilder] = useState<{ id: string | null } | null>(null);

  const gate = () => { if (pro) return true; openPro(W.proWhy); return false; };
  const quick = () => { setGym((g) => { g.quick = []; }); setSes({ quick: true, t0: Date.now() }); };
  const startPlan = (id: string, day: number) => {
    setGym((g) => {
      if (!stored(g, id)) { const p = getPlan(g, id); if (p) g.plans.push(p); }
      g.active = id;
    });
    setSes({ pid: id, day, t0: Date.now() });
  };

  // The centre nav button: first opens the options, then starts a Quick workout.
  useEffect(() => {
    if (!play || ses) return;
    if (start) quick(); else setStart(true);
  }, [play]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = stored(gym, gym.active);
  const k = today();
  const burnt = burnOn(gym, k);
  const last = gym.hist[0];
  const bests = Object.entries(gym.ex).filter(([, r]) => r.best).sort((a, b) => (b[1].best!.d > a[1].best!.d ? 1 : -1)).slice(0, 12);
  const tot = gym.hist.length, sets = gym.hist.reduce((a, h) => a + (h.sets || 0), 0), time = gym.hist.reduce((a, h) => a + (h.dur || 0), 0);
  const trained = weekKeys().filter((x) => trainedOn(gym, x)).length;

  return (
    <>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        {/* this week */}
        <View style={{ gap: 10 }}>
          <View style={styles.between}>
            <Label>{W.thisWeek}</Label>
            <Txt size={12.5} color={colors.muted}>{W.weekN(trained)}</Txt>
          </View>
          <View style={styles.week}>
            {weekKeys().map((x) => {
              const d = parse(x), did = trainedOn(gym, x), now = x === k;
              return (
                <View key={x} style={[styles.day, now && styles.dayNow, x > k && { opacity: 0.45 }]}>
                  {now ? <Grad radius={20} /> : null}
                  <Txt size={11} font="semibold" color={now ? colors.onAccent : colors.muted}>{WEEK[d.getDay()]}</Txt>
                  <Txt size={16} font="display" color={now ? colors.onAccent : colors.fg}>{String(d.getDate())}</Txt>
                  <Txt size={10} color={now ? 'rgba(11,8,22,0.7)' : colors.faint}>{MON[d.getMonth()]}</Txt>
                  <View style={[styles.dot, did && styles.dotOn]}>{did ? <Icon name="check" size={12} color="#fff" width={3.4} /> : null}</View>
                </View>
              );
            })}
          </View>
        </View>

        {/* start */}
        {!start ? (
          <View style={styles.orbWrap}>
            <View style={[StyleSheet.absoluteFill, { transform: [{ scale: 1.3 }] }]}><Glow spots={[{ x: 50, y: 50, r: 45, color: '#7A5CFF', a: 0.3 }]} /></View>
            <Press onPress={() => setStart(true)} to={0.95} style={styles.orb} accessibilityLabel={content.fab.startWorkout}>
              <Grad radius={110} stops={['#2A2150', '#120F24', '#0A0814']} x1={0.5} y1={0} x2={0.5} y2={1} />
              <Shine radius={110} alpha={0.25} />
              <View style={styles.orbIc}><Grad radius={30} /><Icon name="play" size={26} color={colors.onAccent} /></View>
              <Txt size={18} font="display">{content.fab.startWorkout}</Txt>
              <Txt size={12.5} color={colors.muted}>{act ? W.next(act.days[act.next || 0]?.name || '') : W.tap}</Txt>
            </Press>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            <View style={styles.between}>
              <View style={{ flex: 1 }}>
                <Label color={colors.accentSoft}>{W.eyebrow}</Label>
                <Txt size={20} font="display">{W.how}</Txt>
              </View>
              <Press onPress={() => { setStart(false); setPlans(false); setSel(null); }} style={styles.x} accessibilityLabel="Back"><Icon name="close" size={16} /></Press>
            </View>
            {act ? (
              <Card onPress={() => gate() && startPlan(act.id, act.next || 0)} style={styles.resume}>
                <View style={styles.rsIc}><Grad radius={22} /><Icon name="play" size={16} color={colors.onAccent} /></View>
                <View style={{ flex: 1 }}>
                  <Txt size={11.5} color={colors.muted}>{W.upNext(act.name)}</Txt>
                  <Txt size={16} font="bold">{act.days[act.next || 0]?.name}</Txt>
                  <Txt size={12} color={colors.muted}>{W.dayOf((act.next || 0) + 1, act.days.length, act.days[act.next || 0]?.items.length || 0)}</Txt>
                </View>
                {!pro ? <ProTag /> : <Txt size={13} font="bold" color={colors.accentSoft}>{W.cont}</Txt>}
              </Card>
            ) : null}
            <View style={styles.opt2}>
              <Card onPress={quick} style={styles.opt}>
                <View style={styles.optIc}><Icon name="bolt" size={20} color={colors.accentSoft} /></View>
                <Txt size={15.5} font="bold">{W.quick}</Txt>
                <Txt size={12.5} color={colors.muted}>{W.quickSub}</Txt>
              </Card>
              <Card onPress={() => gate() && setPlans(!plans)} style={[styles.opt, plans && styles.optOn]}>
                <View style={styles.optIc}><Icon name="plans" size={20} color={colors.accentSoft} /></View>
                {!pro ? <View style={styles.optLock}><ProTag /></View> : null}
                <Txt size={15.5} font="bold">{W.plans}</Txt>
                <Txt size={12.5} color={colors.muted}>{W.plansSub}</Txt>
              </Card>
            </View>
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
                          <View style={styles.between}>
                            <Btn label={W.start(d.name)} onPress={() => startPlan(p.id, pday)} style={{ flex: 1.3 }} />
                            <Btn label={W.editPlan} kind="ghost" onPress={() => setBuilder({ id: p.id })} style={{ flex: 1 }} />
                          </View>
                        </View>
                      ) : null}
                    </Card>
                  );
                })}
                <Press onPress={() => setBuilder({ id: null })} style={styles.dash}><Txt size={14.5} font="bold" color={colors.accentSoft}>{W.createPlan}</Txt></Press>
              </View>
            ) : null}
          </View>
        )}

        {/* calories burnt today */}
        <Card onPress={() => setBurn(true)} style={styles.burn}>
          <View style={styles.burnIc}><Grad radius={16} /><Icon name="flame" size={20} color={colors.onAccent} /></View>
          <View style={{ flex: 1 }}>
            <Txt size={12} color={colors.muted}>{W.burnTitle}</Txt>
            <Txt size={22} font="display">{`${fmtK(burnt)} kcal`}</Txt>
            <Txt size={12} color={colors.muted} numberOfLines={1}>{burnt ? [gymKcalOn(gym, k) ? `Workouts ${fmtK(gymKcalOn(gym, k))}` : '', ...(gym.burn[k] || []).map((e) => `${e.n} ${fmtK(e.k)}`)].filter(Boolean).join(' · ') : W.burnSub}</Txt>
          </View>
          <Icon name="plus" size={20} color={colors.accentSoft} />
        </Card>

        {last ? (
          <View style={styles.between}>
            <Txt size={13} color={colors.muted}>{W.lastWorkout}</Txt>
            <Txt size={13} font="semibold">{`${last.label} · ${shortDate(last.d)}`}</Txt>
          </View>
        ) : null}

        {/* progress */}
        <View style={{ gap: 10 }}>
          <Label>{W.progress}</Label>
          <View style={styles.tiles}>
            {[[String(tot), W.tiles.workouts], [String(sets), W.tiles.sets], [fmtClock(time), W.tiles.time]].map(([v, l]) => (
              <Card key={l} style={styles.tile} pad={14}>
                <Txt size={20} font="display">{v}</Txt>
                <Txt size={11.5} color={colors.muted}>{l}</Txt>
              </Card>
            ))}
          </View>
          <Card pad={0}>
            <Txt size={14} font="bold" style={styles.cardHead}>{W.bests}</Txt>
            {bests.length ? bests.map(([n, r]) => (
              <View key={n} style={styles.li}>
                <View style={{ flex: 1 }}>
                  <Txt size={14.5} font="semibold">{n}</Txt>
                  <Txt size={12} color={colors.muted}>{shortDate(r.best!.d)}</Txt>
                </View>
                <Txt size={14} font="display" color={colors.accentSoft}>{fmtSet(r.best, kindOf(n))}</Txt>
              </View>
            )) : <Txt size={13.5} color={colors.muted} style={styles.cardEmpty}>{W.noBests}</Txt>}
          </Card>
          <Card pad={0}>
            <Txt size={14} font="bold" style={styles.cardHead}>{W.history}</Txt>
            {gym.hist.length ? gym.hist.slice(0, 15).map((h) => (
              <View key={h.t} style={styles.li}>
                <View style={{ flex: 1 }}>
                  <Txt size={14.5} font="semibold">{h.label}</Txt>
                  <Txt size={12} color={colors.muted}>{`${shortDate(h.d)}${h.plan ? ' · ' + h.plan : ''} · ${plural(h.sets, 'set')}`}</Txt>
                </View>
                <Txt size={14} font="display">{fmtClock(h.dur)}</Txt>
              </View>
            )) : <Txt size={13.5} color={colors.muted} style={styles.cardEmpty}>{W.noHistory}</Txt>}
          </Card>
        </View>
      </ScrollView>

      {burn ? <BurnSheet onClose={() => setBurn(false)} /> : null}
      {builder ? <PlanBuilder id={builder.id} onClose={() => setBuilder(null)} onSaved={(id) => { setPlans(true); setSel(id); setPday(0); }} /> : null}
      {ses ? <Session ses={ses} onEnd={() => { setSes(null); setStart(false); setPlans(false); setSel(null); }} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingTop: 4, gap: 18 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  week: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 20, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  dayNow: { borderColor: 'transparent', boxShadow: '0px 10px 24px -10px rgba(106,76,240,0.9)' },
  dot: { marginTop: 6, width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.surf3, alignItems: 'center', justifyContent: 'center' },
  dotOn: { backgroundColor: '#000', borderColor: colors.lineHi },
  orbWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  orb: { width: 220, height: 220, borderRadius: 110, alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: 'rgba(165,139,255,0.35)', boxShadow: '0px 0px 0px 6px rgba(165,139,255,0.06), 0px 24px 60px -20px rgba(106,76,240,0.9)' },
  orbIc: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 4, boxShadow: '0px 10px 26px -8px rgba(106,76,240,0.9)' },
  x: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  resume: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rsIc: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  opt2: { flexDirection: 'row', gap: 10 },
  opt: { flex: 1, gap: 6, minHeight: 140 },
  optOn: { borderColor: 'rgba(165,139,255,0.55)' },
  optIc: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line, marginBottom: 6 },
  optLock: { position: 'absolute', top: 12, right: 12 },
  plHead: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 },
  plBody: { gap: 12, paddingHorizontal: 16, paddingBottom: 16 },
  tag: { paddingHorizontal: 9, height: 24, borderRadius: 99, justifyContent: 'center', backgroundColor: 'rgba(165,139,255,0.12)' },
  dash: { height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(165,139,255,0.45)' },
  burn: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  burnIc: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 10px 24px -10px rgba(106,76,240,0.9)' },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, gap: 2 },
  cardHead: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
  cardEmpty: { paddingHorizontal: 16, paddingBottom: 16 },
  li: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 11, borderTopWidth: 1, borderTopColor: colors.line },
});
