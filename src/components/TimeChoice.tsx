// 5, 10 or 25 minutes, or your own number. Used by the Pomodoro, Meditate and Breathe questions.
import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { colors, font } from '../constants/theme';
import { Icon } from './Icon';
import { Press } from './Press';
import { Txt } from './Txt';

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
            <Press key={m} to={0.94} onPress={() => { onMins(m); onCustom(null); }} style={[styles.tile, sel && onStyle]} accessibilityRole="radio" accessibilityState={{ selected: sel }} accessibilityLabel={`${m} min`}>
              <Txt size={26} font="display" color={sel ? onText : colors.fg}>{`${m}`}</Txt>
              <Txt size={11.5} font="semibold" color={sel ? onText : colors.muted}>min</Txt>
            </Press>
          );
        })}
        <Press to={0.94} onPress={() => onCustom(custom === null ? '' : null)} style={[styles.tile, custom !== null && onStyle]} accessibilityRole="radio" accessibilityState={{ selected: custom !== null }} accessibilityLabel={customLabel}>
          <Icon name="edit" size={20} color={custom !== null ? onText : colors.fg} />
          <Txt size={11.5} font="semibold" color={custom !== null ? onText : colors.muted}>{customLabel}</Txt>
        </Press>
      </View>
      {custom !== null ? (
        <View style={[styles.line, { borderBottomColor: onBorder }]}>
          <TextInput value={custom} onChangeText={(x) => onCustom(x.replace(/[^0-9]/g, ''))} keyboardType="number-pad" autoFocus maxLength={3} placeholder={customPh} placeholderTextColor={colors.faint} selectionColor={onBorder} cursorColor={onBorder} maxFontSizeMultiplier={1.3} style={styles.input} accessibilityLabel={customLabel} />
          <Txt size={15} font="semibold" color={colors.muted}>min</Txt>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, height: 78, borderRadius: 22, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 2, paddingBottom: 4 },
  input: { flex: 1, fontFamily: font.semibold, fontSize: 24, color: colors.fg, paddingVertical: 6, paddingHorizontal: 0, includeFontPadding: false },
});
