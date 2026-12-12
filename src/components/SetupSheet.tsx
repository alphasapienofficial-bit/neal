// The setup modal used by Pomodoro, Meditate and Breathe: one sheet with each question stacked
// (a shimmering label, then its input or choices) and a Start button pinned at the bottom.
// Start stays dimmed and does nothing until every answer is in.
import React, { ReactNode, useEffect, useState } from 'react';
import { Keyboard, StyleSheet, TextInput, View } from 'react-native';
import { colors, font } from '../constants/theme';
import { Grad, Shine } from './Grad';
import { Icon } from './Icon';
import { Press } from './Press';
import { Sheet } from './Sheet';
import { ShimmerText } from './ShimmerText';
import { Txt } from './Txt';

type SheetProps = {
  onClose: () => void;
  onStart: () => void;
  canStart: boolean;
  startLabel: string;
  stops: readonly string[];
  onText: string;
  children: ReactNode;
};

export function SetupSheet({ onClose, onStart, canStart, startLabel, stops, onText, children }: SheetProps) {
  return (
    <Sheet
      onClose={onClose}
      footer={(close) => (
        <View style={{ opacity: canStart ? 1 : 0.35 }}>
          <Press
            disabled={!canStart}
            buzz
            to={0.96}
            style={styles.start}
            accessibilityLabel={startLabel}
            accessibilityState={{ disabled: !canStart }}
            onPress={() => { Keyboard.dismiss(); onStart(); close(); }}
          >
            <Grad radius={99} stops={stops} />
            <Shine radius={99} alpha={0.4} />
            <Icon name="play" size={18} color={onText} />
            <Txt size={16} font="semibold" color={onText}>{startLabel}</Txt>
          </Press>
        </View>
      )}
    >
      <View style={styles.body}>{children}</View>
    </Sheet>
  );
}

// Whether the setup sheet is open. It opens by itself when the tab comes into view with nothing running,
// and always closes when the tab is left (the sheet sits above every tab, so it must not stay behind).
export function useSetupSheet(visible: boolean, idle: boolean) {
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(visible && idle); }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  return [visible && open, setOpen] as const;
}

// One question in the sheet.
export function Ask({ label, color, hint, children }: { label: string; color: string; hint?: string; children: ReactNode }) {
  return (
    <View style={styles.ask}>
      <View style={{ gap: 4 }}>
        <ShimmerText text={label} color={color} size={22} lh={1.25} />
        {hint ? <Txt size={13} color={colors.muted}>{hint}</Txt> : null}
      </View>
      {children}
    </View>
  );
}

// A large one-line text box with an underline that lights up in `color` while typing.
export function LineInput({ value, onChange, placeholder, color, autoFocus, maxLength = 80, label }: { value: string; onChange: (v: string) => void; placeholder?: string; color: string; autoFocus?: boolean; maxLength?: number; label: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.line, focused && { borderBottomColor: color }]}>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.faint}
        autoFocus={autoFocus}
        maxLength={maxLength}
        returnKeyType="done"
        autoCorrect={false}
        autoCapitalize="sentences"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        selectionColor={color}
        cursorColor={color}
        maxFontSizeMultiplier={1.3}
        style={styles.input}
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: 28, paddingTop: 4 },
  ask: { gap: 14 },
  line: { borderBottomWidth: 2, borderBottomColor: 'rgba(255,255,255,0.16)' },
  input: { height: 48, fontFamily: font.medium, fontSize: 19, color: colors.fg, paddingVertical: 0, paddingHorizontal: 0, textAlignVertical: 'center' },
  start: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 56, borderRadius: 99, overflow: 'hidden' },
});
