// The compact hero at the top of Home: a greeting, today's progress toward a daily goal as a big number and a
// ring, and three small stats. A curved bottom and a soft sheen in the tab's accent (ember on Workout). The
// sheen is drawn in pixels from the card's measured size, so it never stretches.
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { fmtK, greeting } from '../helpers/dates';
import { Txt } from './Txt';

export const HERO_H = 150;
const RING = 76;

export type HeroStat = { label: string; value: string };
export function HomeHero({ accent, id, title, value, unit, goal, stats }: { accent: string; id: string; title: string; value: number; unit: string; goal: number; stats: HeroStat[] }) {
  const [w, setW] = useState(0);
  const frac = goal > 0 ? Math.min(1, value / goal) : 0;
  const r = (RING - 8) / 2, len = 2 * Math.PI * r;
  return (
    <View style={styles.hero} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w ? (
        <Svg style={StyleSheet.absoluteFill} width={w} height={HERO_H}>
          <Defs>
            <RadialGradient id={id + 'Sheen'} gradientUnits="userSpaceOnUse" cx={w * 0.86} cy={-HERO_H * 0.25} r={w * 0.62}>
              <Stop offset="0" stopColor={accent} stopOpacity={0.5} /><Stop offset="0.4" stopColor={accent} stopOpacity={0.16} /><Stop offset="1" stopColor={accent} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id={id + 'Low'} gradientUnits="userSpaceOnUse" cx={w * 0.08} cy={HERO_H * 1.15} r={w * 0.45}>
              <Stop offset="0" stopColor={accent} stopOpacity={0.14} /><Stop offset="1" stopColor={accent} stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id={id + 'Gloss'} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={w * 0.5} y2={HERO_H}>
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.09} /><Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={w} height={HERO_H} fill="#0C0C0E" />
          <Rect x={0} y={0} width={w} height={HERO_H} fill={`url(#${id}Sheen)`} />
          <Rect x={0} y={0} width={w} height={HERO_H} fill={`url(#${id}Low)`} />
          <Rect x={0} y={0} width={w} height={HERO_H} fill={`url(#${id}Gloss)`} />
        </Svg>
      ) : null}
      <View style={styles.row}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size={12.5} color={colors.muted}>{content.greet[greeting()]}</Txt>
          <Txt size={11.5} font="headMed" color={accent} spacing={0.12}>{title}</Txt>
          <View style={styles.big}>
            <Txt size={34} font="light">{fmtK(value)}</Txt>
            <Txt size={13} color={colors.muted} style={{ marginBottom: 6 }}>{`/ ${fmtK(goal)} ${unit}`}</Txt>
          </View>
        </View>
        {/* the ring: today against the goal */}
        <View style={{ width: RING, height: RING, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`${Math.round(frac * 100)}%`}>
          <Svg width={RING} height={RING} style={[StyleSheet.absoluteFill, { transform: [{ rotate: '-90deg' }] }]}>
            <Circle cx={RING / 2} cy={RING / 2} r={r} stroke="rgba(255,255,255,0.1)" strokeWidth={7} fill="none" />
            {frac > 0 ? <Circle cx={RING / 2} cy={RING / 2} r={r} stroke={accent} strokeWidth={7} fill="none" strokeLinecap="round" strokeDasharray={`${len * frac} ${len}`} /> : null}
          </Svg>
          <Txt size={15} font="headMed">{`${Math.round(frac * 100)}%`}</Txt>
        </View>
      </View>
      <View style={styles.stats}>
        {stats.map((s, i) => (
          <React.Fragment key={s.label}>
            {i ? <View style={styles.rule} /> : null}
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Txt size={15} font="headMed">{s.value}</Txt>
              <Txt size={11} color={colors.faint}>{s.label}</Txt>
            </View>
          </React.Fragment>
        ))}
      </View>
    </View>
  );
}

// Days in a row with activity, counting back from today (or from yesterday, if today has nothing yet).
export function streak(done: (k: string) => boolean, today: string, addDays: (k: string, n: number) => string) {
  let k = done(today) ? today : addDays(today, -1), n = 0;
  while (done(k) && n < 366) { n++; k = addDays(k, -1); }
  return n;
}

const styles = StyleSheet.create({
  hero: { width: '100%', height: HERO_H, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 14, justifyContent: 'space-between', overflow: 'hidden', backgroundColor: '#0C0C0E',
    borderTopLeftRadius: 24, borderTopRightRadius: 24, borderBottomLeftRadius: 48, borderBottomRightRadius: 48, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  big: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  stats: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10 },
  rule: { width: 1, height: 22, backgroundColor: 'rgba(255,255,255,0.1)' },
});
