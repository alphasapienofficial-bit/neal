// While a Pomodoro runs and you are on another screen, this pill shows the time left. Tap to go back to it.
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { content } from '../constants/content';
import { fmt, leftOf } from '../helpers/focus';
import { useStore } from '../store';
import { Press } from './Press';
import { TomatoIcon } from './TomatoIcon';
import { Txt } from './Txt';

export function FocusPill({ show, onOpen, lift }: { show: boolean; onOpen: () => void; lift: number }) {
  const { focus, desk } = useStore();
  const insets = useSafeAreaInsets();
  const [, tick] = useState(0);
  const on = show && !!focus.end;
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [on]);
  if (!on) return null;
  const isBreak = focus.mode !== 'focus';
  return (
    <Press onPress={onOpen} to={0.95} style={[styles.pill, { bottom: insets.bottom + lift }]} accessibilityLabel={content.focus.backTo}>
      <View style={[styles.dot, isBreak && { backgroundColor: '#3CC79A' }]}><TomatoIcon size={14} color="#FFFFFF" strokeWidth={2.2} /></View>
      <Txt size={14} font="bold">{fmt(leftOf(focus))}</Txt>
      <Txt size={12} color="rgba(255,255,255,0.7)" numberOfLines={1} style={{ flexShrink: 1, maxWidth: 140 }}>{isBreak ? content.focus.onBreak : (desk.what || '').trim() || content.focus.focusing}</Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  pill: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingLeft: 6, paddingRight: 14, borderRadius: 99, backgroundColor: 'rgba(20,6,6,0.95)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.5)', zIndex: 25, elevation: 25, boxShadow: '0px 10px 24px -10px rgba(239,68,68,0.6)' },
  dot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EF4444' },
});
