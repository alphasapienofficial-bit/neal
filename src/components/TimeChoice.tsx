// 5, 10 or 25 minutes, or your own number, as vertical time cards. Used by Pomodoro, Meditate and Breathe.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../constants/theme';
import { Icon } from './Icon';
import { Press } from './Press';
import { LineInput } from './TimerKit';
import { Txt } from './Txt';

export const TIME_CHOICES = [5, 10, 25];

// The minutes picked: an option, or a custom number from 1 to max (0 while there is no valid answer).
export const chosenMins = (mins: number, custom: string | null, max = 180) => {
  if (custom === null) return mins;
  const n = Math.round(Number(custom));
  return n >= 1 && n <= max ? n : 0;
};

type Props = {
  mins: number; custom: string | null;
  onMins: (m: number) => void; onCustom: (v: string | null) => void;
  on: string; onText: string; customLabel: string; customPh: string;
  free?: number; onLocked?: (id: string) => void; // with `free`, only that many minutes is open; the rest show a lock and call onLocked
};

// Four tall cards side by side: the number big with "min" under it, and Custom with a pencil. The chosen
// card fills with the screen's colour; a locked one keeps a small PRO tag in its corner.
export function TimeChoice({ mins, custom, onMins, onCustom, on, onText, customLabel, customPh, free, onLocked }: Props) {
  const items = [...TIME_CHOICES.map((m) => ({ id: String(m), lock: !!free && m !== free })), { id: 'custom', lock: !!free }];
  const value = custom !== null ? 'custom' : String(mins);
  const pick = (id: string, lock: boolean) => {
    if (lock) { onLocked?.(id === 'custom' ? 'c' : id); return; }
    if (id === 'custom') onCustom(custom ?? ''); else { onMins(Number(id)); onCustom(null); }
  };
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.row}>
        {items.map((it) => {
          const sel = it.id === value, isC = it.id === 'custom';
          const fg = sel ? onText : it.lock ? colors.muted : colors.fg;
          return (
            <Press key={it.id} to={0.94} onPress={() => pick(it.id, it.lock)} style={[styles.card, sel && { borderColor: on }]}
              accessibilityRole="radio" accessibilityState={{ selected: sel }} accessibilityLabel={isC ? customLabel : `${it.id} min`}>
              <View pointerEvents="none" style={[styles.fill, { backgroundColor: on, opacity: sel ? 1 : 0 }]} />
              {isC
                ? <View style={[styles.pen, { backgroundColor: sel ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.08)' }]}><Icon name="edit" size={16} color={fg} width={2.3} /></View>
                : <Txt size={26} font="head" color={fg} lh={1.15}>{it.id}</Txt>}
              <Txt size={11.5} font="semibold" color={sel ? onText : colors.muted} style={{ letterSpacing: 0.3, opacity: sel ? 0.85 : 1 }} numberOfLines={1}>{isC ? customLabel : 'min'}</Txt>
              {it.lock ? <View style={styles.pro}><Txt size={8} font="bold" color="#F5C04A" style={{ letterSpacing: 0.4 }}>PRO</Txt></View> : null}
            </Press>
          );
        })}
      </View>
      {custom !== null ? <LineInput value={custom} onChange={onCustom} placeholder={customPh} color={on} label={customLabel} numeric suffix="min" autoFocus /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  card: { flex: 1, height: 92, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 4, overflow: 'hidden', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  fill: { ...StyleSheet.absoluteFillObject, borderRadius: 19 },
  pen: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  pro: { position: 'absolute', top: 6, right: 6, paddingHorizontal: 5, paddingVertical: 1.5, borderRadius: 6, backgroundColor: 'rgba(245,192,74,0.14)', borderWidth: 1, borderColor: 'rgba(245,192,74,0.35)' },
});
