// The menu: slides in from the right as its own screen.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Linking, Share, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { openExactAlarmSettings, openNotificationSettings } from '../api/notifications';
import { manageSubscription } from '../api/purchases';
import { Glow, Grad, Shine } from '../components/Grad';
import { Icon } from '../components/Icon';
import { Portal } from '../components/Portal';
import { Press } from '../components/Press';
import { Label, Txt } from '../components/Txt';
import { useBack } from '../components/useBack';
import { content } from '../constants/content';
import { LINKS } from '../constants/links';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, font, th, THEME_IDS, THEME_KEY, ThemeId, themeId } from '../constants/theme';
import { Habit } from '../constants/types';
import { longDay } from '../helpers/dates';
import { isTask, repText } from '../helpers/habits';
import { exportAll } from '../store/storage';
import { useStore } from '../store';

const M = content.menu;

function Item({ icon, label, onPress, right, danger }: { icon: string; label: string; onPress?: () => void; right?: React.ReactNode; danger?: boolean }) {
  return (
    <Press to={0.99} onPress={onPress} disabled={!onPress} style={styles.item}>
      <View style={styles.itemIc}><Icon name={icon} size={17} color={danger ? colors.danger : colors.accentSoft} /></View>
      <Txt size={15} font="medium" color={danger ? colors.danger : colors.fg} style={{ flex: 1 }}>{label}</Txt>
      {right ?? (onPress ? <Icon name="chev" size={16} color={colors.faint} /> : null)}
    </Press>
  );
}

function EditHabits({ onBack, onEdit }: { onBack: () => void; onEdit: (h: Habit) => void }) {
  const { habits, setHabits, confirm, toast } = useStore();
  const list = habits.habits.filter((h) => !isTask(h));
  const move = (id: string, by: number) => setHabits((d) => {
    const hs = d.habits.filter((h) => !isTask(h)), ts = d.habits.filter(isTask);
    const i = hs.findIndex((h) => h.id === id), j = i + by;
    if (j < 0 || j >= hs.length) return;
    [hs[i], hs[j]] = [hs[j], hs[i]];
    d.habits = [...hs, ...ts];
  });
  return (
    <View style={{ gap: 14 }}>
      <Press onPress={onBack} style={styles.back}><Icon name="back" size={16} /><Txt size={14} font="semibold">{M.back}</Txt></Press>
      <Txt size={24} font="display">{M.editTitle}</Txt>
      <View style={styles.group}>
        {list.length ? list.map((h, i) => (
          <View key={h.id} style={styles.edRow}>
            <Press onPress={() => onEdit(h)} style={{ flex: 1 }}>
              <Txt size={15} font="semibold">{h.name}</Txt>
              <Txt size={12} color={colors.muted}>{repText(h.rep)}</Txt>
            </Press>
            <Press disabled={!i} onPress={() => move(h.id, -1)} style={[styles.sq, !i && { opacity: 0.3 }]}><Icon name="up" size={15} /></Press>
            <Press disabled={i >= list.length - 1} onPress={() => move(h.id, 1)} style={[styles.sq, i >= list.length - 1 && { opacity: 0.3 }]}><Icon name="down" size={15} /></Press>
            <Press onPress={() => confirm({ title: content.sheet.removeTitle(h.name), text: content.sheet.removeText, ok: content.common.remove, danger: true, onOk: () => { setHabits((d) => { d.habits = d.habits.filter((x) => x.id !== h.id); }); toast(content.sheet.removed(h.name)); } })} style={styles.sq}>
              <Icon name="trash" size={15} color={colors.danger} />
            </Press>
          </View>
        )) : <Txt size={14} color={colors.muted} style={{ padding: 16 }}>{M.editEmpty}</Txt>}
      </View>
    </View>
  );
}

