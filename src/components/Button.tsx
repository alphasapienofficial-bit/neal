// The app's one button. Primary: the violet gradient with a light sweeping across it (the "Add a habit" look).
// Secondary: white with black text. Both use the heading font (Unbounded). Width comes from `style`
// (flex, width or alignSelf); by default it stretches across its row.
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Grad } from './Grad';
import { Icon } from './Icon';
import { Press } from './Press';
import { Shimmer } from './Shimmer';
import { Txt } from './Txt';

export const BTN_VIOLET = ['#8B5CF6', '#6D28D9', '#4C1D95'] as const;

export type ButtonProps = {
  label: string; onPress: () => void;
  variant?: 'primary' | 'secondary';
  size?: 'lg' | 'md' | 'sm';
  icon?: string;
  stops?: readonly string[]; // primary gradient, light to deep (change the colour per screen)
  text?: string;             // label colour
  ink?: string;              // icon colour in the light circle of a large primary
  disabled?: boolean; id?: string; style?: StyleProp<ViewStyle>;
  right?: React.ReactNode;   // something after the label, like a PRO tag
};

const SIZES = { lg: { h: 64, r: 24, f: 17, i: 20 }, md: { h: 52, r: 18, f: 14.5, i: 17 }, sm: { h: 40, r: 14, f: 12.5, i: 15 } };
const rgba = (hex: string, a: number) => {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

let seq = 0;
export function Button({ label, onPress, variant = 'primary', size = 'md', icon, stops = BTN_VIOLET, text, ink, disabled, id, style, right }: ButtonProps) {
  const S = SIZES[size];
  const sid = React.useMemo(() => id || `btn${++seq}`, [id]);
  const primary = variant === 'primary';
  const fg = text || (primary ? '#FFFFFF' : '#0A0A0A');
  const deep = stops[stops.length - 1], mid = stops[Math.floor(stops.length / 2)];
  const circle = primary && size === 'lg' && !!icon;
  return (
    <Press onPress={disabled ? undefined : onPress} disabled={disabled} buzz to={0.97} accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }}
      style={[styles.btn, { height: S.h, borderRadius: S.r, gap: size === 'sm' ? 6 : 10, paddingHorizontal: size === 'sm' ? 14 : 18 },
        primary ? { borderColor: rgba(stops[0], 0.5), boxShadow: size === 'sm' ? 'none' : `0px 14px 32px -14px ${rgba(mid, 0.8)}` } : styles.white,
        disabled && styles.off, style]}>
      {primary ? <Grad radius={S.r} stops={stops} x1={0} y1={0} x2={1} y2={1} /> : null}
      {primary && !disabled && size !== 'sm' ? <Shimmer id={sid} strength={0.4} /> : null}
      {circle
        ? <View style={styles.ic}><Icon name={icon!} size={S.i} color={ink || deep} width={3} /></View>
        : icon ? <Icon name={icon} size={S.i} color={fg} width={2.6} /> : null}
      <Txt size={S.f} font="head" color={fg} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ flexShrink: 1 }}>{label}</Txt>
      {right}
    </Press>
  );
}

const styles = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch', overflow: 'hidden', borderWidth: 1 },
  white: { backgroundColor: '#F5F5F7', borderColor: '#FFFFFF', boxShadow: '0px 10px 24px -12px rgba(255,255,255,0.35)' },
  off: { opacity: 0.4, boxShadow: 'none' },
  ic: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.94)' },
});
