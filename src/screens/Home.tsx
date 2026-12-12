// Home: a greeting over a small sky picture, then this week's rings (essential habits and your habits
// together), the three essential habits (workout, meditate, breathe) with a button to start each, and your
// own habits as slim cards with a checkbox. Tap a habit's name to edit it.
import { Dumbbell, Moon, Sun, Sunrise, Sunset, Wind } from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { GradText } from '../components/GradText';
import { Grad, Shine } from '../components/Grad';
import { HabitSheet } from '../components/HabitSheet';
import { Icon } from '../components/Icon';
import { MeditateIcon } from '../components/MeditateIcon';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { Label, Txt } from '../components/Txt';
import { content } from '../constants/content';
import { colors, VIOLET } from '../constants/theme';
import { CalmLog, GymData, Habit, Prefs, Tab } from '../constants/types';
import { greeting, nice, parse, today, WEEK, weekKeys } from '../helpers/dates';
import { countsFor, fin, isTask, repText, status, toggle } from '../helpers/habits';
import { useStore } from '../store';

const S = content.start;
const E = content.essentials;
const GREEN = '#22C55E';
const HEAD_GRAD = ['#D8B4FE', '#A855F7', '#7C3AED'];
// The greeting's colours: golden by day, amber at sunset, silver at night.
const GREET: Record<Time, { ic: string; stops: string[] }> = {
  morning: { ic: '#F5C04A', stops: ['#FDE68A', '#F5C04A', '#C98A1E'] },
  afternoon: { ic: '#F5C04A', stops: ['#FDE68A', '#F5C04A', '#C98A1E'] },
  evening: { ic: '#F59E0B', stops: ['#FDE68A', '#F59E0B', '#E06A2C'] },
  night: { ic: '#C9CDD6', stops: ['#F1F2F5', '#A3A8B4', '#5B606B'] },
};

// ---------- essential habits ----------
type EssId = 'workout' | 'meditate' | 'breathe';
const ESSENTIALS: { id: EssId; tab: Tab; tint: string; Ic: React.ComponentType<{ size?: number; color: string; strokeWidth?: number }> }[] = [
  { id: 'workout', tab: 'workout', Ic: Dumbbell, tint: '#FB923C' },
  { id: 'meditate', tab: 'meditate', Ic: MeditateIcon, tint: '#A5B4FC' },
  { id: 'breathe', tab: 'breathe', Ic: Wind, tint: '#60A5FA' },
];
// Done by a session that day: a workout logged, minutes meditated, minutes breathed.
const fromSession = (id: EssId, day: string, gym: GymData, calm: CalmLog) => {
  const c = calm[day];
  if (id === 'workout') return gym.hist.some((h) => h.d === day);
  if (id === 'breathe') return (c?.b || 0) > 0;
  return (c?.min || 0) - (c?.b || 0) > 0;
};
// A tick or untick by hand wins over the session; otherwise the session decides.
const handOf = (prefs: Prefs, day: string): Partial<Record<EssId, boolean>> => {
  const v = prefs.ess?.[day] as unknown;
  if (Array.isArray(v)) return Object.fromEntries(v.map((id) => [id, true])); // older saves kept a list
  return (v as Partial<Record<EssId, boolean>>) || {};
};
const essDone = (id: EssId, day: string, gym: GymData, calm: CalmLog, prefs: Prefs) => handOf(prefs, day)[id] ?? fromSession(id, day, gym, calm);

