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
import { Seg } from '../components/ui';
import { useBack } from '../components/useBack';
import { useBackup } from '../components/useBackup';
import { content } from '../constants/content';
import { LINKS } from '../constants/links';
import { colors, font } from '../constants/theme';
import { Habit } from '../constants/types';
import { longDay } from '../helpers/dates';
import { isTask, repText } from '../helpers/habits';
import { exportAll } from '../store/storage';
import { useStore } from '../store';

const M = content.menu;

function Item({ icon, label, onPress, right, danger }: { icon: string; label: string; onPress?: () => void; right?: React.ReactNode; danger?: boolean }) {
  return (
    <Press to={0.99} onPress={onPress} disabled={!onPress} style={styles.item} accessibilityLabel={label}>
      <View style={styles.itemIc}><Icon name={icon} size={17} color={danger ? colors.danger : colors.accentSoft} /></View>
      <Txt size={15} font="medium" color={danger ? colors.danger : colors.fg} style={{ flex: 1 }}>{label}</Txt>
      {right ?? (onPress ? <Icon name="chev" size={16} color={colors.faint} /> : null)}
    </Press>
  );
}


export function Menu({ onClose, onEditHabit }: { onClose: () => void; onEditHabit: (h: Habit) => void }) {
  const { pro, openPro, restore, confirm, wipe, toast, prefs, setPrefs } = useStore();
  const insets = useSafeAreaInsets();
  const bk = useBackup();
  const { width } = useWindowDimensions();
  const x = useRef(new Animated.Value(width)).current;

  useEffect(() => {
    Animated.timing(x, { toValue: 0, duration: 300, easing: Easing.bezier(0.2, 0.9, 0.3, 1), useNativeDriver: true }).start();
  }, [x]);
  const close = () => Animated.timing(x, { toValue: width, duration: 220, easing: Easing.in(Easing.ease), useNativeDriver: true }).start(onClose);
  useBack(() => close());

  const exportData = async () => {
    try { await Share.share({ title: 'Revybe data', message: await exportAll() }); } catch (e) {}
  };

  return (
    <Portal>
      <Animated.View style={[StyleSheet.absoluteFill, styles.wrap, { transform: [{ translateX: x }] }]}>
        <View style={[StyleSheet.absoluteFill, { height: 360 }]}><Glow spots={[{ x: 80, y: 0, r: 70, color: '#DFDFDF', a: 0.3 }]} /></View>
        <KeyboardAwareScrollView bottomOffset={30} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.inner, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 30 }]}>
          {(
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
                  <Txt size={12.5} color={'rgba(11,8,22,0.7)'}>{pro ? content.pro.manage : M.proCardSub}</Txt>
                </View>
                <Icon name="arrow" size={20} color={colors.onAccent} width={2.4} />
              </Press>

              <Label>{M.view}</Label>
              <Seg items={[{ id: 'list', label: M.viewList }, { id: 'focus', label: M.viewFocus }]} value={prefs.homeView === 'focus' ? 'focus' : 'list'} onChange={(v) => setPrefs((p) => { p.homeView = v as 'list' | 'focus'; })} />

              <Label>{M.backup}</Label>
              <View style={styles.group}>
                {!pro ? (
                  <Item icon="lock" label={M.backupPro} onPress={() => openPro(M.backupPro)} right={<View style={styles.proBadge}><Txt size={9} font="bold" color="#F5C04A">PRO</Txt></View>} />
                ) : !bk.sync ? (
                  <>
                    <Item icon="download" label={M.backupOn} onPress={bk.busy ? undefined : bk.signIn} />
                    <Txt size={12} color={colors.faint} style={{ paddingHorizontal: 14, paddingBottom: 12 }}>{M.backupHint}</Txt>
                  </>
                ) : (
                  <>
                    <View style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 2 }}>
                      <Txt size={14} font="semibold">{bk.sync.email}</Txt>
                      <Txt size={12} color={colors.muted}>{bk.sync.at ? M.backupLast(new Date(bk.sync.at).toLocaleString()) : M.backupNever}</Txt>
                    </View>
                    <Item icon="arrowUp" label={M.backupNow} onPress={bk.busy ? undefined : bk.backupNow} />
                    <Item icon="download" label={M.backupRestore} onPress={bk.busy ? undefined : bk.restore} />
                    <Item icon="back" label={M.backupOut} onPress={bk.busy ? undefined : bk.signOut} />
                    <Item icon="trash" danger label={M.backupDelete} onPress={bk.busy ? undefined : bk.del} />
                  </>
                )}
              </View>
              <View style={styles.what}>
                <Txt size={12.5} font="semibold" color={colors.muted}>{M.backupWhat}</Txt>
                {M.backupItems.map((t) => (
                  <View key={t} style={styles.whatRow}>
                    <Icon name="check" size={12} color={colors.accentSoft} width={3} />
                    <Txt size={12.5} color={colors.fg} style={{ flex: 1 }} lh={1.4}>{t}</Txt>
                  </View>
                ))}
                <Txt size={12} color={colors.faint} lh={1.4}>{M.backupNot}</Txt>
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

const styles = StyleSheet.create({
  what: { gap: 6, marginTop: -4, marginBottom: 6, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.03)', borderWidth: 1, borderColor: colors.line },
  whatRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  proBadge: { paddingHorizontal: 5, paddingVertical: 1, borderRadius: 6, backgroundColor: 'rgba(245,192,74,0.16)', borderWidth: 1, borderColor: 'rgba(245,192,74,0.4)' },
  wrap: { backgroundColor: '#050507', zIndex: 45, elevation: 45 },
  inner: { paddingHorizontal: 18, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  closeBtn: { height: 40, paddingHorizontal: 16, borderRadius: 99, justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  proCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 24, marginBottom: 8, boxShadow: '0px 16px 36px -14px rgba(229,229,229,0.43)' },
  proIc: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.onAccent },
  group: { borderRadius: 22, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', marginBottom: 6 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, minHeight: 56, borderBottomWidth: 1, borderBottomColor: colors.line },
  itemIc: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#050505', borderWidth: 1, borderColor: 'rgba(192,192,192,0.16)' },
  kgBox: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, height: 38, borderRadius: 12, backgroundColor: colors.surf2 },
  kgIn: { minWidth: 46, color: colors.fg, fontFamily: font.display, fontSize: 14, textAlign: 'right', paddingVertical: 0 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 38, paddingHorizontal: 12, borderRadius: 99, backgroundColor: colors.surf },
  edRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  sq: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
});
