// Quick notes for work: write plain text or switch to a checklist, save, and it joins the row of notes
// below. Tap a saved note to edit it; tick checklist items right on the card.
import { Check, ListChecks, Plus, Trash2, Type, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Obsidian } from '../components/Obsidian';
import { Press } from '../components/Press';
import { Label, Txt } from '../components/Txt';
import { Btn } from '../components/ui';
import { content } from '../constants/content';
import { colors, font, th, VIOLET_SOLID } from '../constants/theme';
import { Note, NoteItem } from '../constants/types';
import { key, shortDate, today, uid } from '../helpers/dates';
import { useStore } from '../store';

const N = content.notes;
const blank = (): Note => ({ id: '', kind: 'text', text: '', items: [], at: 0 });

export function NotesScreen({ bottom, embedded }: { bottom: number; embedded?: boolean }) {
  const { notes, setNotes, toast, confirm } = useStore();
  const [draft, setDraft] = useState<Note>(blank());
  const [item, setItem] = useState('');
  const editing = !!draft.id;
  const items = draft.items;

  const addItem = () => {
    const v = item.trim();
    if (!v) return;
    setDraft((d) => ({ ...d, items: [...d.items, { id: uid(), text: v.slice(0, 120), done: false }] }));
    setItem('');
  };
  const empty = draft.kind === 'text' ? !draft.text.trim() : !items.length && !item.trim();
  const save = () => {
    let d = draft;
    if (d.kind === 'list' && item.trim()) d = { ...d, items: [...d.items, { id: uid(), text: item.trim(), done: false }] };
    if (d.kind === 'text' ? !d.text.trim() : !d.items.length) return;
    setNotes((all) => {
      if (d.id) { const i = all.findIndex((x) => x.id === d.id); if (i >= 0) all[i] = { ...d, at: Date.now() }; }
      else all.unshift({ ...d, id: uid(), at: Date.now() });
    });
    toast(editing ? N.saved : N.added);
    setDraft(blank()); setItem('');
  };
  const toggle = (note: string, it: string) => setNotes((all) => {
    const x = all.find((n) => n.id === note)?.items.find((y) => y.id === it);
    if (x) x.done = !x.done;
  });
  const remove = (id: string) => confirm({ title: N.delTitle, ok: content.common.remove, danger: true, onOk: () => { setNotes((all) => all.filter((x) => x.id !== id)); if (draft.id === id) setDraft(blank()); } });

  const body = (
    <>
      <View style={styles.card}>
        <Obsidian />
        <View style={styles.head}>
          <Label>{editing ? N.editing : N.new}</Label>
          <View style={styles.toggle}>
            {(['text', 'list'] as const).map((k) => {
              const on = draft.kind === k, Ic = k === 'text' ? Type : ListChecks;
              return (
                <Press key={k} onPress={() => setDraft((d) => ({ ...d, kind: k, items: k === 'list' && !d.items.length && d.text.trim() ? d.text.split('\n').map((t) => t.trim()).filter(Boolean).map((t) => ({ id: uid(), text: t, done: false })) : d.items, text: k === 'text' && !d.text && d.items.length ? d.items.map((x) => x.text).join('\n') : d.text }))} style={[styles.tg, on && styles.tgOn]} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={k === 'text' ? N.text : N.list}>
                  <Ic size={15} color={on ? colors.onAccent : colors.muted} strokeWidth={2.3} />
                  <Txt size={12.5} font="bold" color={on ? colors.onAccent : colors.muted}>{k === 'text' ? N.text : N.list}</Txt>
                </Press>
              );
            })}
          </View>
        </View>
        {draft.kind === 'text' ? (
          <TextInput
            value={draft.text}
            onChangeText={(v) => setDraft((d) => ({ ...d, text: v }))}
            placeholder={N.textPh}
            placeholderTextColor={colors.faint}
            selectionColor={colors.accent}
            multiline
            maxLength={1000}
            allowFontScaling={false}
            style={styles.area}
          />
        ) : (
          <View style={{ gap: 8 }}>
            {items.map((it, i) => (
              <View key={it.id} style={styles.item}>
                <Press onPress={() => setDraft((d) => ({ ...d, items: d.items.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)) }))} style={[styles.box, it.done && styles.boxOn]} accessibilityRole="checkbox" accessibilityState={{ checked: it.done }}>
                  {it.done ? <Check size={13} color="#fff" strokeWidth={3.2} /> : <Txt size={11} font="bold" color="#FFFFFF">{String(i + 1)}</Txt>}
                </Press>
                <Txt size={14.5} font="semibold" style={{ flex: 1 }} color={it.done ? colors.muted : colors.fg}>{it.text}</Txt>
                <Press onPress={() => setDraft((d) => ({ ...d, items: d.items.filter((x) => x.id !== it.id) }))} hitSlop={8}><X size={15} color={colors.faint} /></Press>
              </View>
            ))}
            <View style={styles.addRow}>
              <TextInput value={item} onChangeText={setItem} placeholder={N.itemPh} placeholderTextColor={colors.faint} selectionColor={colors.accent} returnKeyType="done" blurOnSubmit={false} onSubmitEditing={addItem} maxLength={120} allowFontScaling={false} style={styles.input} />
              <Press onPress={addItem} disabled={!item.trim()} style={[styles.send, !item.trim() && { opacity: 0.4 }]} accessibilityLabel={N.addItem}><Plus size={18} color="#FFFFFF" strokeWidth={2.8} /></Press>
            </View>
          </View>
        )}
        <View style={styles.actions}>
          {editing ? <Btn label={N.cancel} kind="ghost" onPress={() => { setDraft(blank()); setItem(''); }} style={{ flex: 1 }} /> : null}
          <Btn label={editing ? N.update : N.save} onPress={save} disabled={empty} style={{ flex: 1.4 }} />
        </View>
      </View>

      <Label>{N.saved_(notes.length)}</Label>
      {!notes.length ? <Txt size={13} color={colors.muted}>{N.none}</Txt> : (
        <FlatList
          horizontal
          data={notes}
          keyExtractor={(x) => x.id}
          showsHorizontalScrollIndicator={false}
          style={styles.row}
          contentContainerStyle={styles.rowIn}
          renderItem={({ item: n }) => (
            <Press onPress={() => { setDraft({ ...n, items: n.items.map((x: NoteItem) => ({ ...x })) }); setItem(''); }} to={0.97} style={[styles.note, draft.id === n.id && styles.noteOn]} accessibilityLabel={n.kind === 'text' ? n.text : n.items.map((x) => x.text).join(', ')}>
              <Obsidian />
              <View style={styles.noteTop}>
                {n.kind === 'list' ? <ListChecks size={14} color={colors.accentSoft} /> : <Type size={14} color={colors.accentSoft} />}
                <Txt size={11.5} color={colors.muted} style={{ flex: 1 }}>{key(new Date(n.at)) === today() ? N.today : shortDate(key(new Date(n.at)))}</Txt>
                <Press onPress={() => remove(n.id)} hitSlop={8} accessibilityLabel={content.common.remove}><Trash2 size={14} color={colors.faint} /></Press>
              </View>
              {n.kind === 'text' ? (
                <Txt size={14} lh={1.4} numberOfLines={6}>{n.text}</Txt>
              ) : (
                <View style={{ gap: 6 }}>
                  {n.items.slice(0, 5).map((it) => (
                    <Press key={it.id} onPress={() => toggle(n.id, it.id)} style={styles.mini} accessibilityRole="checkbox" accessibilityState={{ checked: it.done }}>
                      <View style={[styles.miniBox, it.done && styles.boxOn]}>{it.done ? <Check size={10} color="#fff" strokeWidth={3.4} /> : null}</View>
                      <Txt size={13} numberOfLines={1} style={{ flex: 1 }} color={it.done ? colors.muted : colors.fg}>{it.text}</Txt>
                    </Press>
                  ))}
                  {n.items.length > 5 ? <Txt size={12} color={colors.accentSoft}>{N.more(n.items.length - 5)}</Txt> : null}
                </View>
              )}
            </Press>
          )}
        />
      )}
    </>
  );
  return (
    embedded ? <View style={{ gap: 16 }}>{body}</View> : (
    <KeyboardAwareScrollView bottomOffset={30} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>{body}</KeyboardAwareScrollView>
    )
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 4, gap: 14 },
  card: { gap: 12, padding: 16, borderRadius: 24, overflow: 'hidden', backgroundColor: th('#0B0B0D'), borderWidth: 1, borderColor: th('rgba(255,255,255,0.09)') },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggle: { flexDirection: 'row', gap: 4, padding: 3, borderRadius: 99, backgroundColor: th('rgba(255,255,255,0.06)') },
  tg: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 30, paddingHorizontal: 11, borderRadius: 99 },
  tgOn: { backgroundColor: colors.accent },
  area: { minHeight: 130, padding: 14, borderRadius: 16, backgroundColor: th('rgba(255,255,255,0.05)'), borderWidth: 1, borderColor: th('rgba(255,255,255,0.1)'), color: colors.fg, fontFamily: font.medium, fontSize: 14, textAlignVertical: 'top' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  box: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: VIOLET_SOLID },
  boxOn: { backgroundColor: th('#22C55E') },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, height: 46, paddingHorizontal: 14, borderRadius: 14, backgroundColor: th('rgba(255,255,255,0.05)'), borderWidth: 1, borderColor: th('rgba(255,255,255,0.1)'), color: colors.fg, fontFamily: font.medium, fontSize: 14.5 },
  send: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: VIOLET_SOLID },
  actions: { flexDirection: 'row', gap: 10 },
  row: { marginHorizontal: -20 },
  rowIn: { gap: 10, paddingHorizontal: 20 },
  note: { width: 210, minHeight: 170, padding: 14, gap: 10, borderRadius: 20, overflow: 'hidden', backgroundColor: th('#0B0B0D'), borderWidth: 1, borderColor: th('rgba(255,255,255,0.09)') },
  noteOn: { borderColor: colors.accent },
  noteTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mini: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  miniBox: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: VIOLET_SOLID },
});
