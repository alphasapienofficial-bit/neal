// Pomodoro notes. Across the top, every note as a small tab (Note 1, Note 2 …) and a + to add one; below,
// the open note: write freely, or switch it to tasks you can tick off. Everything saves as you go.
import { Check, ListChecks, Plus, Trash2, Type, X } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { content } from '../constants/content';
import { colors, font } from '../constants/theme';
import { Note } from '../constants/types';
import { uid } from '../helpers/dates';
import { useStore } from '../store';

const N = content.notes;
const GREEN = '#22C55E';
type Draft = Pick<Note, 'kind' | 'text' | 'items'>;
const blank = (): Draft => ({ kind: 'text', text: '', items: [] });

export function NotesScreen({ bottom, embedded }: { bottom: number; embedded?: boolean }) {
  const { notes, setNotes, confirm } = useStore();
  const [sel, setSel] = useState(notes[0]?.id || ''); // '' = a new note not saved yet
  const cur = notes.find((n) => n.id === sel);
  // The open note is edited here and written to the store shortly after typing stops, so typing stays smooth.
  const [draft, setDraft] = useState<Draft>(cur ? { kind: cur.kind, text: cur.text, items: cur.items } : blank());
  const [item, setItem] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<{ id: string; d: Draft } | null>(null);

  const flush = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const p = pending.current;
    pending.current = null;
    if (!p) return;
    setNotes((all) => {
      const i = all.findIndex((x) => x.id === p.id);
      if (i >= 0) all[i] = { ...all[i], ...p.d, at: Date.now() };
      else if (p.d.text.trim() || p.d.items.length) all.push({ id: p.id, ...p.d, at: Date.now() });
    });
  };
  // keeps the edit and saves it a moment later (a new note gets its id on the first change)
  const edit = (d: Draft) => {
    setDraft(d);
    let id = sel;
    if (!id) { id = uid(); setSel(id); }
    pending.current = { id, d };
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, 400);
  };
  useEffect(() => () => flush(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const open = (id: string) => {
    flush();
    const n = notes.find((x) => x.id === id);
    setSel(id);
    setDraft(n ? { kind: n.kind, text: n.text, items: n.items } : blank());
    setItem('');
  };
  const addNote = () => {
    flush();
    const id = uid();
    setNotes((all) => { all.push({ id, ...blank(), at: Date.now() }); });
    setSel(id);
    setDraft(blank());
    setItem('');
  };
  const remove = () => confirm({
    title: N.delTitle, ok: content.common.remove, danger: true,
    onOk: () => {
      pending.current = null;
      const rest = notes.filter((x) => x.id !== sel);
      setNotes((all) => all.filter((x) => x.id !== sel));
      const next = rest[0];
      setSel(next?.id || '');
      setDraft(next ? { kind: next.kind, text: next.text, items: next.items } : blank());
    },
  });
  const addItem = () => {
    const v = item.trim();
    if (!v) return;
    edit({ ...draft, items: [...draft.items, { id: uid(), text: v.slice(0, 120), done: false }] });
    setItem('');
  };
  // switching between writing and tasks carries the content across
  const setKind = (k: Note['kind']) => {
    if (k === draft.kind) return;
    if (k === 'list') edit({ ...draft, kind: k, items: draft.items.length ? draft.items : draft.text.split('\n').map((t) => t.trim()).filter(Boolean).map((t) => ({ id: uid(), text: t, done: false })) });
    else edit({ ...draft, kind: k, text: draft.text || draft.items.map((x) => x.text).join('\n') });
  };

  // the tabs: every saved note, plus the open one if it is new and not saved yet
  const tabs = sel && !cur ? [...notes, { id: sel, ...draft, at: 0 }] : notes.length ? notes : [{ id: '', ...draft, at: 0 }];
  const done = draft.items.filter((x) => x.done).length;

  const body = (
    <View style={{ gap: 14 }}>
      <View style={styles.tabsRow}>
      <FlashList
        horizontal
        data={tabs}
        keyExtractor={(x, i) => x.id || `new${i}`}
        showsHorizontalScrollIndicator={false}
        style={styles.tabsList}
        contentContainerStyle={styles.tabs}
      ItemSeparatorComponent={() => <View style={{ width: 8 }} />}
        renderItem={({ item: n, index }) => {
          const on = n.id === sel;
          const Ic = n.kind === 'list' ? ListChecks : Type;
          return (
            <Press onPress={() => open(n.id)} to={0.95} style={styles.tab} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={N.noteN(index + 1)}>
              <View pointerEvents="none" style={[styles.tabFill, { opacity: on ? 1 : 0 }]} />
              <Ic size={14} color={on ? '#0A0A0A' : colors.muted} strokeWidth={2.3} />
              <Txt size={13} font="semibold" color={on ? '#0A0A0A' : colors.fg}>{N.noteN(index + 1)}</Txt>
            </Press>
          );
        }}
      />
        <Press onPress={addNote} to={0.92} style={styles.add} accessibilityLabel={N.addNote}>
          <Plus size={18} color={colors.fg} strokeWidth={2.4} />
        </Press>
      </View>

      <View style={styles.card}>
        <View style={styles.head}>
          <View style={styles.toggle}>
            {(['text', 'list'] as const).map((k) => {
              const on = draft.kind === k, Ic = k === 'text' ? Type : ListChecks;
              return (
                <Press key={k} onPress={() => setKind(k)} style={styles.tg} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={k === 'text' ? N.text : N.list}>
                  <View pointerEvents="none" style={[styles.tgFill, { opacity: on ? 1 : 0 }]} />
                  <Ic size={14} color={on ? '#0A0A0A' : colors.muted} strokeWidth={2.3} />
                  <Txt size={13} font="semibold" color={on ? '#0A0A0A' : colors.muted}>{k === 'text' ? N.text : N.list}</Txt>
                </Press>
              );
            })}
          </View>
          {draft.kind === 'list' && draft.items.length ? <Txt size={12} font="semibold" color={colors.muted}>{N.doneOf(done, draft.items.length)}</Txt> : null}
          {cur ? (
            <Press onPress={remove} hitSlop={8} to={0.9} style={styles.del} accessibilityLabel={N.delTitle}>
              <Trash2 size={16} color="#F87171" />
            </Press>
          ) : null}
        </View>

        {draft.kind === 'text' ? (
          <TextInput
            value={draft.text}
            onChangeText={(v) => edit({ ...draft, text: v })}
            placeholder={N.textPh}
            placeholderTextColor={colors.faint}
            selectionColor={colors.fg}
            multiline
            maxLength={2000}
            maxFontSizeMultiplier={1.3}
            style={styles.area}
            accessibilityLabel={N.text}
          />
        ) : (
          <View style={{ gap: 8 }}>
            {draft.items.map((it) => (
              <View key={it.id} style={styles.item}>
                <Press onPress={() => edit({ ...draft, items: draft.items.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)) })} hitSlop={6} style={styles.box} accessibilityRole="checkbox" accessibilityState={{ checked: it.done }} accessibilityLabel={it.text}>
                  <View pointerEvents="none" style={[styles.boxFill, { opacity: it.done ? 1 : 0 }]}><Check size={13} color="#FFFFFF" strokeWidth={3.2} /></View>
                </Press>
                <Txt size={15} font="medium" style={{ flex: 1, textDecorationLine: it.done ? 'line-through' : 'none' }} color={it.done ? colors.muted : colors.fg}>{it.text}</Txt>
                <Press onPress={() => edit({ ...draft, items: draft.items.filter((x) => x.id !== it.id) })} hitSlop={8} accessibilityLabel={content.common.remove}><X size={16} color={colors.faint} /></Press>
              </View>
            ))}
            <View style={styles.addRow}>
              <TextInput value={item} onChangeText={setItem} placeholder={N.itemPh} placeholderTextColor={colors.faint} selectionColor={colors.fg} returnKeyType="done" blurOnSubmit={false} onSubmitEditing={addItem} maxLength={120} maxFontSizeMultiplier={1.3} style={styles.input} accessibilityLabel={N.itemPh} />
              <Press onPress={addItem} disabled={!item.trim()} style={[styles.send, !item.trim() && { opacity: 0.35 }]} accessibilityLabel={N.addItem}><Plus size={18} color="#0A0A0A" strokeWidth={2.8} /></Press>
            </View>
          </View>
        )}
        <Txt size={12} color={colors.faint}>{N.autosave}</Txt>
      </View>
    </View>
  );
  return embedded ? body : (
    <KeyboardAwareScrollView bottomOffset={30} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>{body}</KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 4 },
  tabsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tabsList: { flex: 1, marginLeft: -20 },
  tabs: { paddingLeft: 20, paddingRight: 8 },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 40, paddingHorizontal: 14, borderRadius: 99, overflow: 'hidden', backgroundColor: '#0D0D10', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  tabFill: { ...StyleSheet.absoluteFillObject, backgroundColor: '#F5F5F7' },
  add: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.3)' },
  card: { gap: 14, padding: 16, borderRadius: 26, backgroundColor: '#0D0D10', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  toggle: { flexDirection: 'row', padding: 3, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.06)', marginRight: 'auto' },
  tg: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 32, paddingHorizontal: 12, borderRadius: 99, overflow: 'hidden' },
  tgFill: { ...StyleSheet.absoluteFillObject, backgroundColor: '#F5F5F7' },
  del: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(248,113,113,0.12)' },
  area: { minHeight: 200, padding: 0, color: colors.fg, fontFamily: font.regular, fontSize: 16, lineHeight: 24, textAlignVertical: 'top' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 },
  box: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  boxFill: { position: 'absolute', top: -2, left: -2, right: -2, bottom: -2, borderRadius: 13, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center' },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  input: { flex: 1, height: 46, paddingHorizontal: 14, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.05)', color: colors.fg, fontFamily: font.medium, fontSize: 14 },
  send: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F5F7' },
});
