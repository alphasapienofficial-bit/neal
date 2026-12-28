// The menu: slides in from the right as its own screen.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Linking, Share, StyleSheet, Switch, TextInput, useWindowDimensions, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { openExactAlarmSettings, openNotificationSettings } from '../api/notifications';
import { manageSubscription } from '../api/purchases';
import { Crown } from 'lucide-react-native';
import { Glow, Grad } from '../components/Grad';
import { Shimmer } from '../components/Shimmer';
import { Icon } from '../components/Icon';
import { Portal } from '../components/Portal';
import { Sheet } from '../components/Sheet';
import { Press } from '../components/Press';
import { Label, Txt } from '../components/Txt';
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
import { emptyRounds } from '../rounds/data';
import { ACCENT } from '../constants/theme';

const R_ = content.rounds;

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


export function Menu({ onClose, page, bottom = 0 }: { onClose: () => void; page?: boolean; bottom?: number }) {
  const { pro, openPro, restore, confirm, wipe, toast, prefs, setPrefs, profile, setProfile, gym, setGym } = useStore();
  const cfg = gym.rounds?.cfg || emptyRounds().cfg;
  const editCfg = (fn: (c: typeof cfg) => void) => setGym((g) => { g.rounds = g.rounds || emptyRounds(); fn(g.rounds.cfg); });
  const num = (v: string, lo: number, hi: number) => { const n = Math.round(Number(v.replace(/[^0-9]/g, ''))); return n >= lo && n <= hi ? n : 0; };
  const insets = useSafeAreaInsets();
  const bk = useBackup();
  const [what, setWhat] = useState(false);
  const { width } = useWindowDimensions();
  const x = useRef(new Animated.Value(width)).current;

  useEffect(() => {
    Animated.timing(x, { toValue: 0, duration: 300, easing: Easing.bezier(0.2, 0.9, 0.3, 1), useNativeDriver: true }).start();
  }, [x]);
  const close = () => Animated.timing(x, { toValue: width, duration: 220, easing: Easing.in(Easing.ease), useNativeDriver: true }).start(onClose);
  useBack(() => close(), !page);

  const exportData = async () => {
    try { await Share.share({ title: 'Revybe data', message: await exportAll() }); } catch (e) {}
  };

  return (
    <Wrap page={page}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.wrap, page ? { backgroundColor: 'transparent' } : { transform: [{ translateX: x }] }]}>
        <KeyboardAwareScrollView bottomOffset={30} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.inner, page ? { paddingTop: 4, paddingBottom: bottom } : { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 30 }]}>
          {(
            <>
              {page ? null : <View style={styles.head}>
                <View style={{ flex: 1 }}>
                  <Txt size={26} font="display">{M.title}</Txt>
                  <Txt size={13} color={colors.muted}>{longDay()}</Txt>
                </View>
                <Press onPress={close} style={styles.closeBtn}><Txt size={14} font="bold">{M.close}</Txt></Press>
              </View>}

              {pro ? (
                <Press to={0.98} onPress={() => manageSubscription().catch(() => {})} style={styles.proOn} accessibilityLabel={content.pro.manage}>
                  <View style={styles.crownSm}><Crown size={16} color="#2A1A02" strokeWidth={2.4} /></View>
                  <View style={{ flex: 1 }}>
                    <Txt size={15} font="semibold" color="#FDE68A">{content.pro.on}</Txt>
                    <Txt size={12} color={colors.muted}>{content.pro.manage}</Txt>
                  </View>
                  <Icon name="chev" size={16} color="#F5C04A" />
                </Press>
              ) : (
                // Unlock Pro: a gold card with a large crown watermark, a headline and a shimmering button
                <Press to={0.985} onPress={() => openPro()} style={styles.proCard} accessibilityLabel={M.proCard}>
                  <Grad radius={26} stops={['#3A2808', '#1A1104', '#0A0A0A']} x1={0} y1={0} x2={1} y2={1} />
                  <View pointerEvents="none" style={styles.proRing} />
                  <View pointerEvents="none" style={[styles.proRing, styles.proRing2]} />
                  <View pointerEvents="none" style={styles.proMark}><Crown size={150} color="#F5C04A" strokeWidth={1} /></View>
                  <View style={styles.proTag}><Txt size={10.5} font="bold" color="#F5C04A" style={{ letterSpacing: 1.4 }}>{M.proEyebrow}</Txt></View>
                  <View style={{ gap: 6 }}>
                    <Txt size={24} font="display" color="#FDE68A" lh={1.2}>{M.proCard}</Txt>
                    <Txt size={13.5} color="rgba(253,230,138,0.72)" lh={1.5} style={{ maxWidth: '78%' }}>{M.proCardSub}</Txt>
                  </View>
                  <View style={styles.proBtn}>
                    <Grad radius={16} stops={['#FDE68A', '#F5C04A', '#C98A1E']} x1={0} y1={0} x2={1} y2={1} />
                    <Shimmer id="menuPro" strength={0.55} />
                    <Crown size={16} color="#2A1A02" strokeWidth={2.4} />
                    <Txt size={15} font="bold" color="#2A1A02">{M.proBtn}</Txt>
                  </View>
                </Press>
              )}

              {/* About you: used to estimate calories burnt in workouts */}
              <View style={styles.aboutCard}>
                <Txt size={17} font="semibold">{R_.aboutYou}</Txt>
                <View style={styles.aboutRow}>
                  <View style={styles.aboutField}>
                    <Txt size={12.5} color={colors.muted}>{R_.height}</Txt>
                    <TextInput style={styles.aboutIn} keyboardType="number-pad" maxLength={3} placeholder="Add" placeholderTextColor={colors.faint} selectionColor={ACCENT.workout} defaultValue={profile.heightCm ? String(profile.heightCm) : ''} onEndEditing={(e) => { const n = num(e.nativeEvent.text, 100, 230); if (n) setProfile((p) => { p.heightCm = n; }); }} accessibilityLabel={R_.height} />
                  </View>
                  <View style={styles.aboutField}>
                    <Txt size={12.5} color={colors.muted}>{R_.weight}</Txt>
                    <TextInput style={styles.aboutIn} keyboardType="number-pad" maxLength={3} selectionColor={ACCENT.workout} defaultValue={String(profile.weightKg || 70)} onEndEditing={(e) => { const n = num(e.nativeEvent.text, 30, 250); if (n) setProfile((p) => { p.weightKg = n; }); }} accessibilityLabel={R_.weight} />
                  </View>
                </View>
                <View style={styles.aboutField}>
                  <Txt size={12.5} color={colors.muted}>{R_.goal}</Txt>
                  <TextInput style={styles.aboutIn} keyboardType="number-pad" maxLength={4} selectionColor={ACCENT.workout} defaultValue={String(cfg.g)} onEndEditing={(e) => { const n = num(e.nativeEvent.text, 10, 2000); if (n) editCfg((x) => { x.g = n; }); }} accessibilityLabel={R_.goal} />
                </View>
                <Txt size={12.5} color={colors.faint} lh={1.45}>{R_.weightUse}</Txt>
              </View>

              <Label>{R_.sound}</Label>
              <View style={styles.group}>
                <Item icon="bell" label={R_.soundLine} right={<Switch value={cfg.sound !== false} onValueChange={(v) => editCfg((x) => { x.sound = v; })} trackColor={{ true: ACCENT.workout, false: 'rgba(255,255,255,0.18)' }} thumbColor="#FFFFFF" accessibilityLabel={R_.soundLine} />} />
              </View>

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
                      <Txt size={12} color={colors.faint}>{M.backupAuto}</Txt>
                    </View>
                    <Item icon="download" label={M.backupRestore} onPress={bk.busy ? undefined : bk.restore} />
                    <Item icon="back" label={M.backupOut} onPress={bk.busy ? undefined : bk.signOut} />
                    <Item icon="trash" danger label={M.backupDelete} onPress={bk.busy ? undefined : bk.del} />
                  </>
                )}
                <Item icon="doc" label={M.backupWhat} onPress={() => setWhat(true)} />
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
      {what ? (
        <Sheet onClose={() => setWhat(false)} eyebrow={M.backup} title={M.backupWhat}>
          <View style={{ gap: 14 }}>
            <View style={{ gap: 10 }}>
              {M.backupItems.map((t) => (
                <View key={t} style={styles.whatRow}>
                  <View style={styles.whatTick}><Icon name="check" size={11} color="#0A0A0A" width={3.4} /></View>
                  <Txt size={14} color={colors.fg} style={{ flex: 1 }} lh={1.45}>{t}</Txt>
                </View>
              ))}
            </View>
            <View style={styles.whatNot}>
              <Icon name="lock" size={15} color={colors.muted} />
              <Txt size={13} color={colors.muted} lh={1.5} style={{ flex: 1 }}>{M.backupNot}</Txt>
            </View>
          </View>
        </Sheet>
      ) : null}
    </Wrap>
  );
}
// As a tab the settings draw in place; opened on their own they float over everything.
const Wrap = ({ page, children }: { page?: boolean; children: React.ReactNode }) => (page ? <>{children}</> : <Portal>{children}</Portal>);

