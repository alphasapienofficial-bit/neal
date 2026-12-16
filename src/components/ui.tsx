// The small building blocks: buttons, cards, chips, segmented tabs, inputs and steppers.
import React, { forwardRef, ReactNode } from 'react';
import { StyleProp, StyleSheet, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { colors, font } from '../constants/theme';
import { Button } from './Button';
import { Grad, Shine } from './Grad';
import { Icon } from './Icon';
import { Press } from './Press';
import { Label, Txt } from './Txt';

type BtnProps = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'text'; // ghost now draws as secondary
  icon?: string;
  small?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  locked?: boolean; // shows a small lock: tapping opens the Pro sheet
};
// Primary and secondary (ghost) are the shared Button; danger and text stay quiet.
export function Btn({ label, onPress, kind = 'primary', icon, small, disabled, style, locked }: BtnProps) {
  if (kind === 'primary' || kind === 'secondary' || kind === 'ghost') {
    return <Button label={label} onPress={onPress} variant={kind === 'primary' ? 'primary' : 'secondary'} size={small ? 'sm' : 'md'} icon={icon} disabled={disabled} style={style} right={locked ? <ProTag dark={kind !== 'primary'} /> : null} />;
  }
  const h = small ? 40 : 52, r = small ? 14 : 18;
  const primary = kind === 'primary';
  const fg = primary ? colors.onAccent : kind === 'danger' ? colors.danger : kind === 'text' ? colors.muted : colors.fg;
  return (
    <Press
      onPress={disabled ? undefined : onPress}
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={[
        styles.btn,
        { height: h, borderRadius: r, paddingHorizontal: small ? 14 : 20, opacity: disabled ? 0.45 : 1 },
        primary && { boxShadow: '0px 10px 26px -10px rgba(229,229,229,0.38)' },
        kind === 'ghost' && styles.ghost,
        kind === 'danger' && styles.dangerBg,
        style,
      ]}
    >
      {primary ? <><Grad radius={r} /><Shine radius={r} /></> : null}
      {icon ? <Icon name={icon} size={small ? 16 : 19} color={fg} width={2.4} /> : null}
      <Txt size={small ? 12.5 : 14.5} font="head" color={fg} numberOfLines={1}>{label}</Txt>
      {locked ? <ProTag /> : null}
    </Press>
  );
}

// The small PRO pill with a lock.
export function ProTag({ dark }: { dark?: boolean }) {
  return (
    <View style={[styles.proTag, dark && { backgroundColor: colors.onAccent }]}>
      {dark ? null : <Grad radius={99} />}
      <Icon name="lock" size={10} color={dark ? colors.accentSoft : colors.onAccent} width={2.8} />
      <Txt size={9.5} font="bold" color={dark ? colors.accentSoft : colors.onAccent} spacing={0.08}>PRO</Txt>
    </View>
  );
}

// A raised surface with a fine light edge.
export function Card({ children, style, onPress, pad = 16, label }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; pad?: number; label?: string }) {
  const inner = [styles.card, { padding: pad }, style];
  if (onPress) return <Press onPress={onPress} to={0.98} style={inner} accessibilityLabel={label}>{children}</Press>;
  return <View style={inner}>{children}</View>;
}

export function Chip({ label, on, onPress, locked, small, count }: { label: string; on?: boolean; onPress: () => void; locked?: boolean; small?: boolean; count?: number }) {
  return (
    <Press
      onPress={onPress}
      accessibilityState={{ selected: !!on }}
      style={[styles.chip, small && { height: 34, paddingHorizontal: 12 }, on && styles.chipOn]}
    >
      {on ? <><Grad radius={99} /><Shine radius={99} alpha={0.35} /></> : null}
      <Txt size={small ? 12.5 : 13.5} font="semibold" color={on ? colors.onAccent : locked ? colors.faint : colors.fg}>{label}</Txt>
      {count != null ? <Txt size={11} font="bold" color={on ? 'rgba(11,8,22,0.6)' : colors.faint}>{count}</Txt> : null}
      {locked ? <Icon name="lock" size={12} color={colors.accentSoft} width={2.6} /> : null}
    </Press>
  );
}

// Two or more tabs in a pill track, the selected one filled with the gradient.
export function Seg<T extends string>({ items, value, onChange, style }: { items: { id: T; label: string; badge?: string; locked?: boolean }[]; value: T; onChange: (v: T) => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.seg, style]}>
      {items.map((it) => {
        const on = it.id === value;
        return (
          <Press key={it.id} onPress={() => onChange(it.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[styles.segBtn, on && { boxShadow: '0px 8px 20px -8px rgba(229,229,229,0.36)' }]}>
            {on ? <><Grad radius={99} /><Shine radius={99} alpha={0.4} /></> : null}
            <Txt size={14} font="bold" color={on ? colors.onAccent : colors.muted} numberOfLines={1}>{it.label}</Txt>
            {it.badge ? (
              <View style={[styles.badge, on && { backgroundColor: colors.onAccent }]}>
                <Txt size={10.5} font="bold" color={on ? colors.accentSoft : colors.onAccent}>{it.badge}</Txt>
              </View>
            ) : null}
            {it.locked ? <View style={[styles.lockDot, on && { backgroundColor: colors.onAccent }]}><Icon name="lock" size={9} color={on ? colors.accentSoft : colors.onAccent} width={3} /></View> : null}
          </Press>
        );
      })}
    </View>
  );
}

