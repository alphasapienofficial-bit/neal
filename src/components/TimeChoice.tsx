// 5, 10 or 25 minutes, or your own number, as one capsule of options. Used by Pomodoro, Meditate and Breathe.
import React from 'react';
import { View } from 'react-native';
import { LineInput, Pills } from './TimerKit';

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

export function TimeChoice({ mins, custom, onMins, onCustom, on, onText, customLabel, customPh, free, onLocked }: Props) {
  const items = [...TIME_CHOICES.map((m) => ({ id: String(m), label: `${m} min`, lock: !!free && m !== free })), { id: 'custom', label: customLabel, lock: !!free }];
  return (
    <View style={{ gap: 10 }}>
      <Pills items={items} value={custom !== null ? 'custom' : String(mins)} on={on} onText={onText}
        onChange={(id) => { if (items.find((x) => x.id === id)?.lock) { onLocked?.(id === 'custom' ? 'c' : id); return; } if (id === 'custom') onCustom(custom ?? ''); else { onMins(Number(id)); onCustom(null); } }} />
      {custom !== null ? <LineInput value={custom} onChange={onCustom} placeholder={customPh} color={on} label={customLabel} numeric suffix="min" autoFocus /> : null}
    </View>
  );
}
