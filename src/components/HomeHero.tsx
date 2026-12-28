// The compact hero at the top of Home: this week, Monday to Sunday, with a check on each day you did
// something (a workout round or walk on Workout; a session on Meditate or Breathe). A curved bottom and a
// soft sheen in the tab's accent, ember on Workout.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { parse, today, weekKeys } from '../helpers/dates';
import { Icon } from './Icon';
import { Txt } from './Txt';

const H = content.weekHero;
const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
export const HERO_H = 118;

export function HomeHero({ accent, done, stat, id }: { accent: string; done: (k: string) => boolean; stat?: string; id: string }) {
  const days = weekKeys();
  const t = today();
  const n = days.filter(done).length;
  return (
    <View style={styles.hero}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <RadialGradient id={id + 'Sheen'} cx="88%" cy="-10%" rx="70%" ry="120%">
            <Stop offset="0" stopColor={accent} stopOpacity={0.42} /><Stop offset="0.45" stopColor={accent} stopOpacity={0.12} /><Stop offset="1" stopColor={accent} stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id={id + 'Gloss'} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.08} /><Stop offset="0.4" stopColor="#FFFFFF" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width="100%" height="100%" fill="#0D0D0F" />
        <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${id}Sheen)`} />
        <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${id}Gloss)`} />
      </Svg>
      <View style={styles.top}>
        <Txt size={11.5} font="headMed" color={accent} spacing={0.12}>{H.thisWeek}</Txt>
        <Txt size={12.5} color={colors.muted}>{(n ? H.days(n) : H.none) + (stat ? ` · ${stat}` : '')}</Txt>
      </View>
      <View style={styles.days} accessibilityLabel={H.daysA(n)}>
        {days.map((k, i) => {
          const d = done(k), isToday = k === t, future = parse(k) > parse(t);
          return (
            <View key={k} style={styles.day}>
              <Txt size={11} font={isToday ? 'semibold' : 'medium'} color={isToday ? colors.fg : colors.faint}>{LETTERS[i]}</Txt>
              <View style={[styles.dot,
                d ? { backgroundColor: accent, borderColor: accent, boxShadow: `0px 0px 14px 0px ${accent}66` }
                  : isToday ? { borderColor: accent, borderWidth: 1.5 }
                  : future ? { borderColor: 'rgba(255,255,255,0.08)', borderStyle: 'dashed' } : null]}>
                {d ? <Icon name="check" size={14} color="#000000" /> : isToday ? <View style={[styles.pip, { backgroundColor: accent }]} /> : null}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { width: '100%', height: HERO_H, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 18, gap: 12, overflow: 'hidden',
    borderTopLeftRadius: 22, borderTopRightRadius: 22, borderBottomLeftRadius: 44, borderBottomRightRadius: 44, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: 6 },
  dot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', backgroundColor: 'rgba(255,255,255,0.04)' },
  pip: { width: 6, height: 6, borderRadius: 3 },
});