export function Menu({ onClose, onEditHabit }: { onClose: () => void; onEditHabit: (h: Habit) => void }) {
  const { pro, openPro, restore, profile, setProfile, confirm, wipe, toast } = useStore();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const x = useRef(new Animated.Value(width)).current;
  const [editing, setEditing] = useState(false);
  const [kg, setKg] = useState(profile.weightKg ? String(profile.weightKg) : '');

  useEffect(() => {
    Animated.timing(x, { toValue: 0, duration: 300, easing: Easing.bezier(0.2, 0.9, 0.3, 1), useNativeDriver: true }).start();
  }, [x]);
  const close = () => Animated.timing(x, { toValue: width, duration: 220, easing: Easing.in(Easing.ease), useNativeDriver: true }).start(onClose);
  useBack(() => (editing ? setEditing(false) : close()));

  const saveKg = (v: string) => {
    setKg(v);
    const n = Number(v);
    if (n >= 35 && n <= 200) setProfile((p) => { p.weightKg = n; });
  };
  const pickTheme = (t: ThemeId) => {
    if (t === themeId) return;
    confirm({ title: M.themeTitle(M.themes[t]), text: M.themeText, ok: M.themeOk, onOk: async () => {
      await AsyncStorage.setItem(THEME_KEY, t).catch(() => {});
      try { require('react-native-restart').default.restart(); } catch { toast(M.themeReopen); }
    } });
  };
  const exportData = async () => {
    try { await Share.share({ title: 'Revybe data', message: await exportAll() }); } catch (e) {}
  };

  return (
    <Portal>
      <Animated.View style={[StyleSheet.absoluteFill, styles.wrap, { transform: [{ translateX: x }] }]}>
        <View style={[StyleSheet.absoluteFill, { height: 360 }]}><Glow spots={[{ x: 80, y: 0, r: 70, color: th('#5B3FE0'), a: 0.3 }]} /></View>
        <KeyboardAwareScrollView bottomOffset={30} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.inner, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 30 }]}>
          {editing ? <EditHabits onBack={() => setEditing(false)} onEdit={onEditHabit} /> : (
            <>
              <View style={styles.head}>
                <View style={{ flex: 1 }}>
                  <Txt size={26} font="display">{M.title}</Txt>
                  <Txt size={13} color={colors.muted}>{longDay()}</Txt>
                </View>
                <Press onPress={close} style={styles.closeBtn}><Txt size={14} font="bold">{M.close}</Txt></Press>
              </View>

              <Press to={0.98} onPress={() => (pro ? manageSubscription().catch(() => {}) : openPro())} style={styles.proCard}>
                <Grad radius={24} />
                <Shine radius={24} alpha={0.5} />
                <View style={styles.proIc}><Icon name={pro ? 'check' : 'star'} size={20} color={colors.accentSoft} width={3} /></View>
                <View style={{ flex: 1 }}>
                  <Txt size={17} font="display" color={colors.onAccent}>{pro ? content.pro.on : M.proCard}</Txt>
                  <Txt size={12.5} color={th('rgba(11,8,22,0.7)')}>{pro ? content.pro.manage : M.proCardSub}</Txt>
                </View>
                <Icon name="arrow" size={20} color={colors.onAccent} width={2.4} />
              </Press>

              <Label>{M.general}</Label>
              <View style={styles.group}>
                <Item icon="dumbbell" label={M.bodyWeight} right={
                  <View style={styles.kgBox}>
                    <TextInput value={kg} onChangeText={(v) => saveKg(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" maxLength={5} placeholder="70" placeholderTextColor={colors.faint} selectionColor={colors.accent} style={styles.kgIn} allowFontScaling={false} accessibilityLabel="Body weight in kilograms" />
                    <Txt size={13} color={colors.muted}>{M.kg}</Txt>
                  </View>
                } />
                <Item icon="flame" label={M.editHabits} onPress={() => setEditing(true)} />
              </View>

              <Label>{M.theme}</Label>
              <View style={styles.themes}>
                {THEME_IDS.map((t) => {
                  const on = t === themeId, sw = SWATCH[t];
                  return (
                    <Press key={t} to={0.95} onPress={() => pickTheme(t)} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={M.themes[t]} style={[styles.theme, { backgroundColor: sw.bg, borderColor: on ? sw.accent : 'rgba(255,255,255,0.1)' }]}>
                      <View style={styles.swatchRow}>
                        <View style={[styles.swatch, { backgroundColor: sw.card }]} />
                        <View style={[styles.swatchDot, { backgroundColor: sw.accent }]}>{on ? <Icon name="check" size={11} color="#0B0816" width={3.4} /> : null}</View>
                      </View>
                      <Txt size={12.5} font={on ? 'bold' : 'medium'} color={on ? '#FFFFFF' : 'rgba(255,255,255,0.7)'} numberOfLines={1}>{M.themes[t]}</Txt>
                    </Press>
                  );
                })}
              </View>

              <Label>{M.reminders}</Label>
              <View style={styles.group}>
                <Item icon="bell" label={M.notifications} onPress={openNotificationSettings} />
                <Item icon="timer" label={M.exactAlarms} onPress={openExactAlarmSettings} />
              </View>

              <Label>{M.data}</Label>
              <View style={styles.group}>
                <Item icon="download" label={M.exportData} onPress={exportData} />
                {!pro ? <Item icon="star" label={content.pro.restore} onPress={restore} /> : null}
                <Item icon="trash" danger label={M.deleteAll} onPress={() => confirm({ title: M.deleteTitle, text: M.deleteText, ok: M.deleteOk, danger: true, onOk: async () => { await wipe(); toast(M.deleted); } })} />
              </View>

              <Label>{M.about}</Label>
              <View style={styles.group}>
                <Item icon="doc" label={M.privacy} onPress={() => Linking.openURL(LINKS.privacy)} />
                <Item icon="doc" label={M.terms} onPress={() => Linking.openURL(LINKS.terms)} />
                <Item icon="mail" label={M.support} onPress={() => Linking.openURL(LINKS.support).catch(() => toast(LINKS.supportEmail))} />
              </View>
            </>
          )}
        </KeyboardAwareScrollView>
      </Animated.View>
    </Portal>
  );
}

