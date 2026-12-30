// A curated plan, full screen: its name, length, level and focus, a button to follow it, then every week
// with its sessions. Each session lists its four moves, the rounds and roughly how long and how much it
// burns, with its own Start workout button. Sessions you've finished get a tick.
import React from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { ArrowLeft, Check, Dumbbell, Flame, Play, Zap } from 'lucide-react-native';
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
import { planPhoto } from './planImages';
import { EMBER } from './ui';

const R_ = content.rounds;

export function PlanScreen({ plan, kg, onClose, onStart }: { plan: CuratedPlan; kg: number; onClose: () => void; onStart: (s: Session) => void }) {
  const insets = useSafeAreaInsets();
  const { prefs, setPrefs, profile } = useStore();
  const photo = planPhoto(CURATED.indexOf(plan), profile.sex);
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
          {/* the plan's card */}
          <View style={[styles.hero, { borderColor: line }]}>
            <View style={[StyleSheet.absoluteFill, { backgroundColor: b }]} />
            {photo ? <Image source={photo} resizeMode="cover" style={styles.photo} /> : null}
            <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
              <Defs>
                <LinearGradient id="planHero" x1="0" y1="0" x2="1" y2="0"><Stop offset="0.3" stopColor={a} stopOpacity="1" /><Stop offset="0.7" stopColor={a} stopOpacity="0.25" /><Stop offset="1" stopColor={a} stopOpacity="0" /></LinearGradient>
                <LinearGradient id="planHeroB" x1="0" y1="0" x2="0" y2="1"><Stop offset="0.5" stopColor="#000000" stopOpacity="0" /><Stop offset="1" stopColor="#000000" stopOpacity="0.55" /></LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#planHero)" />
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#planHeroB)" />
            </Svg>
            <Ic size={30} color={ic} strokeWidth={2.2} />
            <Txt size={28} font="head" lh={1.15} spacing={-0.02} color="#FFF4E8" style={{ maxWidth: '70%' }}>{plan.name}</Txt>
            <Txt size={14} color="rgba(255,244,232,0.8)">{R_.planMetaLong(plan.weeks, plan.level, R_.focusName[plan.focus], !!plan.db)}</Txt>
            <Txt size={13.5} color="rgba(255,244,232,0.72)" lh={1.45}>{R_.focusAbout[plan.focus]}</Txt>
            <Press onPress={follow} to={0.97} style={[styles.follow, following && styles.following]} accessibilityLabel={following ? R_.planUnfollowA11y : R_.planFollow}>
              {following ? <Check size={18} color="#FFFFFF" strokeWidth={2.6} /> : null}
              <Txt size={15} font="bold" color={following ? '#FFFFFF' : '#000000'}>{following ? R_.planFollowingN(finished, total) : R_.planFollow}</Txt>
            </Press>
            {following ? <Txt size={12} color="rgba(255,244,232,0.62)" center>{R_.planTapUnfollow}</Txt> : null}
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
  hero: { borderRadius: 26, overflow: 'hidden', borderWidth: 1, padding: 20, gap: 10, minHeight: 300 },
  photo: { position: 'absolute', right: 0, top: 0, bottom: 0, width: '62%' },
  follow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 50, borderRadius: 25, backgroundColor: '#FFFFFF', marginTop: 6 },
  following: { backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  sess: { gap: 12, padding: 16, borderRadius: 22, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  tick: { width: 26, height: 26, borderRadius: 13, backgroundColor: EMBER, alignItems: 'center', justifyContent: 'center' },
  start: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: EMBER },
});
