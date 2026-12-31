// A curated plan, full screen. The top card: the person, name, chips, what it's about, your progress and
// Start this plan (which follows the plan and starts the next session). Then the plan path: a numbered
// timeline of weeks that open to their days, each with its own play button, and a summary at the bottom.
import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { ArrowLeft, Footprints, Lock, CalendarDays, ChartNoAxesColumnIncreasing, Check, ChevronDown, Clock, Dumbbell, Flame, Play, Zap } from 'lucide-react-native';
import { Portal } from '../components/Portal';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { useBack } from '../components/useBack';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { fmtK } from '../helpers/dates';
import { useStore } from '../store';
import { quickEst, WEIGHT } from './data';
import { CURATED, CuratedPlan, FOCUS_TINT, schedule, sessEst, Session } from './plans';
import { planCut, planPhoto } from './planImages';
import { ART, Cutout } from './PlanArt';
import { fitSize } from './fit';
import { PhotoTop } from './PhotoTop';
import { EMBER } from './ui';

const R_ = content.rounds;

export function PlanScreen({ plan, kg, onClose, onStart, locked }: { plan: CuratedPlan; kg: number; onClose: () => void; onStart: (s: Session) => void; locked?: boolean }) {
  const insets = useSafeAreaInsets();
  const { prefs, setPrefs, profile } = useStore();
  const photo = planPhoto(CURATED.indexOf(plan), profile.sex);
  const cut = planCut(CURATED.indexOf(plan), profile.sex);
  const glow = ART[plan.focus][2];
  const [box, setBox] = useState({ w: 0, h: 0 });
  const PH = Math.round((box.w || 340) * 0.78); // the cut-out's height: about three quarters of the card's width
  const endY = cut ? PH - 52 : 210; // where the picture ends inside the card
  useBack(onClose, true);
  const weeks = schedule(plan, kg);
  const [a, b, line, ic] = FOCUS_TINT[plan.focus];
  const Ic = plan.focus === 'strength' ? Dumbbell : plan.focus === 'fat' ? Flame : Zap;
  const following = prefs.plan?.name === plan.name && !prefs.plan.mine;
  const done = following ? prefs.plan!.done : {};
  const total = weeks.reduce((n, w) => n + w.length, 0), finished = Object.keys(done).length;
  const unfollow = () => setPrefs((p) => { if (p.plan?.name === plan.name && !p.plan.mine) delete p.plan; });
  const flat = weeks.flat();
  const next = flat.find((x) => !done[x.key]) || flat[0] || null;
  const curWeek = next ? next.week - 1 : 0;
  const [open, setOpen] = useState(curWeek); // the week you're on starts open
  const [peek, setPeek] = useState<string | null>(null); // a day opened to show its moves
  const ests = flat.map((x) => sessEst(x, kg));
  const avgMin = Math.max(1, Math.round(ests.reduce((t, e) => t + e.mins, 0) / Math.max(1, ests.length)));
  const totalKcal = ests.reduce((t, e) => t + e.kcal, 0); // what you'll really burn, for your weight
  return (
    <Portal>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]}>
        <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32, paddingHorizontal: 20, gap: 18 }} showsVerticalScrollIndicator={false}>
          <Press onPress={onClose} hitSlop={10} style={styles.back} accessibilityLabel={R_.planBack}>
            <ArrowLeft size={22} color={colors.fg} strokeWidth={2.2} />
          </Press>
          {/* the plan's card: its colour and glowing curve, the person standing out over the top edge,
              then the name, chips for weeks, level and focus, what it's about, and Follow */}
          <View style={[styles.hero, { borderColor: glow + "4D", boxShadow: `0px 18px 40px -26px ${glow}66` }]} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
            <View style={[StyleSheet.absoluteFill, { borderRadius: 26.5, overflow: 'hidden' }]}>
              {/* the plan's colour at the top, easing into black where the picture ends, black to the bottom */}
              {box.w ? (
                <Svg width={box.w} height={box.h} style={StyleSheet.absoluteFill} pointerEvents="none">
                  <Defs>
                    <LinearGradient id="heroBg" x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0" stopColor={ART[plan.focus][0]} />
                      <Stop offset={String(Math.min(0.9, endY / box.h * 0.45))} stopColor={ART[plan.focus][0]} stopOpacity="0.85" />
                      <Stop offset={String(Math.min(0.95, endY / box.h * 0.8))} stopColor={ART[plan.focus][1]} />
                      <Stop offset={String(Math.min(0.98, endY / box.h))} stopColor="#000000" />
                      <Stop offset="1" stopColor="#000000" />
                    </LinearGradient>
                    <RadialGradient id="heroHl" cx="15%" cy="0%" rx="70%" ry="45%"><Stop offset="0" stopColor={glow} stopOpacity="0.25" /><Stop offset="1" stopColor={glow} stopOpacity="0" /></RadialGradient>
                  </Defs>
                  <Rect x={0} y={0} width={box.w} height={box.h} fill="url(#heroBg)" />
                  <Rect x={0} y={0} width={box.w} height={box.h} fill="url(#heroHl)" />
                </Svg>
              ) : null}
            </View>
            {cut && box.w ? (
              <>
                <Cutout source={cut} h={PH} style={{ right: -14, top: -52 }} />
                {/* the bottom of the picture melts into the black, clipped to the card's rounded corners */}
                <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 26.5, overflow: 'hidden' }]}>
                                <Svg width={box.w - 3} height={120} style={{ position: 'absolute', left: 0, top: endY - 118 }} pointerEvents="none">
                  <Defs><LinearGradient id="heroMelt" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#000000" stopOpacity="0" /><Stop offset="0.45" stopColor="#000000" stopOpacity="0.35" /><Stop offset="0.8" stopColor="#000000" stopOpacity="0.85" /><Stop offset="1" stopColor="#000000" stopOpacity="1" /></LinearGradient></Defs>
                  <Rect x={0} y={0} width={box.w - 3} height={120} fill="url(#heroMelt)" />
                </Svg>
                </View>
              </>
            ) : null}
            <View style={[styles.heroIc, { backgroundColor: glow + '26', borderColor: glow + '40' }]}><Ic size={28} color={glow} strokeWidth={2.2} /></View>
            <Txt size={fitSize(plan.name, (box.w - 47) * (cut ? 0.6 : 1), 34)} font="head" lh={1.1} spacing={-0.02} color="#FFF4E8" style={{ maxWidth: cut ? '60%' : '100%', minHeight: cut ? Math.max(0, PH - 52 - 28 - 104) : undefined }}>{plan.name}</Txt>
            {!cut && photo ? <PhotoTop source={photo} w={140} h={140} style={styles.photo} /> : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {([[CalendarDays, R_.planWeeksChip(plan.weeks)], [ChartNoAxesColumnIncreasing, plan.level], [Ic, R_.focusName[plan.focus] + (plan.db ? ' · ' + R_.kitDb : '')]] as const).map(([C, t], k) => (
                <View key={k} style={styles.chip}><C size={15} color={k === 2 ? EMBER : glow} strokeWidth={2.2} /><Txt size={13} font="semibold" color="#FFF4E8">{t}</Txt></View>
              ))}
            </View>
            <Txt size={14} color="rgba(255,244,232,0.8)" lh={1.5}>{R_.focusAbout[plan.focus]}</Txt>
            {/* how far along you are, then one button: start (or carry on with) the plan */}
            <View style={{ gap: 8, marginTop: 2 }} accessible accessibilityLabel={R_.planProgressA11y(finished, total)}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Txt size={13.5} font="bold" color="#FFF4E8" style={{ flex: 1 }}>{R_.planProgress}</Txt>
                <Txt size={12.5} color="rgba(255,244,232,0.75)">{R_.planWorkoutsOf(finished, total)}</Txt>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={styles.progTrack}><View style={[styles.progFill, { width: `${(finished / Math.max(1, total)) * 100}%` }]} /></View>
                <Txt size={12.5} font="semibold" color="#FFF4E8">{`${Math.round((finished / Math.max(1, total)) * 100)}%`}</Txt>
              </View>
            </View>
            <Press onPress={() => next && onStart(next)} to={0.97} style={styles.startPlan} accessibilityLabel={finished ? `${R_.planContinue}: ${R_.planWeekN(next?.week || 1)}, ${R_.planDayN(next?.day || 1)}` : R_.startThisPlanA11y}>
              {locked ? <Lock size={17} color="#000000" strokeWidth={2.6} /> : <Play size={18} color="#000000" fill="#000000" />}
              <Txt size={16} font="head" color="#000000">{locked ? R_.planUnlock : finished ? R_.planContinueAt(next?.week || 1, next?.day || 1) : R_.startThisPlan}</Txt>
            </Press>
            {following ? (
              <Press onPress={unfollow} hitSlop={8} style={{ alignSelf: 'center', paddingVertical: 2 }} accessibilityLabel={R_.planStop}>
                <Txt size={12.5} color="rgba(255,244,232,0.6)" style={{ textDecorationLine: 'underline' }}>{R_.planStop}</Txt>
              </Press>
            ) : null}
          </View>

          {/* the path: a numbered timeline of weeks; open one to see its days */}
          <View style={{ gap: 6, marginTop: 8 }}>
            <Txt size={24} font="head" spacing={-0.02}>{R_.pathTitle}</Txt>
            <Txt size={14} color={colors.muted} lh={1.45}>{R_.pathSub(plan.weeks, plan.focus)}</Txt>
          </View>
          <View>
            {weeks.map((w, wi) => {
              const isOpen = open === wi;
              const wDone = w.every((x) => done[x.key]);
              const reached = wi <= curWeek; // the weeks up to the one you're on are lit
              const last = wi === weeks.length - 1;
              return (
                <View key={wi} style={{ flexDirection: 'row', gap: 12 }}>
                  {/* the timeline: a numbered dot, and the line down to the next week */}
                  <View style={{ width: 40, alignItems: 'center' }}>
                    <View style={[styles.dot, reached ? styles.dotOn : null, { marginTop: 14 }]}>
                      {wDone ? <Check size={18} color="#000000" strokeWidth={3} /> : <Txt size={16} font="head" color={reached ? '#000000' : colors.fg}>{String(wi + 1)}</Txt>}
                    </View>
                    {!last ? <View style={[styles.rail, wi < curWeek ? { backgroundColor: EMBER } : null]} /> : null}
                  </View>
                  <View style={[styles.weekCard, { marginBottom: last ? 0 : 14 }]}>
                    <Press onPress={() => setOpen(isOpen ? -1 : wi)} style={styles.weekHead} accessibilityRole="button" accessibilityState={{ expanded: isOpen }} accessibilityLabel={`${R_.planWeekN(wi + 1)}, ${R_.phase(wi, weeks.length)}`}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Txt size={20} font="head">{R_.planWeekN(wi + 1)}</Txt>
                        <Txt size={14} color={colors.muted}>{R_.phase(wi, weeks.length)}</Txt>
                      </View>
                      <View style={styles.countChip}><Txt size={12.5} color={colors.fg}>{R_.workoutsN(w.length)}</Txt></View>
                      <View style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }}><ChevronDown size={20} color={colors.fg} strokeWidth={2.4} /></View>
                    </Press>
                    {isOpen ? (
                      <View style={{ gap: 4, paddingHorizontal: 10, paddingBottom: 12 }}>
                        {w.map((x) => {
                          const ok = !!done[x.key], shown = peek === x.key;
                          return (
                            <View key={x.key} style={[styles.dayRow, shown && styles.dayNext]}>
                              <Press onPress={() => setPeek(shown ? null : x.key)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minHeight: 48 }} accessibilityLabel={`${R_.planDayN(x.day)}, ${x.name}${ok ? ', done' : ''}`}>
                                <View style={[styles.ring, ok && styles.ringDone]}>{ok ? <Check size={13} color="#000000" strokeWidth={3} /> : x.walk ? <Footprints size={12} color={colors.muted} strokeWidth={2.4} /> : null}</View>
                                <Txt size={14} color={colors.muted}>{R_.planDayN(x.day)}</Txt>
                                <Txt size={15} font="bold" style={{ flex: 1 }} numberOfLines={1}>{x.name}</Txt>
                              </Press>
                              <Press onPress={() => onStart(x)} to={0.92} style={[styles.play, shown && { backgroundColor: EMBER }]} accessibilityLabel={`${R_.start}: ${R_.planWeekN(x.week)}, ${R_.planDayN(x.day)}`}>
                                <Play size={14} color={shown ? '#000000' : colors.fg} fill={shown ? '#000000' : colors.fg} />
                              </Press>
                              {shown ? (
                                <View style={{ width: '100%', gap: 6, paddingLeft: 36, paddingBottom: 10 }}>
                                  {x.walk ? <Txt size={13.5} color={colors.muted}>{R_.walkDayLine(x.walk)}</Txt> : null}
                                  {x.ex.map((e, k) => (
                                    <View key={e} style={{ flexDirection: 'row', gap: 10 }}>
                                      <Txt size={12} color={colors.faint} style={{ width: 12 }}>{k + 1}</Txt>
                                      <Txt size={13.5} style={{ flex: 1 }} numberOfLines={1}>{e}</Txt>
                                      <Txt size={12} color={colors.muted}>{`${x.s}s`}</Txt>
                                    </View>
                                  ))}
                                </View>
                              ) : null}
                            </View>
                          );
                        })}
                        {(() => {
                          const x = w.find((y) => y.key === peek) || w.find((y) => y.key === next?.key) || w[0];
                          const est = sessEst(x, kg);
                          return (
                            <View style={{ marginTop: 8, gap: 3 }}>
                              <Txt size={13} color={colors.muted} center>{x.walk ? R_.walkMeta(est.mins, fmtK(est.kcal)) : R_.sessMeta(x.n, est.mins, fmtK(est.kcal), x.ex.some((e) => WEIGHT[e]))}</Txt>
                              {!x.walk && x.re ? <Txt size={12} color={colors.faint} center>{R_.sessShape(x.ex.length, x.s, x.re, x.rr || 0)}</Txt> : null}
                            </View>
                          );
                        })()}
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>

          {/* the whole plan at a glance */}
          <View style={styles.summary}>
            {([[Dumbbell, EMBER, String(total), R_.sumWorkouts], [Clock, '#B27BFF', `~${avgMin} min`, R_.sumPer], [Flame, EMBER, `~${fmtK(totalKcal)} kcal`, R_.sumTotal]] as const).map(([C, col, v, l], k) => (
              <View key={l} style={[styles.sumCol, k > 0 && styles.sumSep]}>
                <C size={24} color={col} strokeWidth={2.2} />
                <View style={{ flexShrink: 1 }}>
                  <Txt size={16} font="head" numberOfLines={1}>{v}</Txt>
                  <Txt size={12} color={colors.muted} numberOfLines={1}>{l}</Txt>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  hero: { borderRadius: 28, borderWidth: 1.5, padding: 22, gap: 14, marginTop: 50 },
  heroIc: { width: 54, height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 38, paddingHorizontal: 14, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  photo: { width: 140, height: 140, borderRadius: 20, backgroundColor: '#0A0A0A' },
  follow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 56, borderRadius: 28, backgroundColor: '#FFF4E8', marginTop: 4 },
  following: { backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  sess: { gap: 12, padding: 16, borderRadius: 22, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  progTrack: { flex: 1, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  progFill: { height: '100%', borderRadius: 5, backgroundColor: EMBER },
  dot: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#141416', borderWidth: 2, borderColor: 'rgba(255,255,255,0.22)' },
  dotOn: { backgroundColor: EMBER, borderColor: EMBER, boxShadow: '0px 0px 18px rgba(255,91,46,0.55)' },
  rail: { width: 3, flex: 1, marginTop: -2, marginBottom: -16, backgroundColor: 'rgba(255,255,255,0.18)' },
  weekCard: { flex: 1, borderRadius: 22, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  weekHead: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 },
  countChip: { height: 30, paddingHorizontal: 12, borderRadius: 15, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  dayRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingHorizontal: 10, borderRadius: 16, borderWidth: 1, borderColor: 'transparent', borderBottomColor: 'rgba(255,255,255,0.06)' },
  dayNext: { backgroundColor: 'rgba(255,91,46,0.16)', borderColor: 'rgba(255,91,46,0.55)' },
  ring: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)', alignItems: 'center', justifyContent: 'center' },
  ringDone: { backgroundColor: EMBER, borderColor: EMBER },
  play: { width: 40, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)' },
  summary: { flexDirection: 'row', padding: 16, borderRadius: 24, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', marginTop: 8 },
  sumCol: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, minWidth: 0 },
  sumSep: { borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.1)' },
  startPlan: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 56, borderRadius: 28, backgroundColor: EMBER, boxShadow: '0px 10px 30px -8px rgba(255,91,46,0.7)' },
  tick: { width: 26, height: 26, borderRadius: 13, backgroundColor: EMBER, alignItems: 'center', justifyContent: 'center' },
  start: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: EMBER },
});
