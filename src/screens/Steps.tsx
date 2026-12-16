// Steps: log how many steps you walked today by hand. A ring against your daily goal with distance and
// calories, quick add buttons, this week's bars, and a goal you can change.
import { Footprints } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Dialog } from '../components/Dialog';
import { Grad } from '../components/Grad';
import { Obsidian } from '../components/Obsidian';
import { Press } from '../components/Press';
import { Label, Txt } from '../components/Txt';
import { Btn } from '../components/ui';
import { content } from '../constants/content';
import { colors, font } from '../constants/theme';
import { addDays, fmtK, parse, today, WEEK } from '../helpers/dates';
import { useStore } from '../store';

const P = content.steps;
const TINT = '#34D399';
const STOPS = ['#A7F3D0', '#34D399', '#059669'];
const GOALS = [6000, 8000, 10000, 12000];
const QUICK = [500, 1000, 2500];

export const stepsOn = (steps: Record<string, number> | undefined, d: string) => steps?.[d] || 0;

// Set today's total, or add to it. Also used for an earlier day from the week bars.
function StepsDialog({ day, onClose }: { day: string; onClose: () => void }) {
  const { gym, setGym, toast } = useStore();
  const now = stepsOn(gym.steps, day);
  const [v, setV] = useState(now ? String(now) : '');
  const n = Math.min(100000, Math.round(Number(v) || 0));
  const save = () => {
    setGym((g) => { g.steps = { ...(g.steps || {}) }; if (n) g.steps[day] = n; else delete g.steps[day]; });
    toast(n ? P.saved(fmtK(n)) : P.cleared);
    onClose();
  };
  return (
    <Dialog onClose={onClose} eyebrow={day === today() ? P.today : WEEK[parse(day).getDay()]} title={P.logTitle}>
      <View style={styles.inBox}>
        <Footprints size={20} color={TINT} strokeWidth={2.2} />
        <TextInput value={v} onChangeText={(x) => setV(x.replace(/[^0-9]/g, '').slice(0, 6))} placeholder="0" placeholderTextColor={colors.faint}
          keyboardType="number-pad" autoFocus selectionColor={TINT} cursorColor={TINT} style={styles.input} accessibilityLabel={P.logTitle} maxFontSizeMultiplier={1.3} />
        <Txt size={14} color={colors.muted}>{P.unit}</Txt>
      </View>
      <View style={styles.quick}>
        {QUICK.map((q) => (
          <Press key={q} to={0.95} onPress={() => setV(String(n + q))} style={styles.qBtn} accessibilityLabel={`+${q}`}>
            <Txt size={13.5} font="semibold" color={TINT}>+{fmtK(q)}</Txt>
          </Press>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Btn label={content.common.cancel} kind="ghost" onPress={onClose} style={{ flex: 1 }} />
        <Btn label={P.save} onPress={save} style={{ flex: 1.4 }} />
      </View>
    </Dialog>
  );
}

export function StepsScreen({ log, bottom }: { log: number; bottom: number }) {
  const { gym, setGym, profile } = useStore();
  const [edit, setEdit] = useState<string | null>(null);
  const [goalOpen, setGoalOpen] = useState(false);
  const t = today();
  useEffect(() => { if (log) setEdit(t); }, [log]); // eslint-disable-line react-hooks/exhaustive-deps

  const goal = gym.stepGoal || 8000;
  const now = stepsOn(gym.steps, t);
  const pct = Math.min(1, now / goal);
  const km = (now * 0.00076).toFixed(1);
  const kcal = Math.round(now * 0.04 * ((profile.weightKg || 70) / 70));
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const vals = days.map((d) => stepsOn(gym.steps, d));
  const logged = vals.filter(Boolean);
  const avg = logged.length ? Math.round(logged.reduce((a, b) => a + b, 0) / logged.length) : 0;
  const max = Math.max(goal, ...vals);
  const add = (q: number) => setGym((g) => { g.steps = { ...(g.steps || {}) }; g.steps[t] = Math.min(100000, (g.steps[t] || 0) + q); });

  const R = 78, C = 2 * Math.PI * R;
  return (
    <>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, { alignItems: 'center' }]}>
          <Obsidian />
          <Press to={0.98} onPress={() => setEdit(t)} style={styles.ring} accessibilityLabel={P.logTitle}>
            <Svg width={180} height={180} style={StyleSheet.absoluteFill}>
              <Circle cx={90} cy={90} r={R} stroke="rgba(255,255,255,0.07)" strokeWidth={12} fill="none" />
              <Circle cx={90} cy={90} r={R} stroke={TINT} strokeWidth={12} fill="none" strokeLinecap="round"
                strokeDasharray={`${C}`} strokeDashoffset={C * (1 - pct)} transform="rotate(-90 90 90)" opacity={now ? 1 : 0} />
            </Svg>
            <Footprints size={20} color={TINT} strokeWidth={2.2} />
            <Txt size={34} font="display" spacing={-0.03}>{fmtK(now)}</Txt>
            <Txt size={12} color={colors.muted}>{P.ofGoal(fmtK(goal))}</Txt>
          </Press>
          <View style={styles.stats}>
            <View style={styles.stat}><Txt size={17} font="display">{km}</Txt><Txt size={11.5} color={colors.muted}>{P.km}</Txt></View>
            <View style={styles.statLine} />
            <View style={styles.stat}><Txt size={17} font="display">{kcal}</Txt><Txt size={11.5} color={colors.muted}>{P.kcal}</Txt></View>
            <View style={styles.statLine} />
            <Press to={0.95} onPress={() => setGoalOpen(true)} style={styles.stat} accessibilityLabel={P.goalTitle}><Txt size={17} font="display" color={TINT}>{fmtK(goal)}</Txt><Txt size={11.5} color={colors.muted}>{P.goal}</Txt></Press>
          </View>
          <View style={styles.quick}>
            {QUICK.map((q) => (
              <Press key={q} to={0.95} onPress={() => add(q)} style={styles.qBtn} accessibilityLabel={P.addN(fmtK(q))}>
                <Txt size={13.5} font="semibold" color={TINT}>+{fmtK(q)}</Txt>
              </Press>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Obsidian />
          <View style={styles.head}>
            <Label>{P.week}</Label>
            <Txt size={13} font="bold" color={colors.muted}>{avg ? P.avg(fmtK(avg)) : ''}</Txt>
          </View>
          <View style={styles.bars}>
            {days.map((d, i) => (
              <Press key={d} onPress={() => setEdit(d)} style={styles.barCol} accessibilityLabel={`${WEEK[parse(d).getDay()]} ${fmtK(vals[i])}`}>
                <View style={styles.barTrack}>
                  <View pointerEvents="none" style={[styles.goalLine, { bottom: `${Math.round((goal / max) * 100)}%` }]} />
                  <View style={[styles.bar, { height: `${Math.round((vals[i] / max) * 100)}%`, opacity: vals[i] ? 1 : 0 }]}><Grad radius={8} stops={STOPS} x1={0} y1={0} x2={0} y2={1} /></View>
                </View>
                <Txt size={11} font={d === t ? 'bold' : 'medium'} color={d === t ? colors.fg : colors.muted}>{WEEK[parse(d).getDay()].slice(0, 2)}</Txt>
              </Press>
            ))}
          </View>
          <Txt size={12} color={colors.faint}>{P.hint}</Txt>
        </View>
      </ScrollView>
      {edit ? <StepsDialog day={edit} onClose={() => setEdit(null)} /> : null}
      {goalOpen ? (
        <Dialog onClose={() => setGoalOpen(false)} eyebrow={P.goal} title={P.goalTitle}>
          <View style={styles.quick}>
            {GOALS.map((x) => {
              const on = x === goal;
              return (
                <Press key={x} to={0.95} onPress={() => { setGym((g) => { g.stepGoal = x; }); setGoalOpen(false); }} style={[styles.qBtn, on && { backgroundColor: TINT, borderColor: TINT }]} accessibilityLabel={fmtK(x)}>
                  <Txt size={13.5} font="semibold" color={on ? '#04261A' : colors.fg}>{fmtK(x)}</Txt>
                </Press>
              );
            })}
          </View>
        </Dialog>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 4, gap: 14 },
  card: { gap: 14, padding: 18, borderRadius: 26, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  ring: { width: 180, height: 180, alignItems: 'center', justifyContent: 'center', gap: 2 },
  stats: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statLine: { width: 1, height: 28, backgroundColor: colors.line },
  quick: { flexDirection: 'row', gap: 8, alignSelf: 'stretch' },
  qBtn: { flex: 1, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(52,211,153,0.08)', borderWidth: 1, borderColor: 'rgba(52,211,153,0.3)' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bars: { flexDirection: 'row', gap: 8, height: 150 },
  barCol: { flex: 1, alignItems: 'center', gap: 6 },
  barTrack: { flex: 1, width: '100%', justifyContent: 'flex-end', borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.05)', overflow: 'hidden' },
  bar: { width: '100%', borderRadius: 10, overflow: 'hidden' },
  goalLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: 'rgba(52,211,153,0.4)' },
  inBox: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 60, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.surf2, borderWidth: 1, borderColor: 'rgba(52,211,153,0.4)' },
  input: { flex: 1, color: colors.fg, fontFamily: font.display, fontSize: 24, paddingVertical: 0 },
});
