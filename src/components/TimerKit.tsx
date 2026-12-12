// Small pieces shared by the Pomodoro, Meditate and Breathe screens. No sheets, no scroll views and
// no endless JS animations: each screen is one plain view, so every tap lands and nothing runs hidden.
import React, { ReactNode, useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { colors, font } from '../constants/theme';
import { useTicker } from '../helpers/useTicker';
import { Grad, Shine } from './Grad';
import { Icon } from './Icon';
import { Press } from './Press';
import { Txt } from './Txt';

// ---------- a countdown kept in local state ----------
// It stores the end time while running and the seconds left while paused, and works out the rest on each
// draw, so it stays right however often the screen redraws. onDone gets the seconds the session lasted.
export function useCountdown(onDone: (secs: number) => void) {
  const [endAt, setEndAt] = useState(0); // running: when it ends
  const [left, setLeft] = useState(0); // paused: seconds left (0 = not started)
  const [total, setTotal] = useState(0); // the full length, for the progress ring
  const running = endAt > 0;
  const started = running || left > 0;
  const remain = running ? Math.max(0, Math.ceil((endAt - Date.now()) / 1000)) : left;
  useTicker(running);
  useEffect(() => {
    if (running && remain <= 0) { setEndAt(0); setLeft(0); onDone(total); }
  });
  return {
    running, started, remain, total,
    start: (secs: number) => { setTotal(secs); setLeft(0); setEndAt(Date.now() + secs * 1000); },
    pause: () => { setLeft(remain); setEndAt(0); },
    resume: () => { setEndAt(Date.now() + left * 1000); },
    // ends now and reports how long it ran
    stop: () => { const done = total - remain; setEndAt(0); setLeft(0); onDone(done); },
    addMinute: () => { setTotal((t) => t + 60); if (running) setEndAt((e) => e + 60000); else setLeft((l) => l + 60); },
  };
}

// ---------- a progress ring with anything in the middle ----------
export function Ring({ size, frac, stops, track = 'rgba(255,255,255,0.08)', width = 10, children }: { size: number; frac: number; stops: readonly string[]; track?: string; width?: number; children?: ReactNode }) {
  const c = size / 2, r = c - width / 2 - 2, C = 2 * Math.PI * r;
  const f = Math.max(0, Math.min(1, frac));
  const id = `ring${stops.join('').replace(/[^0-9a-z]/gi, '')}`;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            {stops.map((s, i) => <Stop key={i} offset={i / Math.max(1, stops.length - 1)} stopColor={s} />)}
          </LinearGradient>
        </Defs>
        <Circle cx={c} cy={c} r={r} stroke={track} strokeWidth={width} fill="none" />
        {f > 0 ? <Circle cx={c} cy={c} r={r} stroke={`url(#${id})`} strokeWidth={width} fill="none" strokeLinecap="round" strokeDasharray={`${f * C} ${C}`} transform={`rotate(-90 ${c} ${c})`} /> : null}
      </Svg>
      {children}
    </View>
  );
}

// ---------- buttons ----------
export function BigButton({ label, icon = 'play', onPress, stops, text = '#FFFFFF', disabled }: { label: string; icon?: string; onPress: () => void; stops: readonly string[]; text?: string; disabled?: boolean }) {
  return (
    <Press onPress={onPress} disabled={disabled} buzz to={0.96} style={[styles.big, disabled && { opacity: 0.35 }]} accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }}>
      <Grad radius={99} stops={stops} />
      <Shine radius={99} alpha={0.4} />
      <Icon name={icon} size={18} color={text} width={2.4} />
      <Txt size={16} font="semibold" color={text}>{label}</Txt>
    </Press>
  );
}

// Stop on the left, a big play/pause in the middle, and an optional extra button on the right.
export function Controls({ running, onStop, onToggle, stops, text = '#FFFFFF', extra, labels }: {
  running: boolean; onStop: () => void; onToggle: () => void; stops: readonly string[]; text?: string;
  extra?: { label: string; onPress: () => void; icon?: string; caption?: string };
  labels: { stop: string; pause: string; resume: string };
}) {
  return (
    <View style={styles.ctl}>
      <Press onPress={onStop} style={styles.small} accessibilityLabel={labels.stop}><Icon name="stop" size={18} /></Press>
      <Press onPress={onToggle} buzz to={0.92} style={styles.toggle} accessibilityLabel={running ? labels.pause : labels.resume}>
        <Grad radius={38} stops={stops} />
        <Shine radius={38} alpha={0.4} />
        <Icon name={running ? 'pause' : 'play'} size={28} color={text} />
      </Press>
      {extra ? (
        <Press onPress={extra.onPress} style={styles.small} accessibilityLabel={extra.label}>
          {extra.icon ? <Icon name={extra.icon} size={18} /> : <Txt size={14} font="semibold">{extra.caption || ''}</Txt>}
        </Press>
      ) : <View style={styles.smallSpace} />}
    </View>
  );
}

// ---------- a row of choices, one selected ----------
export function Segments<T extends string>({ items, value, onChange, on, onText }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void; on: string; onText: string }) {
  return (
    <View style={styles.segs}>
      {items.map((it) => {
        const sel = it.id === value;
        return (
          <Press key={it.id} to={0.95} onPress={() => onChange(it.id)} style={[styles.seg, sel && { backgroundColor: on, borderColor: on }]} accessibilityRole="radio" accessibilityState={{ selected: sel }} accessibilityLabel={it.label}>
            <Txt size={13} font="semibold" color={sel ? onText : colors.fg} numberOfLines={1}>{it.label}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

// A heading for a choice on the screen.
export function Ask({ children, hint }: { children: string; hint?: string }) {
  return (
    <View style={{ gap: 2 }}>
      <Txt size={22} font="head">{children}</Txt>
      {hint ? <Txt size={13} color={colors.muted}>{hint}</Txt> : null}
    </View>
  );
}

// A large one-line text box with an underline that lights up in `color` while typing.
export function LineInput({ value, onChange, placeholder, color, label }: { value: string; onChange: (v: string) => void; placeholder?: string; color: string; label: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.line, focused && { borderBottomColor: color }]}>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.faint}
        maxLength={80}
        returnKeyType="done"
        autoCorrect={false}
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
  line: { borderBottomWidth: 2, borderBottomColor: 'rgba(255,255,255,0.16)' },
  input: { height: 48, fontFamily: font.medium, fontSize: 18, color: colors.fg, paddingVertical: 0, paddingHorizontal: 0, textAlignVertical: 'center' },
  big: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 56, borderRadius: 99 },
  ctl: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24 },
  small: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  smallSpace: { width: 56, height: 56 },
  toggle: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  segs: { flexDirection: 'row', gap: 8 },
  seg: { flex: 1, height: 44, borderRadius: 99, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
});