type FieldProps = TextInputProps & { label?: string; error?: string; big?: boolean; right?: ReactNode };
export const Field = forwardRef<TextInput, FieldProps>(({ label, error, big, right, style, multiline, ...rest }, ref) => {
  const [focus, setFocus] = React.useState(false);
  return (
    <View style={styles.field}>
      {label ? <Label>{label}</Label> : null}
      <View style={[styles.inputWrap, focus && styles.inputFocus, multiline && { alignItems: 'flex-start' }]}>
        <TextInput
          ref={ref}
          placeholderTextColor={colors.faint}
          selectionColor={colors.accent}
          cursorColor={colors.accent}
          underlineColorAndroid="transparent"
          allowFontScaling={false}
          multiline={multiline}
          onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }}
          onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
          style={[styles.input, big && styles.inputBig, multiline && styles.inputMulti, style]}
          {...rest}
        />
        {right}
      </View>
      {error ? <Txt size={13} color={colors.danger}>{error}</Txt> : null}
    </View>
  );
});

// − value + with a number input in the middle.
export function Stepper({ value, onChange, by = 1, min = 0, label, placeholder, decimal, big }: { value: string; onChange: (v: string) => void; by?: number; min?: number; label: string; placeholder?: string; decimal?: boolean; big?: boolean }) {
  const bump = (d: number) => {
    const v = Math.round(((parseFloat(value) || 0) + d) * 10) / 10;
    onChange(v < min ? (min > 0 ? String(min) : '') : String(v));
  };
  return (
    <View style={styles.field}>
      <Label>{label}</Label>
      <View style={styles.stepper}>
        <Press onPress={() => bump(-by)} style={styles.stepBtn} accessibilityLabel={`Less ${label}`}><Txt size={24} font="medium">−</Txt></Press>
        <TextInput
          value={value}
          onChangeText={(t) => onChange(t.replace(decimal ? /[^0-9.]/g : /[^0-9]/g, ''))}
          keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
          placeholder={placeholder}
          placeholderTextColor={colors.faint}
          selectionColor={colors.accent}
          allowFontScaling={false}
          style={[styles.stepIn, big && styles.stepInBig]}
          accessibilityLabel={label}
        />
        <Press onPress={() => bump(by)} style={styles.stepBtn} accessibilityLabel={`More ${label}`}><Txt size={24} font="medium">+</Txt></Press>
      </View>
    </View>
  );
}

export function Toggle({ on, onPress, label, sub }: { on: boolean; onPress: () => void; label: string; sub?: string }) {
  return (
    <Press onPress={onPress} to={0.99} accessibilityRole="switch" accessibilityState={{ checked: on }} style={styles.toggleRow}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt size={15} font="medium">{label}</Txt>
        {sub ? <Txt size={12.5} color={colors.muted}>{sub}</Txt> : null}
      </View>
      <View style={[styles.track, on && { backgroundColor: colors.accentDeep }]}>
        {on ? <Grad radius={99} /> : null}
        <View style={[styles.knob, on && { transform: [{ translateX: 18 }] }]} />
      </View>
    </Press>
  );
}

// Big centred line for empty lists.
export function Empty({ title, sub, icon = 'flame' }: { title: string; sub?: string; icon?: string }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIc}>
        <Grad radius={22} />
        <Shine radius={22} />
        <Icon name={icon} size={26} color={colors.onAccent} width={2.4} />
      </View>
      <Txt size={18} font="display" center>{title}</Txt>
      {sub ? <Txt size={14} color={colors.muted} center style={{ maxWidth: 280 }}>{sub}</Txt> : null}
    </View>
  );
}

export const VegMark = ({ veg }: { veg: boolean }) => (
  <View style={[styles.vt, { borderColor: veg ? colors.veg : colors.nonveg }]}>
    <View style={veg ? styles.vdot : styles.vtri} />
  </View>
);

const styles = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  ghost: { backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.lineHi },
  dangerBg: { backgroundColor: 'rgba(255,107,107,0.08)', borderWidth: 1, borderColor: 'rgba(255,107,107,0.3)' },
  proTag: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, height: 18, borderRadius: 99 },
  card: { backgroundColor: colors.surf, borderRadius: 22, borderWidth: 1, borderColor: colors.line, boxShadow: '0px 12px 32px -12px rgba(0,0,0,0.8)' },
  chip: { height: 40, paddingHorizontal: 15, borderRadius: 99, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  chipOn: { borderColor: 'transparent' },
  seg: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: 99, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line},
  segBtn: { flex: 1, height: 44, borderRadius: 99, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 8 },
  badge: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  lockDot: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  field: { gap: 8 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line, paddingRight: 6 },
  inputFocus: { borderColor: colors.accent, boxShadow: '0px 0px 0px 3px rgba(247,247,247,0.08)' },
  input: { flex: 1, minHeight: 52, paddingHorizontal: 16, paddingVertical: 12, color: colors.fg, fontFamily: font.medium, fontSize: 14 },
  inputBig: { fontFamily: font.display, fontSize: 20, textAlign: 'center', minHeight: 64 },
  inputMulti: { minHeight: 110, textAlignVertical: 'top' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 18, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line, padding: 6 },
  stepBtn: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf3 },
  stepInBig: { fontSize: 34, paddingVertical: 10 },
  stepIn: { flex: 1, textAlign: 'center', color: colors.fg, fontFamily: font.display, fontSize: 20, paddingVertical: 6 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  track: { width: 46, height: 28, borderRadius: 99, backgroundColor: colors.surf3, padding: 3, borderWidth: 1, borderColor: colors.line },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.white },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 36, paddingHorizontal: 20 },
  emptyIc: { width: 64, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 6, boxShadow: '0px 14px 34px -12px rgba(229,229,229,0.41)' },
  vt: { width: 16, height: 16, borderRadius: 4, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  vdot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.veg },
  vtri: { width: 0, height: 0, borderLeftWidth: 4, borderRightWidth: 4, borderBottomWidth: 7, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: colors.nonveg },
});
