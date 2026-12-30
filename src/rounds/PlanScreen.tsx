// A curated plan, full screen: its name, length, level and focus, a button to follow it, then every week
// with its sessions. Each session lists its four moves, the rounds and roughly how long and how much it
// burns, with its own Start workout button. Sessions you've finished get a tick.
import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { ArrowLeft, ArrowRight, CalendarDays, ChartNoAxesColumnIncreasing, Check, Dumbbell, Flame, Play, Zap } from 'lucide-react-native';
import { Portal } from '../components/Portal';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { useBack } from '../components/useBack';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { fmtK } from '../helpers/dates';
import { useStore } from '../store';
import { quickEst, WEIGHT } from './data';
import { CURATED, CuratedPlan, FOCUS_TINT, schedule, Session } from './plans';
import { planCut, planPhoto } from './planImages';
import { ART, Cutout } from './PlanArt';
import { fitSize } from './fit';
import { PhotoTop } from './PhotoTop';
import { EMBER } from './ui';

const R_ = content.rounds;

export function PlanScreen({ plan, kg, onClose, onStart }: { plan: CuratedPlan; kg: number; onClose: () => void; onStart: (s: Session) => void }) {
  const insets = useSafeAreaInsets();
  const { prefs, setPrefs, profile } = useStore();
  const photo = planPhoto(CURATED.indexOf(plan), profile.sex);
  const cut = planCut(CURATED.indexOf(plan), profile.sex);
  const glow = ART[plan.focus][2];
  const [box, setBox] = useState({ w: 0, h: 0 });
  const PH = Math.round((box.w || 340) * 0.78); // the cut-out's height: about three quarters of the card's width
  const endY = cut ? PH - 52 : 210; // where the picture ends inside the card
  useBack(onClose, true);
  const weeks = schedule(plan);
  const [a, b, line, ic] = FOCUS_TINT[plan.focus];
  const Ic = plan.focus === 'strength' ? Dumbbell : plan.focus === 'fat' ? Flame : Zap;
  const following = prefs.plan?.name === plan.name;
  const done = following ? prefs.plan!.done : {};
  const total = weeks.reduce((n, w) => n + w.length, 0), finished = Object.keys(done).length;
  // tap to follow; tap again to stop following
  const follow = () => setPrefs((p) => { if (p.plan?.name === plan.name) delete p.plan; else p.plan = { name: plan.name, at: Date.now(), done: {} }; });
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
            <Press onPress={follow} to={0.97} style={[styles.follow, following && styles.following]} accessibilityLabel={following ? R_.planUnfollowA11y : R_.planFollow}>
              {following ? <Check size={18} color="#FFF4E8" strokeWidth={2.6} /> : null}
              <Txt size={15.5} font="head" color={following ? '#FFF4E8' : '#000000'}>{following ? R_.planFollowingN(finished, total) : R_.planFollow}</Txt>
              {!following ? <ArrowRight size={20} color="#000000" strokeWidth={2.4} /> : null}
            </Press>
            {following ? <Txt size={12} color="rgba(255,244,232,0.62)" center>{R_.planTapUnfollow}</Txt> : null}
            {following ? (
              <Press onPress={() => onStart(weeks[0][0])} to={0.97} style={styles.startPlan} accessibilityLabel={R_.startThisPlanA11y}>
                <Play size={17} color="#000000" fill="#000000" />
                <Txt size={15.5} font="head" color="#000000">{R_.startThisPlan}</Txt>
              </Press>
            ) : null}
          </View>

          {weeks.map((w, wi) => (
            <View key={wi} style={{ gap: 10 }}>
              <Txt size={18} font="head">{R_.planWeekN(wi + 1)}</Txt>
              {w.map((s) => {
                const est = quickEst({ ex: s.ex, s: s.s, n: s.n }, kg);
                const ok = !!done[s.key];
                const weighted = s.ex.some((e) => WEIGHT[e]);
                return (
                  <View key={s.key} style={styles.sess}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Txt size={12} color={colors.muted}>{R_.planDayN(s.day)}</Txt>
                        <Txt size={16} font="bold">{s.name}</Txt>
                      </View>
                      {ok ? <View style={styles.tick}><Check size={15} color="#000000" strokeWidth={3} /></View> : null}
                    </View>
                    <View style={{ gap: 6 }}>
                      {s.ex.map((e, i) => (
                        <View key={e} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                          <Txt size={12} font="semibold" color={colors.faint} style={{ width: 14 }}>{i + 1}</Txt>
                          <Txt size={14} style={{ flex: 1 }} numberOfLines={1}>{e}</Txt>
                          <Txt size={12} color={colors.muted}>{`${s.s}s`}</Txt>
                        </View>
                      ))}
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Txt size={12.5} color={colors.muted} style={{ flex: 1 }}>{R_.sessMeta(s.n, Math.max(1, Math.round(est.secs / 60)), fmtK(est.kcal), weighted)}</Txt>
                      <Press onPress={() => onStart(s)} to={0.96} style={styles.start} accessibilityLabel={`${R_.start}: ${R_.planWeekN(s.week)}, ${R_.planDayN(s.day)}`}>
                        <Play size={14} color="#000000" fill="#000000" />
                        <Txt size={13.5} font="bold" color="#000000">{ok ? R_.planAgain : R_.start}</Txt>
                      </Press>
                    </View>
                  </View>
                );
              })}
            </View>
          ))}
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
  startPlan: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 56, borderRadius: 28, backgroundColor: EMBER, boxShadow: '0px 10px 30px -8px rgba(255,91,46,0.7)' },
  tick: { width: 26, height: 26, borderRadius: 13, backgroundColor: EMBER, alignItems: 'center', justifyContent: 'center' },
  start: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: EMBER },
});
