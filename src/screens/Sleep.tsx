// Sleep: log when you went to bed and woke up. A glass card for last night, this week's bars and the average.
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Moon, Sunrise } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Sheet } from '../components/Sheet';
import { Grad } from '../components/Grad';
import { Obsidian } from '../components/Obsidian';
import { Press } from '../components/Press';
import { Label, Txt } from '../components/Txt';
import { Btn } from '../components/ui';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { addDays, clock, pad, parse, today, WEEK } from '../helpers/dates';
import { useStore } from '../store';

const Z = content.sleep;
const GOAL = 8 * 60;

// Minutes asleep from bed to wake, crossing midnight when needed.
export const sleptMin = (bed: string, wake: string) => {
  const [bh, bm] = bed.split(':').map(Number), [wh, wm] = wake.split(':').map(Number);
  let m = wh * 60 + wm - (bh * 60 + bm);
  if (m <= 0) m += 24 * 60;
  return m;
};
export const fmtHM = (m: number) => `${Math.floor(m / 60)}h ${pad(m % 60)}m`;

// This week's nights as small bars, with the average.
function WeekStrip() {
  const { sleep } = useStore();
  const t = today();
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const mins = days.map((d) => (sleep[d] ? sleptMin(sleep[d].bed, sleep[d].wake) : 0));
  const logged = mins.filter(Boolean);
  const avg = logged.length ? Math.round(logged.reduce((a, b) => a + b, 0) / logged.length) : 0;
  const max = Math.max(GOAL + 60, ...mins);
  return (
    <View style={styles.strip}>
      <View style={styles.head}>
        <Label>{Z.week}</Label>
        <Txt size={12.5} font="bold" color={colors.muted}>{avg ? Z.avg(fmtHM(avg)) : ''}</Txt>
      </View>
      <View style={[styles.bars, { height: 90 }]}>
        {days.map((d, i) => (
          <View key={d} style={styles.barCol}>
            <View style={styles.barTrack}><View style={[styles.bar, { height: `${Math.round((mins[i] / max) * 100)}%`, opacity: mins[i] ? 1 : 0, backgroundColor: '#22D3EE' }]} /></View>
            <Txt size={10.5} font={d === t ? 'bold' : 'medium'} color={d === t ? colors.fg : colors.muted}>{WEEK[parse(d).getDay()].slice(0, 2)}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

// Log one night: bed and wake times, then Save. Used on the Sleep screen and from Home's "Log sleep".
export function SleepLogDialog({ day, onClose }: { day?: string; onClose: () => void }) {
  const { sleep, setSleep, toast } = useStore();
  const t = today(), d = day || t;
  const [edit, setEdit] = useState({ bed: sleep[d]?.bed || '23:00', wake: sleep[d]?.wake || '07:00' });
  const pick = (which: 'bed' | 'wake') => {
    const [h, m] = edit[which].split(':').map(Number);
    const v = new Date(); v.setHours(h, m, 0, 0);
    DateTimePickerAndroid.open({ value: v, mode: 'time', is24Hour: false, onChange: (e, x) => {
      if (e.type === 'set' && x) setEdit((o) => ({ ...o, [which]: `${pad(x.getHours())}:${pad(x.getMinutes())}` }));
    } });
  };
  // Clear: back to the usual times, and the saved night (if any) is removed.
  // Clear removes that night and closes the sheet, so the default 23:00 to 07:00 times never look like a saved night
  const clear = (close: () => void) => {
    setSleep((s) => { delete s[d]; });
    toast(Z.cleared);
    close();
  };
  const save = (close: () => void) => {
    setSleep((s) => { s[d] = { bed: edit.bed, wake: edit.wake }; });
    toast(Z.total(fmtHM(sleptMin(edit.bed, edit.wake))));
    close();
  };
  return (
    <Sheet onClose={onClose} eyebrow={Z.title} title={d === t ? Z.logLast : Z.logFor(d)} footer={(close) => (
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {sleep[d] ? <Btn label={Z.clear} kind="ghost" onPress={() => clear(close)} style={{ flex: 1 }} /> : null}
        <Btn label={Z.save} onPress={() => save(close)} style={{ flex: 1.4 }} />
      </View>
    )}>
      <View style={styles.pair}>
        <Press onPress={() => pick('bed')} style={styles.box}>
          <Moon size={18} color={'#FDFDFD'} />
          <Txt size={12} color={colors.muted}>{Z.bed}</Txt>
          <Txt size={20} font="display">{clock(edit.bed)}</Txt>
        </Press>
        <Press onPress={() => pick('wake')} style={styles.box}>
          <Sunrise size={18} color={'#FBBF24'} />
          <Txt size={12} color={colors.muted}>{Z.wake}</Txt>
          <Txt size={20} font="display">{clock(edit.wake)}</Txt>
        </Press>
      </View>
      <Txt size={14} center color={colors.muted}>{Z.total(fmtHM(sleptMin(edit.bed, edit.wake)))}</Txt>
      <WeekStrip />
    </Sheet>
  );
}

export function SleepScreen({ log, bottom }: { log: number; bottom: number }) {
  const { sleep } = useStore();
  const [edit, setEdit] = useState<{ d: string } | null>(null);
  const t = today();
  const open = (d = t) => setEdit({ d });
  useEffect(() => { if (log) open(); }, [log]); // eslint-disable-line react-hooks/exhaustive-deps

  const last = sleep[t] || sleep[addDays(t, -1)];
  const lastMin = last ? sleptMin(last.bed, last.wake) : 0;
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const mins = days.map((d) => (sleep[d] ? sleptMin(sleep[d].bed, sleep[d].wake) : 0));
  const logged = mins.filter(Boolean);
  const avg = logged.length ? Math.round(logged.reduce((a, b) => a + b, 0) / logged.length) : 0;
  const max = Math.max(GOAL + 60, ...mins);

  return (
    <>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        <Press onPress={() => open()} to={0.98} style={styles.card} accessibilityLabel={Z.logLast}>
          <Obsidian />
          <Label>{Z.lastNight}</Label>
          <Txt size={40} font="display" spacing={-0.03}>{last ? fmtHM(lastMin) : '—'}</Txt>
          {last ? (
            <View style={styles.times}>
              <View style={styles.time}><Moon size={15} color={'#FDFDFD'} /><Txt size={13} color={colors.muted}>{clock(last.bed)}</Txt></View>
              <View style={styles.time}><Sunrise size={15} color={'#FBBF24'} /><Txt size={13} color={colors.muted}>{clock(last.wake)}</Txt></View>
            </View>
          ) : <Txt size={13} color={colors.muted}>{Z.none}</Txt>}
          <View style={styles.goal}><View style={[styles.goalFill, { width: `${Math.min(100, Math.round((lastMin / GOAL) * 100))}%` }]}><Grad radius={99} /></View></View>
          <Txt size={12} color={colors.faint}>{Z.goal}</Txt>
        </Press>

        <View style={styles.card}>
          <Obsidian />
          <View style={styles.head}>
            <Label>{Z.week}</Label>
            <Txt size={13} font="bold" color={colors.muted}>{avg ? Z.avg(fmtHM(avg)) : ''}</Txt>
          </View>
          <View style={styles.bars}>
            {days.map((d, i) => (
              <Press key={d} onPress={() => open(d)} style={styles.barCol} accessibilityLabel={`${WEEK[parse(d).getDay()]} ${mins[i] ? fmtHM(mins[i]) : ''}`}>
                <View style={styles.barTrack}>
                  <View style={[styles.bar, { height: `${Math.round((mins[i] / max) * 100)}%`, opacity: mins[i] ? 1 : 0 }]}><Grad radius={8} /></View>
                </View>
                <Txt size={11} font={d === t ? 'bold' : 'medium'} color={d === t ? colors.fg : colors.muted}>{WEEK[parse(d).getDay()].slice(0, 2)}</Txt>
              </Press>
            ))}
          </View>
        </View>
      </ScrollView>
      {edit ? <SleepLogDialog day={edit.d} onClose={() => setEdit(null)} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 4, gap: 14 },
  card: { gap: 10, padding: 18, borderRadius: 26, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  times: { flexDirection: 'row', gap: 18 },
  time: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  goal: { height: 8, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden', marginTop: 4 },
  goalFill: { height: '100%', borderRadius: 99, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bars: { flexDirection: 'row', gap: 8, height: 150 },
  barCol: { flex: 1, alignItems: 'center', gap: 6 },
  barTrack: { flex: 1, width: '100%', justifyContent: 'flex-end', borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.05)', overflow: 'hidden' },
  bar: { width: '100%', borderRadius: 10, overflow: 'hidden' },
  strip: { gap: 10, padding: 14, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  pair: { flexDirection: 'row', gap: 10 },
  box: { flex: 1, gap: 4, padding: 14, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
});