export function HomeScreen({ onOpen, onAddHabit, top, bottom }: { onOpen: (t: Tab) => void; onAddHabit: () => void; top: number; bottom: number }) {
  const { habits, setHabits, gym, calm, prefs, setPrefs, toast, celebrate, confirm } = useStore();
  const [editing, setEditing] = useState<Habit | null>(null);
  const [dayOpen, setDayOpen] = useState('');
  const [editMode, setEditMode] = useState(false); // shows a remove button on each of your habits // the day shown in the week's day sheet
  const g = greeting();
  const k = today();

  const setEss = (id: EssId, done: boolean) => {
    Vibration.vibrate(20);
    setPrefs((p) => {
      const ess = (p.ess || {}) as Record<string, unknown>;
      const day = { ...handOf(p, k), [id]: done };
      // keep about two months of hand ticks
      const keep = Object.keys(ess).sort().slice(-60).filter((d) => d !== k);
      p.ess = Object.fromEntries([...keep.map((d) => [d, ess[d]]), [k, day]]) as Prefs['ess'];
    });
  };
  const tickEssential = (id: EssId) => {
    const done = essDone(id, k, gym, calm, prefs);
    // unticking something a session logged asks first; the session itself stays in its log
    if (done && fromSession(id, k, gym, calm)) confirm({ title: E.untickTitle, text: E.untickText, ok: E.untickOk, onOk: () => setEss(id, false) });
    else setEss(id, !done);
  };

  const mine = habits.habits.filter((h) => !isTask(h)).map((h) => status(habits, h));
  const removeHabit = (h: Habit) => confirm({
    title: E.removeTitle(h.name), text: E.removeText, ok: E.removeOk, danger: true,
    onOk: () => setHabits((d) => { d.habits = d.habits.filter((x) => x.id !== h.id); }),
  });
  const tickHabit = (h: Habit) => {
    Vibration.vibrate(20);
    const next = JSON.parse(JSON.stringify(habits));
    const x = next.habits.find((y: Habit) => y.id === h.id);
    if (!x) return;
    const res = toggle(next, x);
    setHabits(() => next);
    if (res.msg) toast(res.msg);
    if (res.party) celebrate();
  };

  return (
    <View style={{ flex: 1 }}>
      <Scene time={g} top={top} />
      <ScrollView contentContainerStyle={[styles.wrap, { paddingTop: top, paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <View style={styles.eyebrow}>
            {g === 'morning' ? <Sunrise size={22} color={GREET[g].ic} /> : g === 'afternoon' ? <Sun size={22} color={GREET[g].ic} /> : g === 'evening' ? <Sunset size={22} color={GREET[g].ic} /> : <Moon size={22} color={GREET[g].ic} fill={GREET[g].ic} />}
            <GradText size={13} font="semibold" spacing={0.26} stops={GREET[g].stops}>{content.greet[g].toUpperCase()}</GradText>
          </View>
          <GradText size={32} font="head" lh={1.2} lead={S.hey.split(' ')[0] + ' '} stops={['#D8B4FE', '#A855F7', '#7C3AED']}>{S.hey.split(' ').slice(1).join(' ')}</GradText>
        </View>

        <View style={styles.section}>
          <Label>{E.thisWeek}</Label>
          <View style={styles.week}>
            {weekKeys().map((day) => {
              const future = day > k;
              const c = future ? { d: 0, n: 0 } : countsFor(habits, day);
              const ed = future ? 0 : ESSENTIALS.filter((e) => essDone(e.id, day, gym, calm, prefs)).length;
              return <Day key={day} day={day} isToday={day === k} future={future} d={c.d + ed} n={c.n + ESSENTIALS.length} onPress={() => setDayOpen(day)} />;
            })}
          </View>
        </View>

        <View style={styles.section}>
          <GradText size={22} font="head" trail={E.titleRest} stops={HEAD_GRAD}>{E.titleGrad}</GradText>
          {ESSENTIALS.map((e) => {
            const done = essDone(e.id, k, gym, calm, prefs);
            return (
              <View key={e.id} style={[styles.card, done && styles.cardDone]}>
                <Check done={done} label={E.items[e.id]} onPress={() => tickEssential(e.id)} />
                <Txt size={15} font="semibold" numberOfLines={2} style={{ flex: 1 }} color={done ? 'rgba(245,245,247,0.7)' : colors.fg}>{E.items[e.id]}</Txt>
                <Press onPress={() => onOpen(e.tab)} to={0.94} style={styles.go} accessibilityLabel={E.start[e.id]}>
                  <e.Ic size={15} color={e.tint} strokeWidth={2.2} />
                  <Txt size={13} font="semibold" color="#FFFFFF">{E.start[e.id]}</Txt>
                </Press>
              </View>
            );
          })}
        </View>

        <View style={styles.section}>
          <View style={styles.headRow}>
            <GradText size={22} font="head" trail={E.yoursRest} stops={HEAD_GRAD} style={{ flex: 1 }}>{E.yoursGrad}</GradText>
            {mine.length ? (
              <>
                <Press onPress={() => setEditMode(!editMode)} to={0.9} style={styles.square} accessibilityLabel={editMode ? E.doneEditing : E.editHabits}>
                  <View pointerEvents="none" style={[styles.squareFill, { opacity: editMode ? 1 : 0 }]} />
                  <Icon name={editMode ? 'check' : 'edit'} size={18} color={editMode ? '#0A0A0A' : colors.fg} width={2.4} />
                </Press>
                <Press onPress={onAddHabit} buzz to={0.9} style={styles.square} accessibilityLabel={E.add}>
                  <Grad radius={14} stops={VIOLET} />
                  <Icon name="plus" size={20} color="#FFFFFF" width={2.8} />
                </Press>
              </>
            ) : null}
          </View>
          {mine.map((s) => {
            const off = !s.due && !s.done;
            return (
              <View key={s.h.id} style={[styles.card, s.done && styles.cardDone, off && !editMode && { opacity: 0.6 }]}>
                {editMode ? null : <Check done={s.done} disabled={off} label={s.h.name} onPress={() => tickHabit(s.h)} />}
                <Press onPress={() => setEditing(s.h)} to={0.99} style={{ flex: 1, gap: 1 }} accessibilityLabel={E.edit(s.h.name)}>
                  <Txt size={15} font="semibold" numberOfLines={1} color={s.done ? 'rgba(245,245,247,0.7)' : colors.fg}>{s.h.name}</Txt>
                  {!s.done ? <Txt size={12} color={colors.muted} numberOfLines={1}>{s.tag || s.when || repText(s.h.rep)}</Txt> : null}
                </Press>
                {editMode ? (
                  <Press onPress={() => removeHabit(s.h)} to={0.9} style={styles.remove} accessibilityLabel={E.remove(s.h.name)}>
                    <Icon name="trash" size={17} color="#F87171" />
                  </Press>
                ) : null}
              </View>
            );
          })}
          {!mine.length ? (
            <>
              <Txt size={13} color={colors.muted}>{E.none}</Txt>
              <Press onPress={onAddHabit} buzz to={0.97} style={styles.add} accessibilityLabel={E.add}>
                <Grad radius={99} stops={VIOLET} />
                <Shine radius={99} alpha={0.4} />
                <Icon name="plus" size={18} color="#FFFFFF" width={2.6} />
                <Txt size={15} font="semibold" color="#FFFFFF">{E.add}</Txt>
              </Press>
            </>
          ) : null}
        </View>
      </ScrollView>
      {dayOpen ? (
        <Sheet onClose={() => setDayOpen('')} title={dayOpen === k ? E.today : nice(dayOpen)}>
          <View style={{ gap: 8 }}>
            <Txt size={13} font="semibold" color={colors.muted}>{E.title}</Txt>
            {ESSENTIALS.map((e) => <DayRow key={e.id} name={E.items[e.id]} done={essDone(e.id, dayOpen, gym, calm, prefs)} />)}
          </View>
          <View style={{ gap: 8 }}>
            <Txt size={13} font="semibold" color={colors.muted}>{E.yours}</Txt>
            {habits.habits.filter((h) => !isTask(h)).length
              ? habits.habits.filter((h) => !isTask(h)).map((h) => <DayRow key={h.id} name={h.name} done={fin(h, dayOpen)} />)
              : <Txt size={13} color={colors.muted}>{E.none}</Txt>}
          </View>
        </Sheet>
      ) : null}
      {editing ? <HabitSheet key={editing.id} habit={editing} task={false} onClose={() => setEditing(null)} /> : null}
    </View>
  );
}

// One line in the day sheet: done or not.
function DayRow({ name, done }: { name: string; done: boolean }) {
  return (
    <View style={styles.dayRow}>
      <View style={[styles.dot, done && styles.checkOn]}>{done ? <Icon name="check" size={12} color="#FFFFFF" width={3.2} /> : null}</View>
      <Txt size={14} font="medium" color={done ? colors.fg : colors.muted} style={{ flex: 1 }} numberOfLines={1}>{name}</Txt>
      <Txt size={12} font="semibold" color={done ? GREEN : colors.faint}>{done ? E.doneWord : E.notDone}</Txt>
    </View>
  );
}

function Check({ done, disabled, label, onPress }: { done: boolean; disabled?: boolean; label: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} disabled={disabled} to={0.85} hitSlop={8} style={styles.check} accessibilityRole="checkbox" accessibilityState={{ checked: done, disabled: !!disabled }} accessibilityLabel={label}>
      {/* an empty ring, and a full green circle with a tick that fades in over it when done */}
      <View pointerEvents="none" style={styles.checkRing} />
      <View pointerEvents="none" style={[styles.checkFill, { opacity: done ? 1 : 0 }]}>
        <Icon name="check" size={15} color="#FFFFFF" width={3.2} />
      </View>
    </Press>
  );
}

// One day of the week: its name and date, and a ring that fills as that day's habits get done.
function Day({ day, isToday, future, d, n, onPress }: { day: string; isToday: boolean; future: boolean; d: number; n: number; onPress: () => void }) {
  const full = n > 0 && d >= n, pct = n ? Math.min(1, d / n) : 0;
  const date = parse(day);
  return (
    <Press onPress={onPress} disabled={future} to={0.94} style={[styles.day, isToday && styles.dayNow, future && { opacity: 0.45 }]} accessibilityLabel={E.dayLabel(nice(day), d, n)}>
      <Txt size={12} font="semibold" color={isToday ? colors.fg : colors.muted}>{WEEK[date.getDay()]}</Txt>
      <Txt size={14} font="semibold">{String(date.getDate())}</Txt>
      <Svg width={26} height={26} viewBox="0 0 36 36">
        <Circle cx={18} cy={18} r={15} stroke="rgba(255,255,255,0.1)" strokeWidth={4} fill={full ? GREEN : 'none'} />
        {pct > 0 && !full ? <Circle cx={18} cy={18} r={15} stroke={GREEN} strokeWidth={4} fill="none" strokeLinecap="round" strokeDasharray={`${pct * 94.2} 94.2`} transform="rotate(-90 18 18)" /> : null}
        {full ? <Path d="m11 18.5 4.5 4.5 9.5-9.5" stroke="#FFFFFF" strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
      </Svg>
    </Press>
  );
}

// The picture behind the greeting, by time of day: a rising sun in the morning, a high sun with clouds in
// the afternoon, a low moon in a dusky sky in the evening, and a moon with stars at night, over hills.
type Time = 'morning' | 'afternoon' | 'evening' | 'night';
const SKY: Record<Time, { sky: string; orbA: string; orbB: string; halo: string; hill: string; front: string; cy: number }> = {
  morning: { sky: '#8A8A8A', orbA: '#FFFFFF', orbB: '#CFCFCF', halo: '#E5E5E5', hill: '#2E2E2E', front: '#0A0A0A', cy: 92 },
  afternoon: { sky: '#8A8A8A', orbA: '#FFFFFF', orbB: '#D6D6D6', halo: '#EDEDED', hill: '#2A2A2A', front: '#0A0A0A', cy: 48 },
  evening: { sky: '#6E6E6E', orbA: '#F5F5F5', orbB: '#BDBDBD', halo: '#DADADA', hill: '#262626', front: '#080808', cy: 80 },
  night: { sky: '#5A5A5A', orbA: '#FFFFFF', orbB: '#BFBFBF', halo: '#E8E8E8', hill: '#232323', front: '#060606', cy: 58 },
};
function Scene({ time, top }: { time: Time; top: number }) {
  const { width } = useWindowDimensions();
  const w = width, h = top + 230, c = SKY[time], ox = w * 0.84, oy = top + c.cy;
  const day = time === 'morning' || time === 'afternoon';
  const stars = [[0.55, 18], [0.62, 70], [0.7, 30], [0.76, 110], [0.93, 20], [0.97, 84], [0.6, 128]];
  return (
    <Svg pointerEvents="none" width={w} height={h} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="sky" cx="82%" cy="30%" r="70%">
          <Stop offset="0" stopColor={c.sky} stopOpacity={0.22} />
          <Stop offset="1" stopColor={c.sky} stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={c.halo} stopOpacity="0.6" />
          <Stop offset="1" stopColor={c.halo} stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="orb" cx="40%" cy="38%" r="65%">
          <Stop offset="0" stopColor={c.orbA} />
          <Stop offset="1" stopColor={c.orbB} />
        </RadialGradient>
        <LinearGradient id="hill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c.hill} stopOpacity="0.9" />
          <Stop offset="1" stopColor={c.front} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect width={w} height={h} fill="url(#sky)" />
      {!day ? stars.map(([x, y], i) => <Circle key={i} cx={w * x} cy={top + y} r={i % 3 ? 1.2 : 1.8} fill="#FFFFFF" opacity={time === 'night' ? 0.8 : 0.45} />) : null}
      <Circle cx={ox} cy={oy} r={day ? 90 : 78} fill="url(#halo)" />
      {day ? Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <Path key={i} d={`M ${ox + Math.cos(a) * 46} ${oy + Math.sin(a) * 46} L ${ox + Math.cos(a) * 58} ${oy + Math.sin(a) * 58}`} stroke={c.orbB} strokeWidth={3} strokeLinecap="round" opacity={0.7} />;
      }) : null}
      <Circle cx={ox} cy={oy} r={36} fill="url(#orb)" />
      {!day ? <><Circle cx={ox - 10} cy={oy - 10} r={6} fill={c.orbB} opacity={0.5} /><Circle cx={ox + 12} cy={oy + 10} r={8} fill={c.orbB} opacity={0.4} /><Circle cx={ox + 6} cy={oy - 16} r={3.5} fill={c.orbB} opacity={0.45} /></> : null}
      {time === 'afternoon' ? <Path d={`M ${w * 0.6} ${top + 96} q 10 -18 28 -10 q 10 -16 28 -4 q 18 -2 18 14 z`} fill="#E5E5E5" opacity={0.55} /> : null}
      {time === 'morning' ? <Path d={`M ${w * 0.56} ${top + 60} q 8 -14 22 -8 q 8 -12 22 -3 q 14 -1 14 11 z`} fill="#E5E5E5" opacity={0.5} /> : null}
      <Path d={`M ${w * 0.45} ${top + 190} L ${w * 0.66} ${top + 122} L ${w * 0.78} ${top + 150} L ${w * 0.92} ${top + 104} L ${w} ${top + 130} L ${w} ${h} L ${w * 0.45} ${h} Z`} fill="url(#hill)" />
      {[0.86, 0.9, 0.95, 0.99].map((x, i) => {
        const bx = w * x, by = top + 152 + i * 6, hh = 46 + (i % 2) * 18;
        return <Path key={x} d={`M ${bx} ${by - hh} L ${bx - 9} ${by} L ${bx + 9} ${by} Z`} fill={c.front} opacity={0.9} />;
      })}
    </Svg>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, gap: 26, paddingHorizontal: 20 },
  head: { gap: 6 },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  section: { gap: 10 },
  week: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: 18, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  dayNow: { borderColor: 'rgba(255,255,255,0.5)' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  cardDone: { backgroundColor: 'rgba(34,197,94,0.08)', borderColor: 'rgba(34,197,94,0.3)' },
  check: { width: 28, height: 28 },
  checkRing: { ...StyleSheet.absoluteFillObject, borderRadius: 14, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  checkOn: { backgroundColor: GREEN, borderColor: GREEN },
  checkFill: { ...StyleSheet.absoluteFillObject, borderRadius: 14, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center' },
  go: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 14, borderRadius: 99, backgroundColor: '#000000', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)' },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  square: { width: 40, height: 40, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#141417', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  squareFill: { ...StyleSheet.absoluteFillObject, backgroundColor: '#F5F5F7' },
  remove: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(248,113,113,0.12)' },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: 99, marginTop: 4 },
});
