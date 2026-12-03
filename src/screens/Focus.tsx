// Focus: one big ring, the time in the middle, presets underneath, and a break question at the end.
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { askToNotify, cancelFocusEnd, canNotify, scheduleFocusEnd } from '../api/notifications';
import { Glow, Grad } from '../components/Grad';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { Label, Txt } from '../components/Txt';
import { Btn, Field } from '../components/ui';
import { content } from '../constants/content';
import { colors, GRAD, GRAD_BREAK } from '../constants/theme';
import { FocusMode } from '../constants/types';
import { finish, fmt, focusedToday, FREE_MIN, leftOf, minsOf, PRESETS, setMode } from '../helpers/focus';
import { useStore } from '../store';

const F = content.focus;

// Start, pause and the end of the timer. Used by the screen and the centre nav button.
export function useFocusActions() {
  const { focus, setFocus, toast } = useStore();
  const toggle = useCallback(async () => {
    if (focus.end) {
      setFocus((f) => { f.left = leftOf(f); f.end = 0; });
      cancelFocusEnd();
      return;
    }
    const left = leftOf(focus), end = Date.now() + left * 1000;
    setFocus((f) => { f.end = end; });
    if (!(await canNotify())) await askToNotify();
    scheduleFocusEnd(end, focus.mode !== 'focus');
  }, [focus, setFocus]);
  const reset = useCallback(() => {
    setFocus((f) => setMode(f, f.mode));
    cancelFocusEnd();
  }, [setFocus]);
  const startBreak = useCallback((m: FocusMode) => {
    const end = Date.now() + minsOf(focus, m) * 60000;
    setFocus((f) => { f.ask = false; setMode(f, m, true); f.end = end; });
    scheduleFocusEnd(end, true);
  }, [focus, setFocus]);
  const skipBreak = useCallback(() => {
    setFocus((f) => { f.ask = false; setMode(f, 'focus'); });
    cancelFocusEnd();
  }, [setFocus]);
  // Called every tick: ends the timer when it runs out.
  const check = useCallback(() => {
    if (!focus.end || leftOf(focus) > 0) return;
    const wasFocus = focus.mode === 'focus';
    setFocus((f) => { finish(f); });
    Vibration.vibrate([0, 200, 100, 200]);
    if (!wasFocus) toast(F.breakOver);
  }, [focus, setFocus, toast]);
  return { toggle, reset, startBreak, skipBreak, check };
}

