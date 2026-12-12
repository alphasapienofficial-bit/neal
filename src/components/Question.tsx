// One question at a time on the black page: a big shimmering question, then a large text line
// (focused once the screen is on view) or your own choices, and a Next button that rises in once there is an answer, and Back under it where there is a step before.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Keyboard, StyleSheet, TextInput, View } from 'react-native';
import { colors, font } from '../constants/theme';
import { Grad, Shine } from './Grad';
import { Icon } from './Icon';
import { Press } from './Press';
import { ShimmerText } from './ShimmerText';
import { Txt } from './Txt';

type Props = {
  label: string; color: string;
  value?: string; onChange?: (v: string) => void; placeholder?: string; maxLength?: number;
  children?: React.ReactNode; canNext?: boolean;
  onNext: () => void; nextLabel?: string; stops?: readonly string[]; onText?: string;
  show?: boolean; // the screen is on view: only then is the text box focused
  onBack?: () => void; backLabel?: string; // a Back button under Next
  hint?: string; // a quiet line under the question
};

export function Question({ label, color, value, onChange, placeholder, maxLength = 80, children, canNext, onNext, nextLabel = 'Next', stops, onText = '#FFFFFF', show = true, onBack, backLabel = 'Back', hint }: Props) {
  const ok = canNext ?? !!value?.trim();
  const input = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);
  const nextV = useRef(new Animated.Value(ok ? 1 : 0)).current;
  useEffect(() => {
    if (!show) { input.current?.blur(); return; }
    const t = setTimeout(() => input.current?.focus(), 80);
    return () => clearTimeout(t);
  }, [show]);
  useEffect(() => { Animated.timing(nextV, { toValue: ok ? 1 : 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [ok, nextV]);
  // The keyboard goes away before moving on, so the next screen's buttons don't shift under the finger.
  const next = () => { if (!ok) return; Keyboard.dismiss(); onNext(); };
  const back = () => { Keyboard.dismiss(); onBack?.(); };

  return (
    <View style={styles.wrap}>
      <View style={{ gap: 8 }}>
        <ShimmerText text={label} color={color} size={32} lh={1.18} />
        {hint ? <Txt size={14} color={colors.muted}>{hint}</Txt> : null}
      </View>

      {children ?? (
        <View style={[styles.line, focused && { borderBottomColor: color }]}>
          <TextInput
            ref={input} value={value || ''} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.faint}
            maxLength={maxLength} returnKeyType="next" onSubmitEditing={next} blurOnSubmit={false}
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
            selectionColor={color} cursorColor={color} maxFontSizeMultiplier={1.3}
            style={styles.input} accessibilityLabel={label}
          />
        </View>
      )}

      <Animated.View pointerEvents={ok ? 'auto' : 'none'} style={{ opacity: nextV, transform: [{ translateY: nextV.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
        <Press onPress={next} buzz to={0.96} style={styles.next} accessibilityLabel={nextLabel}>
          <Grad radius={99} stops={stops} />
          <Shine radius={99} alpha={0.4} />
          <Txt size={16} font="bold" color={onText}>{nextLabel}</Txt>
          <View style={[styles.arrow, { backgroundColor: onText === '#FFFFFF' ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.12)' }]}>
            <Icon name="arrow" size={16} color={onText} width={2.6} />
          </View>
        </Press>
      </Animated.View>
      {onBack ? (
        <Press onPress={back} to={0.97} style={styles.back} accessibilityLabel={backLabel}>
          <Txt size={15} font="semibold" color={colors.muted}>{backLabel}</Txt>
        </Press>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 26, paddingVertical: 8 },
  back: { height: 52, borderRadius: 99, alignItems: 'center', justifyContent: 'center', marginTop: -14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  line: { borderBottomWidth: 2, borderBottomColor: 'rgba(255,255,255,0.16)', paddingBottom: 6 },
  input: { fontFamily: font.semibold, fontSize: 24, color: colors.fg, paddingVertical: 6, paddingHorizontal: 0, includeFontPadding: false },
  next: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 58, paddingLeft: 26, paddingRight: 8, borderRadius: 99, overflow: 'hidden' },
  arrow: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
});
