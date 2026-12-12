// 5, 10 or 25 minutes, or your own number. Used by the Pomodoro, Meditate and Breathe questions.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../constants/theme';
import { Press } from './Press';
import { Txt } from './Txt';
import { Field } from './ui';

export const TIME_CHOICES = [5, 10, 25];

// The minutes picked: a chip, or a custom number from 1 to max (0 while there is no valid answer).
export const chosenMins = (mins: number, custom: string | null, max = 180) => {
  if (custom === null) return mins;
  const n = Math.round(Number(custom));
  return n >= 1 && n <= max ? n : 0;
};

type Props = {
  mins: number; custom: string | null;
  onMins: (m: number) => void; onCustom: (v: string | null) => void;
  on: string; onBorder: string; onText: string; customLabel: string; customPh: string;
};

export function TimeChoice({ mins, custom, onMins, onCustom, on, onBorder, onText, customLabel, customPh }: Props) {
  const onStyle = { backgroundColor: on, borderColor: onBorder };
  return (
    <View style={{ gap: 12 }}>
      <View style={styles.row}>
        {TIME_CHOICES.map((m) => {
          const sel = custom === null && mins === m;
          return (
            <Press key={m} to={0.94} onPress={() => { onMins(m); onCustom(null); }} style={[styles.chip, sel && onStyle]} accessibilityRole="radio" accessibilityState={{ selected: sel }} accessibilityLabel={`${m} min`}>
              <Txt size={14} font="bold" color={sel ? onText : colors.fg}>{`${m}`}<Txt size={11} color={sel ? onText : colors.muted}>{' min'}</Txt></Txt>
            </Press>
          );
        })}
        <Press to={0.94} onPress={() => onCustom(custom === null ? '' : null)} style={[styles.chip, custom !== null && onStyle]} accessibilityRole="radio" accessibilityState={{ selected: custom !== null }} accessibilityLabel={customLabel}>
          <Txt size={13.5} font="bold" color={custom !== null ? onText : colors.fg}>{customLabel}</Txt>
        </Press>
      </View>
      {custom !== null ? <Field value={custom} onChangeText={(x) => onCustom(x.replace(/[^0-9]/g, ''))} keyboardType="number-pad" autoFocus maxLength={3} placeholder={customPh} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  chip: { flex: 1, height: 44, borderRadius: 99, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
});
