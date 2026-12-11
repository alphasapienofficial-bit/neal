// Add or edit a habit or a to-do: name, recommendations, Remind me at, Repeat and date.
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React, { useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { askToNotify, canNotify } from '../api/notifications';
import { content } from '../constants/content';
import { colors, VIOLET } from '../constants/theme';
import { Habit } from '../constants/types';
import { addDays, clock, key, nice, parse, pad, today, uid } from '../helpers/dates';
import { isTask } from '../helpers/habits';
import { useStore } from '../store';
import { Grad, Shine } from './Grad';
import { Icon } from './Icon';
import { Press } from './Press';
import { Sheet } from './Sheet';
import { Label, Txt } from './Txt';
import { Btn, Chip, Field } from './ui';

const S = content.sheet;
export const FREE_ITEMS = 2;

export function HabitSheet({ habit, task, onClose }: { habit: Habit | null; task: boolean; onClose: () => void }) {
  const { habits, setHabits, toast, confirm, pro, openPro } = useStore();
  const isT = habit ? isTask(habit) : task;
  const word = isT ? 'task' : 'habit';
  const [name, setName] = useState(habit?.name || '');
  const [time, setTime] = useState(habit ? habit.time : isT ? '' : '09:00');
  const [rep, setRep] = useState(habit ? habit.rep : isT ? 'once' : '1d');
  const [date, setDate] = useState(habit && habit.next > today() ? habit.next : today());
  const [err, setErr] = useState('');
  const [pick, setPick] = useState(-1);
  const [iosPicker, setIosPicker] = useState<'' | 'time' | 'date'>('');
  const input = useRef<TextInput>(null);

  const pickTime = () => {
    const d = new Date();
    const [h, m] = (time || '09:00').split(':');
    d.setHours(+h, +m, 0, 0);
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value: d, mode: 'time', is24Hour: false, onChange: (e, v) => { if (e.type === 'set' && v) setTime(`${pad(v.getHours())}:${pad(v.getMinutes())}`); } });
    } else setIosPicker('time');
  };
  const pickDate = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value: parse(date), mode: 'date', minimumDate: parse(today()), onChange: (e, v) => { if (e.type === 'set' && v) setDate(key(v)); } });
    } else setIosPicker('date');
  };

  const save = async (close: () => void) => {
    const n = name.trim();
    if (!n) { setErr(isT ? S.errTask : S.errHabit); input.current?.focus(); return; }
    const t = today(), next = rep === '1d' ? t : date;
    if (!habit) {
      const count = habits.habits.filter((h) => isTask(h) === isT).length;
      if (!pro && count >= FREE_ITEMS) { close(); openPro(isT ? content.pro.taskLimit : content.pro.habitLimit); return; }
    }
    setHabits((d) => {
      if (habit) {
        const h = d.habits.find((x) => x.id === habit.id);
        if (!h) return;
        h.name = n; h.time = time; h.rep = rep; delete h.undo;
        h.next = rep === '1d' ? (h.log[t] ? addDays(t, 1) : t) : next;
        delete d.snooze[h.id];
      } else d.habits.push({ id: uid(), name: n, kind: 'h', time, rep, next, log: {} });
    });
    toast(habit ? S.saved : S.added(n));
    close();
    if (time && !(await canNotify())) askToNotify();
  };
  const remove = (close: () => void) => confirm({
    title: S.removeTitle(habit!.name), text: S.removeText, ok: content.common.remove, danger: true,
    onOk: () => {
      setHabits((d) => { d.habits = d.habits.filter((x) => x.id !== habit!.id); });
      toast(S.removed(habit!.name));
      close();
    },
  });

  return (
    <Sheet
      onClose={onClose}
      title={habit ? (isT ? S.editTask : S.editHabit) : isT ? S.addTask : S.addHabit}
      footer={(close) => <Btn label={habit ? S.save : isT ? S.addTask : S.addHabit} onPress={() => save(close)} />}
    >
      {(close) => (
        <>
          <Field
            ref={input}
            label={habit ? (isT ? S.yourTask : S.yourHabit) : `Add your ${word}`}
            placeholder={isT ? S.taskPh : S.habitPh}
            value={name}
            onChangeText={(v) => { setName(v); setErr(''); }}
            autoFocus={!habit}
            maxLength={60}
            returnKeyType="done"
            error={err}
          />
          {!habit && !isT ? (
            <View style={{ gap: 8 }}>
              <Label>{S.picks}</Label>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }}>
                {/* your own habit first, then the ready-made ones */}
                <Press to={0.94} onPress={() => { setPick(-1); setName(''); setErr(''); input.current?.focus(); }} style={styles.own} accessibilityLabel={S.ownHabit}>
                  <Grad radius={99} stops={VIOLET} />
                  <Shine radius={99} alpha={0.35} />
                  <Icon name="plus" size={14} color="#FFFFFF" width={3} />
                  <Txt size={13} font="bold" color="#FFFFFF">{S.ownHabit}</Txt>
                </Press>
                <View style={styles.divider} />
                {content.picks.map((p, i) => (
                  <Chip key={p.n} small label={p.n} on={pick === i} onPress={() => { setPick(i); setName(p.n); setTime(p.t); setRep(p.r); setErr(''); }} />
                ))}
              </ScrollView>
            </View>
          ) : null}
          <View style={{ gap: 8 }}>
            <Label>{S.remindAt}</Label>
            <View style={styles.row}>
              <Press onPress={pickTime} style={[styles.timeBtn, !!time && styles.timeOn]} accessibilityLabel={S.remindAt}>
                <Icon name="bell" size={18} color={time ? colors.accentSoft : colors.muted} />
                <Txt size={17} font={time ? 'display' : 'medium'} color={time ? colors.fg : colors.muted}>{time ? clock(time) : S.setTime}</Txt>
              </Press>
              {time ? <Chip small label={S.noTime} onPress={() => setTime('')} /> : null}
            </View>
          </View>
          {!isT ? (
            <View style={{ gap: 8 }}>
              <Label>{S.repeat}</Label>
              <View style={styles.wrap}>
                {content.reps.map(([l, r]) => <Chip key={r} small label={l} on={rep === r} onPress={() => setRep(r)} />)}
              </View>
            </View>
          ) : null}
          {rep !== '1d' ? (
            <View style={{ gap: 8 }}>
              <Label>{isT ? S.date : S.nextReminder}</Label>
              <Press onPress={pickDate} style={styles.timeBtn}>
                <Icon name="doc" size={18} color={colors.accentSoft} />
                <Txt size={16} font="semibold">{date === today() ? content.habits.today : nice(date)}</Txt>
              </Press>
            </View>
          ) : null}
          {habit ? <Btn label={S.remove(word)} kind="danger" small icon="trash" onPress={() => remove(close)} style={{ alignSelf: 'flex-start' }} /> : null}
          {iosPicker ? (
            <DateTimePicker
              value={iosPicker === 'time' ? (() => { const d = new Date(); const [h, m] = (time || '09:00').split(':'); d.setHours(+h, +m); return d; })() : parse(date)}
              mode={iosPicker}
              display="spinner"
              onChange={(_, v) => { if (v) { if (iosPicker === 'time') setTime(`${pad(v.getHours())}:${pad(v.getMinutes())}`); else setDate(key(v)); } }}
            />
          ) : null}
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  own: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 14, borderRadius: 99, overflow: 'hidden', boxShadow: '0px 0px 14px 0px rgba(124,58,237,0.45)' },
  divider: { width: 1, height: 24, alignSelf: 'center', backgroundColor: 'rgba(255,255,255,0.18)', marginHorizontal: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  timeBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 54, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line, alignSelf: 'flex-start', minWidth: 170 },
  timeOn: { borderColor: 'rgba(247,247,247,0.2)' },
});