const styles = StyleSheet.create({
  sw: { width: 44, height: 26, borderRadius: 13, padding: 3, backgroundColor: 'rgba(255,255,255,0.14)' },
  swOn: { backgroundColor: '#22C55E' },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#FFFFFF' },
  knobOn: { transform: [{ translateX: 18 }] },
  looks: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  lookCard: { flex: 1, gap: 10, padding: 10, borderRadius: 20, backgroundColor: colors.surf2, borderWidth: 1.5, borderColor: colors.line },
  lookOn: { borderColor: '#F5F5F7' },
  lookPrev: { height: 86, borderRadius: 14, overflow: 'hidden', padding: 10, gap: 7, justifyContent: 'flex-end', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  lookBar: { height: 6, borderRadius: 3 },
  lookDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2.5 },
  lookRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 2 },
  lookRadio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colors.lineHi, alignItems: 'center', justifyContent: 'center' },
  lookRadioOn: { backgroundColor: '#F5F5F7', borderColor: '#F5F5F7' },
  whatRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  whatTick: { width: 20, height: 20, borderRadius: 10, marginTop: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.good },
  whatNot: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 16, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  proRing: { position: 'absolute', width: 260, height: 260, borderRadius: 130, right: -110, top: -120, borderWidth: 1, borderColor: 'rgba(245,192,74,0.18)' },
  proRing2: { width: 180, height: 180, borderRadius: 90, right: -70, top: -80, borderColor: 'rgba(245,192,74,0.26)' },
  proMark: { position: 'absolute', right: -28, bottom: -30, opacity: 0.1, transform: [{ rotate: '-14deg' }] },
  proTag: { alignSelf: 'flex-start', paddingHorizontal: 10, height: 24, justifyContent: 'center', borderRadius: 99, backgroundColor: 'rgba(245,192,74,0.12)', borderWidth: 1, borderColor: 'rgba(245,192,74,0.4)' },
  proBadge: { paddingHorizontal: 5, paddingVertical: 1, borderRadius: 6, backgroundColor: 'rgba(245,192,74,0.16)', borderWidth: 1, borderColor: 'rgba(245,192,74,0.4)' },
  wrap: { backgroundColor: '#050507', zIndex: 45, elevation: 45 },
  inner: { paddingHorizontal: 18, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  closeBtn: { height: 40, paddingHorizontal: 16, borderRadius: 99, justifyContent: 'center', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  proCard: { gap: 14, padding: 20, borderRadius: 26, marginBottom: 8, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(245,192,74,0.45)', boxShadow: '0px 18px 40px -18px rgba(245,192,74,0.55)' },
  proBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 50, borderRadius: 16, overflow: 'hidden' },
  proOn: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20, marginBottom: 8, backgroundColor: 'rgba(245,192,74,0.07)', borderWidth: 1, borderColor: 'rgba(245,192,74,0.35)' },
  crownSm: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5C04A' },
  group: { borderRadius: 22, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', marginBottom: 6 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, minHeight: 56, borderBottomWidth: 1, borderBottomColor: colors.line },
  itemIc: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#050505', borderWidth: 1, borderColor: 'rgba(192,192,192,0.16)' },
  kgBox: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, height: 38, borderRadius: 12, backgroundColor: colors.surf2 },
  kgIn: { minWidth: 46, color: colors.fg, fontFamily: font.display, fontSize: 14, textAlign: 'right', paddingVertical: 0 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 38, paddingHorizontal: 12, borderRadius: 99, backgroundColor: colors.surf },
  edRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  aboutCard: { gap: 14, padding: 18, borderRadius: 22, marginBottom: 6, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  aboutRow: { flexDirection: 'row', gap: 10 },
  aboutField: { flex: 1, gap: 6 },
  aboutIn: { height: 48, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line, color: colors.fg, fontFamily: font.light, fontSize: 18, paddingVertical: 0 },
  sq: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
});
