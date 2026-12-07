// The focus checklist: what you'll work on this session. Type a step, tick it off, clear the done ones.
import { Check, Plus, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { content } from '../constants/content';
import { colors, font } from '../constants/theme';
import { uid } from '../helpers/dates';
import { useStore } from '../store';
import { Obsidian } from './Obsidian';
import { Press } from './Press';
import { Label, Txt } from './Txt';

const K = content.checklist;

export function Checklist() {
  const { desk, setDesk } = useStore();
  const [text, setText] = useState('');
  const list = desk.list;
  const done = list.filter((x) => x.done).length;
  const add = () => {
    const v = text.trim();
    if (!v) return;
    setDesk((d) => { d.list.push({ id: uid(), text: v.slice(0, 80), done: false }); });
    setText('');
  };
  return (
    <View style={styles.card}>
      <Obsidian />
      <View style={styles.head}>
        <Label>{K.title}</Label>
        {done ? (
          <Press onPress={() => setDesk((d) => { d.list = d.list.filter((x) => !x.done); })} hitSlop={8}>
            <Txt size={12.5} font="semibold" color={colors.accentSoft}>{`${K.clear} (${done})`}</Txt>
          </Press>
        ) : list.length ? <Txt size={12.5} font="bold" color={colors.muted}>{`0/${list.length}`}</Txt> : null}
      </View>
      {!list.length ? <Txt size={13} color={colors.muted}>{K.empty}</Txt> : null}
      {list.map((it, i) => (
        <View key={it.id} style={styles.item}>
          <Press onPress={() => setDesk((d) => { const x = d.list.find((y) => y.id === it.id); if (x) x.done = !x.done; })} to={0.88} style={[styles.box, it.done && styles.boxOn]} accessibilityRole="checkbox" accessibilityState={{ checked: it.done }} accessibilityLabel={it.text}>
            {it.done ? <Check size={14} color="#fff" strokeWidth={3.2} /> : <Txt size={11} font="bold" color="#2A1263">{String(i + 1)}</Txt>}
          </Press>
          <Txt size={14.5} font="semibold" color={it.done ? colors.muted : colors.fg} style={[{ flex: 1 }, it.done && { textDecorationLine: 'line-through' }]}>{it.text}</Txt>
          <Press onPress={() => setDesk((d) => { d.list = d.list.filter((x) => x.id !== it.id); })} hitSlop={8} accessibilityLabel={content.common.remove}>
            <X size={15} color={colors.faint} />
          </Press>
        </View>
      ))}
      <View style={styles.addRow}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={K.ph}
          placeholderTextColor={colors.faint}
          selectionColor={colors.accent}
          returnKeyType="done"
          blurOnSubmit={false}
          onSubmitEditing={add}
          maxLength={80}
          allowFontScaling={false}
          style={styles.input}
        />
        <Press onPress={add} disabled={!text.trim()} style={[styles.send, !text.trim() && { opacity: 0.4 }]} accessibilityLabel={K.add}>
          <Plus size={18} color={colors.onAccent} strokeWidth={2.8} />
        </Press>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { alignSelf: 'stretch', gap: 10, padding: 16, borderRadius: 24, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  box: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: '#B9A4FF' },
  boxOn: { backgroundColor: '#22C55E' },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  input: { flex: 1, height: 46, paddingHorizontal: 14, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', color: colors.fg, fontFamily: font.medium, fontSize: 14.5 },
  send: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
});
