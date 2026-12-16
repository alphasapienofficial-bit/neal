// Steps, as a sheet: type today's total (or tap +500, +1,000, +2,500), see it against your goal, change the
// goal, and this week's bars. Steps are logged by hand.
import { Footprints } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { Label, Txt } from '../components/Txt';
import { Btn } from '../components/ui';
import { content } from '../constants/content';
import { colors, font } from '../constants/theme';
import { addDays, fmtK, parse, today, WEEK } from '../helpers/dates';
import { useStore } from '../store';

const P = content.steps;
export const STEPS_TINT = '#34D399';
const TINT = STEPS_TINT;
const GOALS = [6000, 8000, 10000, 12000];
const QUICK = [500, 1000, 2500];

export const stepsOn = (steps: Record<string, number> | undefined, d: string) => steps?.[d] || 0;

export function StepsSheet({ onClose }: { onClose: () => void }) {
  const { gym, setGym, toast, profile } = useStore();
  const t = today();
  const now = stepsOn(gym.steps, t);
  const [v, setV] = useState(now ? String(now) : '');
  const n = Math.min(100000, Math.round(Number(v) || 0));
  const goal = gym.stepGoal || 8000;
  const pct = Math.min(1, n / goal);
  const km = (n * 0.00076).toFixed(1);
  const kcal = Math.round(n * 0.04 * ((profile.weightKg || 70) / 70));
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const vals = days.map((d) => (d === t ? n : stepsOn(gym.steps, d)));
  const max = Math.max(goal, ...vals);
  const save = (close: () => void) => {
    setGym((g) => { g.steps = { ...(g.steps || {}) }; if (n) g.steps[t] = n; else delete g.steps[t]; });
    toast(n ? P.saved(fmtK(n)) : P.cleared);
    close();
  };
  return (
    <Sheet onClose={onClose} eyebrow={P.today} title={P.logTitle} footer={(close) => <Btn label={P.save} onPress={() => save(close)} />}>
      <View style={{ gap: 14 }}>
        <View style={styles.inBox}>
          <Footprints size={20} color={TINT} strokeWidth={2.2} />
          <TextInput value={v} onChangeText={(x) => setV(x.replace(/[^0-9]/g, '').slice(0, 6))} placeholder="0" placeholderTextColor={colors.faint}
            keyboardType="number-pad" selectionColor={TINT} cursorColor={TINT} style={styles.input} accessibilityLabel={P.logTitle} maxFontSizeMultiplier={1.3} />
          <Txt size={14} color={colors.muted}>{P.unit}</Txt>
        </View>
        <View style={styles.row}>
          {QUICK.map((q) => (
            <Press key={q} to={0.95} onPress={() => setV(String(n + q))} style={styles.qBtn} accessibilityLabel={P.addN(fmtK(q))}>
              <Txt size={13.5} font="semibold" color={TINT}>+{fmtK(q)}</Txt>
            </Press>
          ))}
        </View>
        <View style={{ gap: 8 }}>
          <View style={styles.bar}><View style={[styles.fill, { width: `${Math.round(pct * 100)}%` }]} /></View>
          <View style={styles.stats}>
            <Txt size={12.5} color={colors.muted}>{P.ofGoal(fmtK(goal))}</Txt>
            <Txt size={12.5} color={colors.muted}>{`${km} ${P.km} · ${kcal} ${P.kcal}`}</Txt>
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <Label>{P.goalTitle}</Label>
          <View style={styles.row}>
            {GOALS.map((x) => {
              const on = x === goal;
              return (
                <Press key={x} to={0.95} onPress={() => setGym((g) => { g.stepGoal = x; })} style={[styles.qBtn, on && { backgroundColor: TINT, borderColor: TINT }]} accessibilityLabel={fmtK(x)}>
                  <Txt size={13} font="semibold" color={on ? '#04261A' : colors.fg}>{fmtK(x)}</Txt>
                </Press>
              );
            })}
          </View>
        </View>
        <View style={styles.strip}>
          <Label>{P.week}</Label>
          <View style={styles.bars}>
            {days.map((d, i) => (
              <View key={d} style={styles.barCol}>
                <View style={styles.barTrack}><View style={[styles.wbar, { height: `${Math.round((vals[i] / max) * 100)}%`, opacity: vals[i] ? 1 : 0 }]} /></View>
                <Txt size={10.5} font={d === t ? 'bold' : 'medium'} color={d === t ? colors.fg : colors.muted}>{WEEK[parse(d).getDay()].slice(0, 2)}</Txt>
              </View>
            ))}
          </View>
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  inBox: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 60, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.surf2, borderWidth: 1, borderColor: 'rgba(52,211,153,0.4)' },
  input: { flex: 1, color: colors.fg, fontFamily: font.display, fontSize: 24, paddingVertical: 0 },
  row: { flexDirection: 'row', gap: 8 },
  qBtn: { flex: 1, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(52,211,153,0.08)', borderWidth: 1, borderColor: 'rgba(52,211,153,0.3)' },
  bar: { height: 8, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 99, backgroundColor: TINT },
  stats: { flexDirection: 'row', justifyContent: 'space-between' },
  strip: { gap: 10, padding: 14, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  bars: { flexDirection: 'row', gap: 8, height: 90 },
  barCol: { flex: 1, alignItems: 'center', gap: 6 },
  barTrack: { flex: 1, width: '100%', justifyContent: 'flex-end', borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.05)', overflow: 'hidden' },
  wbar: { width: '100%', borderRadius: 8, backgroundColor: TINT },
});