// What each theme looks like, shown on its tile (fixed, so every tile shows its own look).
const SWATCH: Record<ThemeId, { bg: string; card: string; accent: string }> = {
  purple: { bg: '#140B2E', card: '#3B1E78', accent: '#A58BFF' },
  obsidian: { bg: '#000000', card: '#000000', accent: '#F2F2F4' },
  midnight: { bg: '#071226', card: '#16305C', accent: '#7FB0FF' },
};

const styles = StyleSheet.create({
  themes: { flexDirection: 'row', gap: 10 },
  theme: { flex: 1, gap: 12, padding: 12, borderRadius: 20, borderWidth: 1.5 },
  swatchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  swatch: { width: 34, height: 24, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  swatchDot: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  wrap: { backgroundColor: th('#050507'), zIndex: 45, elevation: 45 },
  inner: { paddingHorizontal: 18, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  closeBtn: { height: 40, paddingHorizontal: 16, borderRadius: 99, justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  proCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 24, marginBottom: 8, boxShadow: th('0px 16px 36px -14px rgba(106,76,240,0.95)') },
  proIc: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.onAccent },
  group: { borderRadius: 22, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', marginBottom: 6 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, minHeight: 56, borderBottomWidth: 1, borderBottomColor: colors.line },
  itemIc: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: th('rgba(165,139,255,0.1)') },
  kgBox: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, height: 38, borderRadius: 12, backgroundColor: colors.surf2 },
  kgIn: { minWidth: 46, color: colors.fg, fontFamily: font.display, fontSize: 14, textAlign: 'right', paddingVertical: 0 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 38, paddingHorizontal: 12, borderRadius: 99, backgroundColor: colors.surf },
  edRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  sq: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
});
