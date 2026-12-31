// The app's one text box. A dark filled field with a small label above; while you type, its border and
// label take the screen's colour (`accent`) with a soft glow, and the cursor matches. Optional icon at
// the start, a unit or button at the end, an error line under it. Big is for numbers you type large.
import React, { forwardRef, ReactNode, useState } from 'react';
import { StyleProp, StyleSheet, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { colors, font } from '../constants/theme';
import { Txt } from './Txt';

export const INPUT_VIOLET = '#A78BFA';
const EMBER = '#FF5B2E'; // every text box focuses and shows its cursor in ember

export type InputProps = TextInputProps & {
  label?: string; hint?: string; error?: string;
  accent?: string;        // focus colour (border, glow, label, cursor)
  left?: ReactNode;       // an icon at the start
  right?: ReactNode;      // a button or icon at the end
  suffix?: string;        // a unit at the end, like "min" or "kcal"
  big?: boolean;          // large display-font text, for numbers
  wrapStyle?: StyleProp<ViewStyle>;
};

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export const Input = forwardRef<TextInput, InputProps>(({ label, hint, error, accent: _accent, left, right, suffix, big, multiline, style, wrapStyle, onFocus, onBlur, ...rest }, ref) => {
  const [focus, setFocus] = useState(false);
  const accent = EMBER;
  const edge = error ? colors.danger : focus ? accent : 'rgba(255,255,255,0.09)';
  return (
    <View style={[styles.field, wrapStyle]}>
      {label ? <Txt size={12} font="bold" color={error ? colors.danger : focus ? accent : colors.muted} style={{ letterSpacing: 0.8 }}>{label.toUpperCase()}</Txt> : null}
      <View style={[styles.box, big && styles.boxBig, multiline && styles.boxMulti, { borderColor: edge },
        focus && !error && { backgroundColor: rgba(accent, 0.06), boxShadow: `0px 0px 0px 3px ${rgba(accent, 0.14)}` }]}>
        {left}
        <TextInput
          ref={ref}
          placeholderTextColor="rgba(235,235,245,0.3)"
          selectionColor={rgba(accent, 0.45)}
          cursorColor={accent}
          underlineColorAndroid="transparent"
          maxFontSizeMultiplier={1.3}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          onFocus={(e) => { setFocus(true); onFocus?.(e); }}
          onBlur={(e) => { setFocus(false); onBlur?.(e); }}
          style={[styles.input, big && styles.inputBig, multiline && styles.inputMulti, style]}
          accessibilityLabel={rest.accessibilityLabel || label || rest.placeholder}
          {...rest}
        />
        {suffix ? <Txt size={14} font="semibold" color={focus ? accent : colors.muted}>{suffix}</Txt> : null}
        {right}
      </View>
      {error ? <Txt size={12.5} color={colors.danger}>{error}</Txt> : hint ? <Txt size={12} color={colors.faint}>{hint}</Txt> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  field: { gap: 8 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, paddingHorizontal: 16, borderRadius: 18, borderWidth: 1.2, backgroundColor: '#111114' },
  boxBig: { minHeight: 62 },
  boxMulti: { alignItems: 'flex-start', paddingVertical: 12 },
  input: { flex: 1, color: colors.fg, fontFamily: font.medium, fontSize: 15.5, paddingVertical: 0, minHeight: 24 },
  inputBig: { fontFamily: font.head, fontSize: 22 },
  inputMulti: { minHeight: 96 },
});
