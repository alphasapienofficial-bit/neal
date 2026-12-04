// Under the focus timer. Study: a vision board of photos and notes that remind you why you study.
// Work: what you are doing and what it's for, plus a checklist. Items can be tied to to-dos, and
// ticking a tied item ticks the to-do too.
import React, { useState } from 'react';
import { Image, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { content } from '../constants/content';
import { colors, font } from '../constants/theme';
import { Habit } from '../constants/types';
import { today, uid } from '../helpers/dates';
import { isTask, status, toggle } from '../helpers/habits';
import { useStore } from '../store';
import { Dialog } from './Dialog';
import { Grad } from './Grad';
import { Icon } from './Icon';
import { Press } from './Press';
import { Label, Txt } from './Txt';
import { Btn, Field, Seg } from './ui';

const D = content.desk;
const MAX_BOARD = 8;

export function FocusDesk() {
  const { desk, setDesk } = useStore();
  return (
    <View style={styles.wrap}>
      <Seg<'study' | 'work'>
        value={desk.view}
        onChange={(v) => setDesk((d) => { d.view = v; })}
        items={[{ id: 'study', label: D.study }, { id: 'work', label: D.work }]}
      />
      {desk.view === 'study' ? <Board /> : <Work />}
    </View>
  );
}

/* ---------- Study: vision board ---------- */
function Board() {
  const { board, setBoard, confirm, toast } = useStore();
  const { width } = useWindowDimensions();
  const [note, setNote] = useState<string | null>(null);
  const tile = Math.floor((Math.min(width, 520) - 32 - 10) / 2);

  const addPhoto = async () => {
    if (board.length >= MAX_BOARD) { toast(D.full(MAX_BOARD)); return; }
    try {
      const r = await launchImageLibrary({ mediaType: 'photo', includeBase64: true, maxWidth: 900, maxHeight: 900, quality: 0.6, selectionLimit: 1 });
      const a = r.assets?.[0];
      if (!a?.base64) return;
      const uri = `data:${a.type || 'image/jpeg'};base64,${a.base64}`;
      setBoard((b) => { b.push({ id: uid(), t: 'img', v: uri }); });
    } catch (e) {
      toast(D.photoFailed);
    }
  };
  const saveNote = () => {
    const v = (note || '').trim();
    if (!v) return;
    setBoard((b) => { b.push({ id: uid(), t: 'note', v }); });
    setNote(null);
  };
  const remove = (id: string) => confirm({ title: D.removeTitle, ok: content.common.remove, danger: true, onOk: () => setBoard((b) => b.filter((x) => x.id !== id)) });

  return (
    <View style={{ gap: 10 }}>
      <View style={{ gap: 3 }}>
        <Label>{D.boardTitle}</Label>
        <Txt size={13} color={colors.muted}>{board.length ? D.boardHint : D.boardEmpty}</Txt>
      </View>
      <View style={styles.grid}>
        {board.map((it) => (
          <Press key={it.id} onLongPress={() => remove(it.id)} to={0.97} style={[styles.tile, { width: tile, height: it.t === 'img' ? tile : undefined, minHeight: it.t === 'note' ? tile * 0.62 : undefined }]} accessibilityLabel={it.t === 'note' ? it.v : D.photo}>
            {it.t === 'img' ? (
              <Image source={{ uri: it.v }} style={StyleSheet.absoluteFill} resizeMode="cover" />
            ) : (
              <View style={styles.note}>
                <Icon name="spark" size={14} color={colors.accentSoft} />
                <Txt size={15} lh={1.35} font="semibold">{it.v}</Txt>
              </View>
            )}
          </Press>
        ))}
        {board.length < MAX_BOARD ? (
          <View style={[styles.addCol, { width: tile }]}>
            <Press onPress={addPhoto} style={styles.add} accessibilityLabel={D.addPhoto}>
              <Icon name="plus" size={16} color={colors.accentSoft} width={2.4} />
              <Txt size={13} font="semibold" color={colors.accentSoft}>{D.addPhoto}</Txt>
            </Press>
            <Press onPress={() => setNote('')} style={styles.add} accessibilityLabel={D.addNote}>
              <Icon name="edit" size={15} color={colors.accentSoft} />
              <Txt size={13} font="semibold" color={colors.accentSoft}>{D.addNote}</Txt>
            </Press>
          </View>
        ) : null}
      </View>
      {note !== null ? (
        <Dialog onClose={() => setNote(null)} eyebrow={D.boardTitle} title={D.addNote}>
          <Field value={note} onChangeText={setNote} placeholder={D.notePh} autoFocus multiline maxLength={140} style={{ minHeight: 90, textAlignVertical: 'top' }} />
          <Btn label={D.save} onPress={saveNote} disabled={!note.trim()} />
        </Dialog>
      ) : null}
    </View>
  );
}

/* ---------- Work: what, why and a checklist tied to to-dos ---------- */
function Work() {
  const { desk, setDesk, habits, setHabits, toast } = useStore();
  const [text, setText] = useState('');
  const [picking, setPicking] = useState(false);
  const tasks = habits.habits.filter(isTask);
  const taskOf = (id?: string) => (id ? tasks.find((t) => t.id === id) : undefined);
  const isOn = (it: { done: boolean; task?: string }) => {
    const t = taskOf(it.task);
    return t ? status(habits, t).done : it.done;
  };
  const tickTask = (t: Habit) => {
    const next = JSON.parse(JSON.stringify(habits));
    const x = next.habits.find((y: Habit) => y.id === t.id);
    if (!x) return;
    toggle(next, x);
    setHabits(() => next);
  };
  const tick = (id: string) => {
    const it = desk.list.find((x) => x.id === id);
    if (!it) return;
    const t = taskOf(it.task);
    if (t) tickTask(t);
    else setDesk((d) => { const x = d.list.find((y) => y.id === id); if (x) x.done = !x.done; });
  };
  const add = () => {
    const v = text.trim();
    if (!v) return;
    setDesk((d) => { d.list.push({ id: uid(), text: v, done: false }); });
    setText('');
  };
  // Turn a checklist item into a to-do for today and tie them together.
  const toTodo = (id: string) => {
    const it = desk.list.find((x) => x.id === id);
    if (!it || it.task) return;
    const tid = uid();
    setHabits((h) => { h.habits.push({ id: tid, name: it.text, kind: 'h', time: '', rep: 'once', next: today(), log: {} }); });
    setDesk((d) => { const x = d.list.find((y) => y.id === id); if (x) x.task = tid; });
    toast(D.tied);
  };
  const pull = (t: Habit) => {
    setDesk((d) => { if (!d.list.some((x) => x.task === t.id)) d.list.push({ id: uid(), text: t.name, done: false, task: t.id }); });
    setPicking(false);
  };
  const remove = (id: string) => setDesk((d) => { d.list = d.list.filter((x) => x.id !== id); });
  const open = tasks.map((t) => status(habits, t)).filter((s) => (s.due || s.done) && !desk.list.some((x) => x.task === s.h.id));
  const doneN = desk.list.filter(isOn).length;

  return (
    <View style={{ gap: 12 }}>
      <Field label={D.what} placeholder={D.whatPh} value={desk.what} onChangeText={(v) => setDesk((d) => { d.what = v; })} maxLength={80} />
      <Field label={D.why} placeholder={D.whyPh} value={desk.why} onChangeText={(v) => setDesk((d) => { d.why = v; })} maxLength={120} />
      <View style={styles.listHead}>
        <Label>{D.checklist}</Label>
        {desk.list.length ? <Txt size={12} font="bold" color={colors.muted}>{`${doneN}/${desk.list.length}`}</Txt> : null}
      </View>
      <View style={{ gap: 8 }}>
        {desk.list.map((it) => {
          const on = isOn(it), tied = !!taskOf(it.task);
          return (
            <View key={it.id} style={[styles.item, on && styles.itemOn]}>
              <Press onPress={() => tick(it.id)} to={0.88} style={[styles.box, on && styles.boxOn]} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={it.text}>
                {on ? <Icon name="check" size={13} color={colors.white} width={3.2} /> : null}
              </Press>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt size={14.5} font="semibold" color={on ? colors.muted : colors.fg}>{it.text}</Txt>
                {tied ? <Txt size={11.5} color={colors.accentSoft}>{D.tiedTag}</Txt> : null}
              </View>
              {!tied ? (
                <Press onPress={() => toTodo(it.id)} hitSlop={6} style={styles.mini} accessibilityLabel={D.makeTodo}>
                  <Icon name="check" size={12} color={colors.accentSoft} width={2.6} />
                  <Txt size={11} font="bold" color={colors.accentSoft}>{D.todoShort}</Txt>
                </Press>
              ) : null}
              <Press onPress={() => remove(it.id)} hitSlop={8} accessibilityLabel={content.common.remove}><Icon name="close" size={14} color={colors.faint} /></Press>
            </View>
          );
        })}
      </View>
      <View style={styles.addRow}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={D.itemPh}
          placeholderTextColor={colors.faint}
          selectionColor={colors.accent}
          cursorColor={colors.accent}
          returnKeyType="done"
          blurOnSubmit={false}
          onSubmitEditing={add}
          maxLength={80}
          allowFontScaling={false}
          style={styles.input}
        />
        <Press onPress={add} disabled={!text.trim()} style={[styles.send, !text.trim() && { opacity: 0.4 }]} accessibilityLabel={D.addItem}>
          <Grad radius={14} />
          <Icon name="plus" size={18} color={colors.onAccent} width={2.6} />
        </Press>
      </View>
      <Press onPress={() => setPicking(true)} style={styles.pull} accessibilityLabel={D.fromTodo}>
        <Icon name="check" size={14} color={colors.accentSoft} width={2.4} />
        <Txt size={13} font="semibold" color={colors.accentSoft}>{D.fromTodo}</Txt>
      </Press>
      {picking ? (
        <Dialog onClose={() => setPicking(false)} eyebrow={D.checklist} title={D.fromTodo}>
          <View style={{ gap: 8 }}>
            {open.length ? open.map((s) => (
              <Press key={s.h.id} onPress={() => pull(s.h)} style={styles.item}>
                <View style={[styles.box, s.done && styles.boxOn]}>{s.done ? <Icon name="check" size={13} color={colors.white} width={3.2} /> : null}</View>
                <Txt size={14.5} font="semibold" style={{ flex: 1 }}>{s.h.name}</Txt>
                <Icon name="plus" size={16} color={colors.accentSoft} />
              </Press>
            )) : <Txt size={13.5} color={colors.muted}>{D.noTodos}</Txt>}
          </View>
        </Dialog>
      ) : null}
    </View>
  );
}

const GREEN = '#22C55E';
const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch', gap: 14, marginTop: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { borderRadius: 20, overflow: 'hidden', backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line, borderTopColor: colors.lineHi },
  note: { flex: 1, gap: 8, padding: 14, backgroundColor: 'rgba(165,139,255,0.08)' },
  addCol: { gap: 10 },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, height: 50, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(165,139,255,0.45)' },
  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  itemOn: { borderColor: 'rgba(34,197,94,0.3)' },
  box: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surf3 },
  boxOn: { backgroundColor: GREEN, borderColor: GREEN },
  mini: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 26, paddingHorizontal: 9, borderRadius: 99, backgroundColor: 'rgba(165,139,255,0.12)' },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, height: 48, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line, color: colors.fg, fontFamily: font.medium, fontSize: 15 },
  send: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  pull: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', height: 34, paddingHorizontal: 13, borderRadius: 99, backgroundColor: 'rgba(165,139,255,0.1)', borderWidth: 1, borderColor: 'rgba(165,139,255,0.3)' },
});