export function FocusScreen({ visible, bottom }: { visible: boolean; bottom: number }) {
  const { focus, setFocus, pro, openPro, toast } = useStore();
  const { reset, startBreak, skipBreak, check } = useFocusActions();
  const { width, height } = useWindowDimensions();
  const [, setNow] = useState(0);
  const [custom, setCustom] = useState<string | null>(null);

  // Keep time while running, and catch a timer that ran out while the app was closed.
  useEffect(() => {
    check();
    if (!focus.end) return;
    const t = setInterval(() => { setNow(Date.now()); check(); }, 500);
    return () => clearInterval(t);
  }, [focus.end, check]);

  const run = !!focus.end, left = leftOf(focus), total = minsOf(focus, focus.mode) * 60;
  const isBreak = focus.mode !== 'focus';
  const size = Math.min(width * 0.84, 380, height * 0.46);
  const r = 108, circ = 2 * Math.PI * r;
  const isCustom = !PRESETS.includes(focus.focus);
  const today = focusedToday(focus);

  const choose = (n: number | 'c') => {
    if (n !== FREE_MIN && !pro) { openPro(F.proWhy(String(n))); return; }
    if (run && focus.mode === 'focus') { toast(F.pauseFirst); return; }
    if (n === 'c') { setCustom(String(focus.focus)); return; }
    setFocus((f) => { f.focus = n; if (f.mode === 'focus') { f.end = 0; f.left = n * 60; } });
  };
  const label = { focus: F.focus, short: F.short, long: F.long }[focus.mode];

  return (
    <>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        <View style={{ width: size, height: size, marginTop: 4 }}>
          <View style={[StyleSheet.absoluteFill, { transform: [{ scale: 1.25 }] }]}>
            <Glow spots={[{ x: 50, y: 50, r: 46, color: isBreak ? '#3CC79A' : '#7A5CFF', a: 0.32 }]} />
          </View>
          <Svg width={size} height={size} viewBox="0 0 240 240">
            <Defs>
              <LinearGradient id="fg" x1="0" y1="0" x2="1" y2="1">
                {(isBreak ? GRAD_BREAK : GRAD).map((c, i, a) => <Stop key={i} offset={i / (a.length - 1)} stopColor={c} />)}
              </LinearGradient>
            </Defs>
            <Circle cx={120} cy={120} r={r} stroke="#15141C" strokeWidth={10} fill="none" />
            <Circle cx={120} cy={120} r={r} stroke="url(#fg)" strokeWidth={10} fill="none" strokeLinecap="round"
              strokeDasharray={`${(left / total) * circ} ${circ}`} transform="rotate(-90 120 120)" />
          </Svg>
          <View style={[styles.center, { margin: size * 0.11, borderRadius: size }]}>
            <Label color={isBreak ? colors.mintSoft : colors.accentSoft}>{label}</Label>
            <Txt size={Math.min(72, size * 0.2)} lh={1} font="display" spacing={-0.04} color={colors.white}>{fmt(left)}</Txt>
            <Txt size={13} color={colors.muted}>{isBreak ? F.breathe : run ? F.running : F.session(focus.focus)}</Txt>
          </View>
        </View>

        <View style={styles.ctl}>
          <Press onPress={reset} style={styles.small} accessibilityLabel={F.reset}><Icon name="reset" size={19} /></Press>
          {isBreak ? <Press onPress={skipBreak} style={styles.small} accessibilityLabel={F.endBreak}><Icon name="skip" size={18} /></Press> : null}
        </View>

        <View style={styles.presets} accessibilityRole="radiogroup">
          {PRESETS.map((n) => {
            const on = focus.focus === n, locked = n !== FREE_MIN && !pro;
            return (
              <Press key={n} onPress={() => choose(n)} accessibilityState={{ selected: on }} accessibilityLabel={`${n} minutes${locked ? ', Pro' : ''}`} style={[styles.pre, on && styles.preOn]}>
                {on ? <Grad radius={14} /> : null}
                <Txt size={16} font="bold" color={on ? colors.onAccent : locked ? colors.faint : colors.fg}>{String(n)}</Txt>
                <Txt size={10} font="semibold" color={on ? 'rgba(11,8,22,0.65)' : colors.faint}>{F.min}</Txt>
                {locked ? <View style={styles.lock}><Grad radius={9} /><Icon name="lock" size={10} color={colors.onAccent} width={2.8} /></View> : null}
              </Press>
            );
          })}
          <Press onPress={() => choose('c')} accessibilityState={{ selected: isCustom }} style={[styles.pre, isCustom && styles.preOn]}>
            {isCustom ? <Grad radius={14} /> : null}
            <Txt size={isCustom ? 13 : 11.5} font="bold" color={isCustom ? colors.onAccent : pro ? colors.fg : colors.faint}>{isCustom ? `${focus.focus}m` : F.custom}</Txt>
            {!pro ? <View style={styles.lock}><Grad radius={9} /><Icon name="lock" size={10} color={colors.onAccent} width={2.8} /></View> : null}
          </Press>
        </View>
        <Txt size={13} color={colors.muted} center>{F.stat(today.n, today.min)}</Txt>
      </ScrollView>

      {visible && focus.ask ? (
        <Sheet onClose={skipBreak} footer={<Btn label={F.skipBreak} kind="text" onPress={skipBreak} />}>
          <View style={styles.doneHead}>
            <View style={styles.doneIc}><Grad radius={26} /><Icon name="check" size={24} color={colors.onAccent} width={3} /></View>
            <Txt size={22} font="display" center>{F.doneTitle}</Txt>
            <Txt size={14.5} color={colors.muted} center>{F.doneText}</Txt>
          </View>
          <View style={styles.brk}>
            {(['short', 'long'] as const).map((m) => (
              <Press key={m} onPress={() => startBreak(m)} style={styles.brkBtn}>
                <Txt size={16} font="bold">{m === 'short' ? F.shortBtn : F.longBtn}</Txt>
                <Txt size={13} color={colors.mintSoft}>{m === 'short' ? F.shortLen : F.longLen}</Txt>
              </Press>
            ))}
          </View>
        </Sheet>
      ) : null}

      {custom !== null ? (
        <Sheet onClose={() => setCustom(null)} title={F.customTitle} footer={(close) => (
          <Btn label={F.set} onPress={() => {
            const n = Math.round(Number(custom));
            if (!(n >= 1 && n <= 180)) return;
            setFocus((f) => { f.focus = n; if (f.mode === 'focus') { f.end = 0; f.left = n * 60; } });
            close();
          }} />
        )}>
          <Field big value={custom} onChangeText={(v) => setCustom(v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" autoFocus maxLength={3} placeholder="25" label={F.minutes} />
        </Sheet>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 24, paddingHorizontal: 16, paddingTop: 8 },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#07060D', borderWidth: 1, borderColor: 'rgba(157,140,255,0.16)', boxShadow: 'inset 0px 1px 0px rgba(255,255,255,0.12)' },
  ctl: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  small: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  smallGhost: { width: 46, height: 46 },
  main: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 54, paddingLeft: 20, paddingRight: 26, borderRadius: 99, boxShadow: '0px 12px 30px -10px rgba(110,80,240,0.8)' },
  presets: { flexDirection: 'row', gap: 6, width: '100%', maxWidth: 460 },
  pre: { flex: 1, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0D0D11', borderWidth: 1, borderColor: colors.line },
  preOn: { borderColor: 'transparent', boxShadow: '0px 6px 18px -8px rgba(110,80,240,0.8)' },
  lock: { position: 'absolute', top: -6, right: -5, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  doneHead: { alignItems: 'center', gap: 8, paddingTop: 6 },
  doneIc: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', marginBottom: 4, boxShadow: '0px 10px 28px -8px rgba(106,76,240,0.8)' },
  brk: { flexDirection: 'row', gap: 10 },
  brkBtn: { flex: 1, gap: 2, paddingVertical: 16, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(60,199,154,0.35)', backgroundColor: 'rgba(60,199,154,0.1)' },
});
