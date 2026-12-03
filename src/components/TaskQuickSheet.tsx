// Add a task in one row: the text, a bell for a reminder time, a calendar for the date, and add.
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { askToNotify, canNotify } from '../api/notifications';
import { content } from '../constants/content';
import { colors, font } from '../constants/theme';
import { addDays, clock, key, nice, pad, parse, today, uid } from '../helpers/dates';
import { isTask } from '../helpers/habits';
import { useStore } from '../store';
import { Grad } from './Grad';
import { FREE_ITEMS } from './HabitSheet';
import { Icon } from './Icon';
import { Press } from './Press';
import { Sheet } from './Sheet';
import { Txt } from './Txt';

const S = content.sheet;

export function TaskQuickSheet({ onClose }: { onClose: () => void }) {
  const { habits, setHabits, toast, pro, openPro } = useStore();
  const [name, setName] = useState('');
  const [time, setTime] = useState('');
  const [date, setDate] = useState(today());

  const pickTime = () => {
    const d = new Date();
    if (time) { const [h, m] = time.split(':'); d.setHours(+h, +m, 0, 0); } else { d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 1); }
    DateTimePickerAndroid.open({ value: d, mode: 'time', is24Hour: false, onChange: (e, v) => { if (e.type === 'set' && v) setTime(`${pad(v.getHours())}:${pad(v.getMinutes())}`); } });
  };
  const pickDate = () => DateTimePickerAndroid.open({ value: parse(date), mode: 'date', minimumDate: parse(today()), onChange: (e, v) => { if (e.type === 'set' && v) setDate(key(v)); } });

  const add = async (close: () => void) => {
    const n = name.trim();
    if (!n) return;
    if (!pro && habits.habits.filter(isTask).length >= FREE_ITEMS) { close(); openPro(content.pro.taskLimit); return; }
    setHabits((d) => { d.habits.push({ id: uid(), name: n, kind: 'h', time, rep: 'once', next: date, log: {} }); });
    toast(S.added(n));
    close();
    if (time && !(await canNotify())) askToNotify();
  };
  const dateTxt = date === today() ? content.habits.today : date === addDays(today(), 1) ? 'Tomorrow' : nice(date);

  return (
    <Sheet onClose={onClose}>
      {(close) => (
        <View style={{ gap: 10 }}>
          <View style={styles.row}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={S.taskPh}
              placeholderTextColor={colors.faint}
              selectionColor={colors.accent}
              cursorColor={colors.accent}
              autoFocus
              maxLength={60}
              returnKeyType="done"
              onSubmitEditing={() => add(close)}
              allowFontScaling={false}
              style={styles.input}
              accessibilityLabel={S.addTask}
            />
            <Press onPress={pickTime} style={[styles.icon, !!time && styles.iconOn]} accessibilityLabel={S.remindAt}>
              <Icon name="bell" size={19} color={time ? colors.accentSoft : colors.muted} />
            </Press>
            <Press onPress={pickDate} style={[styles.icon, date !== today() && styles.iconOn]} accessibilityLabel={S.date}>
              <Icon name="cal" size={19} color={date !== today() ? colors.accentSoft : colors.muted} />
            </Press>
            <Press onPress={() => add(close)} disabled={!name.trim()} style={[styles.send, !name.trim() && { opacity: 0.4 }]} accessibilityLabel={S.addTask}>
              <Grad radius={16} />
              <Icon name="arrowUp" size={20} color={colors.onAccent} width={2.6} />
            </Press>
          </View>
          {time || date !== today() ? (
            <View style={styles.chips}>
              <Press onPress={pickDate} style={styles.chip}><Icon name="cal" size={13} color={colors.accentSoft} /><Txt size={12.5} font="semibold">{dateTxt}</Txt></Press>
              {time ? (
                <Press onPress={() => setTime('')} style={styles.chip} accessibilityLabel="Clear reminder">
                  <Icon name="bell" size={13} color={colors.accentSoft} /><Txt size={12.5} font="semibold">{clock(time)}</Txt><Icon name="close" size={11} color={colors.muted} />
                </Press>
              ) : null}
            </View>
          ) : null}
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, height: 52, paddingHorizontal: 16, borderRadius: 16, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line, color: colors.fg, fontFamily: font.medium, fontSize: 16 },
  icon: { width: 46, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  iconOn: { borderColor: 'rgba(165,139,255,0.5)', backgroundColor: 'rgba(165,139,255,0.1)' },
  send: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 8px 20px -8px rgba(106,76,240,0.9)' },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 32, paddingHorizontal: 12, borderRadius: 99, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
});
