// The daily mood check-in: asked on the first open of each day, as a centred dialog.
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { content } from '../constants/content';
import { colors, th } from '../constants/theme';
import { today } from '../helpers/dates';
import { useStore } from '../store';
import { Dialog } from './Dialog';
import { Grad } from './Grad';
import { Press } from './Press';
import { Txt } from './Txt';
import { Btn } from './ui';

const M = content.mood;

export function MoodCheck({ onDone }: { onDone: () => void }) {
  const { setMood, toast } = useStore();
  const [pick, setPick] = useState(0);
  const save = (m: number) => {
    setMood((d) => {
      d[today()] = { m, t: Date.now() };
      const keys = Object.keys(d).sort();
      keys.slice(0, Math.max(0, keys.length - 365)).forEach((k) => delete d[k]);
    });
    if (m) toast(M.saved(M.faces[m - 1].label));
    onDone();
  };
  return (
    <Dialog onClose={() => save(0)} eyebrow={M.eyebrow} title={M.title}>
      <View style={styles.row}>
        {M.faces.map((f, i) => {
          const on = pick === i + 1;
          return (
            <Press key={f.label} onPress={() => setPick(i + 1)} to={0.9} style={[styles.face, on && styles.faceOn]} accessibilityLabel={f.label} accessibilityState={{ selected: on }}>
              {on ? <Grad radius={20} /> : null}
              <Txt size={30} lh={1.15}>{f.emoji}</Txt>
              <Txt size={11} font="bold" color={on ? colors.onAccent : colors.muted}>{f.label}</Txt>
            </Press>
          );
        })}
      </View>
      {pick ? <Txt size={13.5} color={colors.accentSoft} center>{M.faces[pick - 1].note}</Txt> : null}
      <View style={styles.btns}>
        <Btn label={M.skip} kind="text" onPress={() => save(0)} style={{ flex: 1 }} />
        <Btn label={M.log} disabled={!pick} onPress={() => save(pick)} style={{ flex: 1.4 }} />
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  face: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12, borderRadius: 20, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  faceOn: { borderColor: 'transparent', boxShadow: th('0px 10px 24px -10px rgba(106,76,240,0.9)') },
  btns: { flexDirection: 'row', gap: 10 },
});
