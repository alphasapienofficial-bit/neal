// Add a to-do: a smaller version of the habit sheet. The task, then a reminder time and a day side by side.
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React, { useRef, useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';
import { askToNotify, canNotify } from '../api/notifications';
import { content } from '../constants/content';
import { colors, th } from '../constants/theme';
import { addDays, clock, key, nice, pad, parse, today, uid } from '../helpers/dates';
import { isTask } from '../helpers/habits';
import { useStore } from '../store';
import { FREE_ITEMS } from './HabitSheet';
import { Icon } from './Icon';
import { Press } from './Press';
import { Sheet } from './Sheet';
import { Label, Txt } from './Txt';
import { Btn, Field } from './ui';

const S = content.sheet;

export function TaskQuickSheet({ onClose }: { onClose: () => void }) {
  const { habits, setHabits, toast, pro, openPro } = useStore();
  const [name, setName] = useState('');
  const [time, setTime] = useState('');
  const [date, setDate] = useState(today());
  const [err, setErr] = useState('');
  const [ios, setIos] = useState<'' | 'time' | 'date'>('');
  const input = useRef<TextInput>(null);
  const t = today(), tmr = addDays(t, 1);

  const timeValue = () => {
    const d = new Date();
    if (time) { const [h, m] = time.split(':'); d.setHours(+h, +m, 0, 0); } else { d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 1); }
    return d;
  };
  const pickTime = () => {
    if (Platform.OS !== 'android') { setIos('time'); return; }
    DateTimePickerAndroid.open({ value: timeValue(), mode: 'time', is24Hour: false, onChange: (e, v) => { if (e.type === 'set' && v) setTime(`${pad(v.getHours())}:${pad(v.getMinutes())}`); } });
  };
  const pickDate = () => {
    if (Platform.OS !== 'android') { setIos('date'); return; }
    DateTimePickerAndroid.open({ value: parse(date), mode: 'date', minimumDate: parse(t), onChange: (e, v) => { if (e.type === 'set' && v) setDate(key(v)); } });
  };

  const add = async (close: () => void) => {
    const n = name.trim();
    if (!n) { setErr(S.errTask); input.current?.focus(); return; }
    if (!pro && habits.habits.filter(isTask).length >= FREE_ITEMS) { close(); openPro(content.pro.taskLimit); return; }
    setHabits((d) => { d.habits.push({ id: uid(), name: n, kind: 'h', time, rep: 'once', next: date, log: {} }); });
    toast(S.added(n));
    close();
    if (time && !(await canNotify())) askToNotify();
  };

  const dayTxt = date === t ? content.habits.today : date === tmr ? S.tomorrow : nice(date);

  return (
    <Sheet onClose={onClose} title={S.addTask} footer={(close) => <Btn label={S.addTask} onPress={() => add(close)} />}>
      {(close) => (
        <>
          <Field
            ref={input}
            label={S.yourTask}
            placeholder={S.taskPh}
            value={name}
            onChangeText={(v) => { setName(v); setErr(''); }}
            autoFocus
            maxLength={60}
            returnKeyType="done"
            onSubmitEditing={() => add(close)}
            error={err}
          />
          <View style={styles.pair}>
            <View style={styles.col}>
              <Label>{S.remindAt}</Label>
              <Press onPress={pickTime} style={[styles.box, !!time && styles.boxOn]} accessibilityLabel={S.remindAt}>
                <Icon name="bell" size={17} color={time ? colors.accentSoft : colors.muted} />
                <Txt size={15} font={time ? 'semibold' : 'medium'} color={time ? colors.fg : colors.muted} numberOfLines={1} style={{ flex: 1 }}>{time ? clock(time) : S.noTime}</Txt>
                {time ? <Press onPress={() => setTime('')} hitSlop={10} accessibilityLabel={S.noTime}><Icon name="close" size={13} color={colors.muted} /></Press> : null}
              </Press>
            </View>
            <View style={styles.col}>
              <Label>{S.date}</Label>
              <Press onPress={pickDate} style={[styles.box, date !== t && styles.boxOn]} accessibilityLabel={S.date}>
                <Icon name="cal" size={17} color={date !== t ? colors.accentSoft : colors.muted} />
                <Txt size={15} font="semibold" numberOfLines={1} style={{ flex: 1 }}>{dayTxt}</Txt>
              </Press>
            </View>
          </View>
          <View style={styles.quick}>
            {[t, tmr].map((d) => (
              <Press key={d} onPress={() => setDate(d)} style={[styles.chip, date === d && styles.chipOn]}>
                <Txt size={12.5} font="semibold" color={date === d ? colors.fg : colors.muted}>{d === t ? content.habits.today : S.tomorrow}</Txt>
              </Press>
            ))}
          </View>
          {ios ? (
            <DateTimePicker
              value={ios === 'time' ? timeValue() : parse(date)}
              mode={ios}
              display="spinner"
              minimumDate={ios === 'date' ? parse(t) : undefined}
              onChange={(_, v) => { if (v) { if (ios === 'time') setTime(`${pad(v.getHours())}:${pad(v.getMinutes())}`); else setDate(key(v)); } }}
            />
          ) : null}
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: 10 },
  col: { flex: 1, gap: 8 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 50, paddingHorizontal: 14, borderRadius: 16, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  boxOn: { borderColor: th('rgba(165,139,255,0.45)') },
  quick: { flexDirection: 'row', gap: 8, marginTop: -4 },
  chip: { height: 30, paddingHorizontal: 12, borderRadius: 99, justifyContent: 'center', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  chipOn: { borderColor: th('rgba(165,139,255,0.5)'), backgroundColor: th('rgba(165,139,255,0.12)') },
});
