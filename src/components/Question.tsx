// One question at a time: a shimmering label, then a text box (focused straight away) or your own choices,
// and a Next button that rises in once there is an answer.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, TextInput, View } from 'react-native';
import { Grad, Shine } from './Grad';
import { Icon } from './Icon';
import { Press } from './Press';
import { ShimmerText } from './ShimmerText';
import { Txt } from './Txt';
import { Field } from './ui';

type Props = {
  label: string; color: string;
  value?: string; onChange?: (v: string) => void; placeholder?: string; maxLength?: number;
  children?: React.ReactNode; canNext?: boolean;
  onNext: () => void; nextLabel?: string; stops?: readonly string[]; onText?: string;
  show?: boolean; // the screen is on view: only then is the text box focused
};

export function Question({ label, color, value, onChange, placeholder, maxLength = 80, children, canNext, onNext, nextLabel = 'Next', stops, onText = '#FFFFFF', show = true }: Props) {
  const input = useRef<TextInput>(null);
  const ok = canNext ?? !!value?.trim();
  const nextV = useRef(new Animated.Value(ok ? 1 : 0)).current;
  useEffect(() => {
    if (!show) { input.current?.blur(); return; }
    const t = setTimeout(() => input.current?.focus(), 80);
    return () => clearTimeout(t);
  }, [show]);
  useEffect(() => { Animated.timing(nextV, { toValue: ok ? 1 : 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [ok, nextV]);
  return (
    <View style={styles.card}>
      <ShimmerText text={label} color={color} />
      {children ?? (
        <Field ref={input} value={value || ''} onChangeText={onChange} placeholder={placeholder} maxLength={maxLength} returnKeyType="next" onSubmitEditing={() => ok && onNext()} accessibilityLabel={label} />
      )}
      <Animated.View pointerEvents={ok ? 'auto' : 'none'} style={{ opacity: nextV, transform: [{ translateY: nextV.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
        <Press onPress={onNext} buzz to={0.95} style={styles.next} accessibilityLabel={nextLabel}>
          <Grad radius={99} stops={stops} />
          <Shine radius={99} alpha={0.4} />
          <Txt size={16} font="bold" color={onText}>{nextLabel}</Txt>
          <Icon name="arrow" size={18} color={onText} width={2.4} />
        </Press>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 18, padding: 22, borderRadius: 28, backgroundColor: 'rgba(11,11,13,0.95)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', boxShadow: '0px 20px 40px -20px rgba(0,0,0,0.9)' },
  next: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 54, borderRadius: 99, overflow: 'hidden' },
});
