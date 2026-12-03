// The Pro sheet: why it opened, what Pro unlocks, then RevenueCat's paywall and Restore purchases.
import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { manageSubscription, restorePurchases, showPaywall } from '../api/purchases';
import { Glow, Grad, Shine } from '../components/Grad';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import { Label, Txt } from '../components/Txt';
import { Btn } from '../components/ui';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { useStore } from '../store';

const T = content.pro;

export function ProSheet() {
  const { proWhy, closePro, pro, toast, setPrefs, celebrate } = useStore();
  const [busy, setBusy] = useState<'' | 'buy' | 'restore'>('');
  if (proWhy === null) return null;

  const unlocked = () => {
    setPrefs((p) => { p.pro = true; });
    celebrate();
    toast(T.welcome);
  };
  const buy = async (close: () => void) => {
    setBusy('buy');
    try {
      if (await showPaywall()) { unlocked(); close(); }
    } catch (e) {
      toast(T.failed);
    }
    setBusy('');
  };
  const restore = async (close: () => void) => {
    setBusy('restore');
    try {
      if (await restorePurchases()) { unlocked(); close(); } else toast(T.notFound);
    } catch (e) {
      toast(T.failed);
    }
    setBusy('');
  };

  return (
    <Sheet onClose={closePro} footer={(close) => pro ? (
      <>
        <Btn label={T.manage} onPress={() => manageSubscription().catch(() => toast(T.failed))} />
        <Btn label={content.common.close} kind="text" onPress={close} />
      </>
    ) : (
      <>
        <Btn label={busy === 'buy' ? '' : T.cta} icon={busy === 'buy' ? undefined : 'star'} onPress={() => !busy && buy(close)} />
        {busy === 'buy' ? <ActivityIndicator style={styles.spin} color={colors.onAccent} /> : null}
        <View style={styles.row}>
          <Btn label={busy === 'restore' ? '…' : T.restore} kind="ghost" small onPress={() => !busy && restore(close)} style={{ flex: 1 }} />
          <Btn label={T.later} kind="text" small onPress={close} style={{ flex: 1 }} />
        </View>
      </>
    )}>
      <View style={styles.hero}>
        <Glow spots={[{ x: 50, y: 20, r: 60, color: '#A58BFF', a: 0.35 }]} />
        <View style={styles.orb}>
          <Grad radius={22} />
          <Shine radius={22} />
          <Icon name={pro ? 'check' : 'flame'} size={30} color={colors.onAccent} width={3} />
        </View>
        <Label color={colors.accentSoft}>{T.eyebrow}</Label>
        <Txt size={24} font="display" center spacing={-0.02}>{pro ? T.on : T.title}</Txt>
        {pro ? <Txt size={14.5} color={colors.muted} center>{T.onSub}</Txt> : proWhy ? <Txt size={14.5} color={colors.accentSoft} center>{T.why(proWhy)}</Txt> : null}
      </View>
      <View style={styles.list}>
        {T.features.map((f) => (
          <View key={f} style={styles.li}>
            <View style={styles.tick}>
              <Grad radius={11} />
              <Icon name="check" size={13} color={colors.onAccent} width={3.4} />
            </View>
            <Txt size={14.5} style={{ flex: 1 }}>{f}</Txt>
          </View>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 8, paddingTop: 6, paddingBottom: 4 },
  orb: { width: 64, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 6, boxShadow: '0px 14px 34px -10px rgba(106,76,240,0.95)' },
  list: { gap: 8 },
  li: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 14, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.035)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  tick: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 10 },
  spin: { position: 'absolute', alignSelf: 'center', top: 28 },
});
