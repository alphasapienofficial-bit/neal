// Add or edit a habit or a to-do: name, recommendations, Remind me at, Repeat and date.
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React, { useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { askToNotify, canNotify } from '../api/notifications';
import { content } from '../constants/content';
import { ESS_RE } from '../helpers/essentials';
import { Part, PARTS, partOf } from '../helpers/parts';
import { PART_ICON } from './PartIcon';
import { colors, VIOLET } from '../constants/theme';
import { Habit } from '../constants/types';
import { addDays, clock, key, nice, parse, pad, today, uid } from '../helpers/dates';
import { isTask } from '../helpers/habits';
import { useStore } from '../store';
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
  const [time, setTime] = useState(habit ? habit.time : ''); // no reminder until one is set
  const [part, setPart] = useState<Part>(habit ? partOf(habit) : 'any'); // its routine; picking one sets the reminder below
  const choosePart = (p: Part) => setPart(p); // the reminder stays blank until you pick a time
  const [rep, setRep] = useState(habit ? habit.rep : isT ? 'once' : '1d');
  const [date, setDate] = useState(habit && habit.next > today() ? habit.next : today());
  const [err, setErr] = useState('');
  const [pick, setPick] = useState(-1);
  const [repOpen, setRepOpen] = useState(false); // the Repeat dropdown
  const [iosPicker, setIosPicker] = useState<'' | 'time' | 'date'>('');
  const input = useRef<TextInput>(null);
  const repLabel = (content.reps.find(([, r]) => r === rep) || content.reps[0])[0];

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
    if (!isT && ESS_RE.test(n)) { setErr(content.ess.already(/meditat/i.test(n) ? content.ess.names.meditate : content.ess.names.workout)); input.current?.focus(); return; }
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
        if (!isT) h.part = part;
        h.next = rep === '1d' ? (h.log[t] ? addDays(t, 1) : t) : next;
        delete d.snooze[h.id];
      } else d.habits.push({ id: uid(), name: n, kind: 'h', time, rep, next, log: {}, ...(isT ? {} : { part }) });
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
                {content.picks.filter((p) => !ESS_RE.test(p.n)).map((p, i) => (
                  <Chip key={p.n} small label={p.n} on={pick === i} onPress={() => { setPick(i); setName(p.n); setRep(p.r); setErr(''); }} />
                ))}
              </ScrollView>
            </View>
          ) : null}
          {/* When: the part of the day, as radio chips. It groups the habit on Home and sets the reminder below */}
          {!isT ? (
            <View style={{ gap: 8 }}>
              <Label>{content.parts.when}</Label>
              <View style={styles.parts}>
                {PARTS.map((p) => {
                  const on = part === p, P = PART_ICON[p];
                  return (
                    <Press key={p} onPress={() => choosePart(p)} to={0.95} style={[styles.part, on && styles.partOn]} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={content.parts.names[p]}>
                      <P size={16} color={on ? '#0A0A0A' : 'rgba(235,235,245,0.7)'} strokeWidth={2.2} />
                      <Txt size={11} font="semibold" color={on ? '#0A0A0A' : 'rgba(235,235,245,0.75)'} numberOfLines={1} adjustsFontSizeToFit>{content.parts.names[p]}</Txt>
                    </Press>
                  );
                })}
              </View>
            </View>
          ) : null}
          {/* a reminder time (none until set) and, for habits, how often it repeats, side by side */}
          <View style={{ gap: 8 }}>
            <Label>{isT ? S.remindAt : S.remindRepeat}</Label>
            <View style={styles.row}>
              <Press onPress={pickTime} style={[styles.choice, !!time && styles.choiceOn]} accessibilityLabel={time ? `${S.remindAt} ${clock(time)}` : S.setTime}>
                <Icon name="bell" size={17} color={time ? colors.accentSoft : colors.muted} />
                <Txt size={14} font="semibold" color={time ? colors.fg : colors.muted} numberOfLines={1} style={{ flex: 1 }}>{time ? clock(time) : S.setTime}</Txt>
                {time ? (
                  <Press onPress={() => setTime('')} hitSlop={10} to={0.85} accessibilityLabel={S.noTime}>
                    <Icon name="close" size={15} color={colors.muted} width={2.4} />
                  </Press>
                ) : null}
              </Press>
              {!isT ? (
                <Press onPress={() => setRepOpen(!repOpen)} style={[styles.choice, repOpen && styles.choiceOn]} accessibilityLabel={`${S.repeat}: ${repLabel}`}>
                  <Icon name="repeat" size={17} color={colors.accentSoft} />
                  <Txt size={14} font="semibold" numberOfLines={1} style={{ flex: 1 }}>{repLabel}</Txt>
                  <Icon name={repOpen ? 'chevUp' : 'chevDown'} size={16} color={colors.muted} width={2.4} />
                </Press>
              ) : null}
            </View>
            {repOpen && !isT ? (
              <View style={styles.menu}>
                {content.reps.map(([l, r]) => (
                  <Press key={r} onPress={() => { setRep(r); setRepOpen(false); }} style={styles.menuRow} accessibilityRole="radio" accessibilityState={{ selected: rep === r }} accessibilityLabel={l}>
                    <Txt size={14} font={rep === r ? 'semibold' : 'medium'} color={rep === r ? colors.fg : 'rgba(245,245,247,0.75)'} style={{ flex: 1 }}>{l}</Txt>
                    {rep === r ? <Icon name="check" size={15} color={colors.accentSoft} width={3} /> : null}
                  </Press>
                ))}
              </View>
            ) : null}
          </View>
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
  parts: { flexDirection: 'row', gap: 6 },
  part: { flex: 1, height: 58, gap: 4, paddingHorizontal: 2, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  partOn: { backgroundColor: '#F5F5F7', borderColor: '#F5F5F7' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  choice: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 50, paddingHorizontal: 14, borderRadius: 16, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  choiceOn: { borderColor: 'rgba(247,247,247,0.28)' },
  menu: { borderRadius: 16, overflow: 'hidden', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  menuRow: { flexDirection: 'row', alignItems: 'center', height: 46, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  timeBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 54, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line, alignSelf: 'flex-start', minWidth: 170 },
  timeOn: { borderColor: 'rgba(247,247,247,0.2)' },
});
