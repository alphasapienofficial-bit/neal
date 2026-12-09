// Study: flash cards. Each side can hold text, a photo (from the gallery or camera), or both. Practise by
// tapping the big card to flip it, and move through the deck with the arrows. Cards can be grouped by subject
// and chapter; the chips at the top pick which group to practise, and the list below is grouped the same way.
import { ArrowLeft, ArrowRight, Camera, ImagePlus, RotateCcw, Shuffle, Trash2, X } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, ScrollView, StyleSheet, View } from 'react-native';
import { launchCamera, launchImageLibrary, ImagePickerResponse } from 'react-native-image-picker';
import { Obsidian } from '../components/Obsidian';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { Label, Txt } from '../components/Txt';
import { Btn, Chip, Empty, Field } from '../components/ui';
import { content } from '../constants/content';
import { colors, th } from '../constants/theme';
import { CardSide, FlashCard } from '../constants/types';
import { uid } from '../helpers/dates';
import { useStore } from '../store';

const F = content.flash;
const MAX = 200;
const has = (s: CardSide) => !!((s.t || '').trim() || s.img);

// Photos are kept small (about 700px, compressed) so many cards fit on the phone.
async function pick(camera: boolean): Promise<string | null> {
  const opts = { mediaType: 'photo' as const, includeBase64: true, maxWidth: 700, maxHeight: 700, quality: 0.6 as const, selectionLimit: 1 };
  let r: ImagePickerResponse;
  try { r = camera ? await launchCamera({ ...opts, saveToPhotos: false }) : await launchImageLibrary(opts); } catch { return null; }
  const a = r.assets?.[0];
  return a?.base64 ? `data:${a.type || 'image/jpeg'};base64,${a.base64}` : null;
}

// One side of a card, as shown in practice and in the list.
function Face({ side, big, color }: { side: CardSide; big?: boolean; color?: string }) {
  return (
    <View style={[styles.face, big && { gap: 12 }]}>
      {side.img ? <Image source={{ uri: side.img }} style={[styles.img, big ? { flex: 1 } : { height: 64 }]} resizeMode="contain" /> : null}
      {side.t ? <Txt size={big ? (side.img ? 17 : 24) : 13.5} font={big ? 'bold' : 'semibold'} center={big} lh={1.35} numberOfLines={big ? 8 : 2} color={color}>{side.t}</Txt> : null}
    </View>
  );
}

// The practice card: tap to flip between question and answer.
function Flip({ card, onFlip }: { card: FlashCard; onFlip?: () => void }) {
  const t = useRef(new Animated.Value(0)).current;
  const [back, setBack] = useState(false);
  useEffect(() => { t.setValue(0); setBack(false); }, [card.id, t]);
  const flip = () => {
    Animated.timing(t, { toValue: back ? 0 : 1, duration: 420, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start();
    setBack((b) => !b);
    onFlip?.();
  };
  const front = t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const rear = t.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });
  return (
    <Press onPress={flip} to={0.98} style={styles.flipWrap} accessibilityLabel={back ? F.answer : F.question} accessibilityHint={F.tapFlip}>
      <Animated.View style={[styles.side, { transform: [{ perspective: 1200 }, { rotateY: front }] }]}>
        <Obsidian />
        <Label>{F.question}</Label>
        <Face side={card.front} big />
        <Txt size={12} color={colors.faint} center>{F.tapFlip}</Txt>
      </Animated.View>
      <Animated.View style={[styles.side, styles.sideBack, { transform: [{ perspective: 1200 }, { rotateY: rear }] }]}>
        <Label color="rgba(0,0,0,0.55)">{F.answer}</Label>
        <Face side={card.back} big color="#000000" />
        <Txt size={12} color="rgba(0,0,0,0.45)" center>{F.tapFlip}</Txt>
      </Animated.View>
    </Press>
  );
}

// Make or change a card: a box for text and buttons for a photo, on each side.
function CardSheet({ card, onClose }: { card: FlashCard | null; onClose: () => void }) {
  const { setCards, toast, cards } = useStore();
  const [front, setFront] = useState<CardSide>(card?.front || {});
  const [back, setBack] = useState<CardSide>(card?.back || {});
  const [subject, setSubject] = useState(card?.subject || '');
  const [chapter, setChapter] = useState(card?.chapter || '');
  const subjects = [...new Set(cards.map((c) => (c.subject || '').trim()).filter(Boolean))];
  const chapters = [...new Set(cards.filter((c) => (c.subject || '').trim() === subject.trim()).map((c) => (c.chapter || '').trim()).filter(Boolean))];
  const save = (close: () => void) => {
    if (!has(front) || !has(back)) { toast(F.needBoth); return; }
    if (!card && cards.length >= MAX) { toast(F.full(MAX)); return; }
    setCards((c) => {
      const sub = subject.trim() || undefined, ch = chapter.trim() || undefined;
      if (card) { const x = c.find((y) => y.id === card.id); if (x) { x.front = front; x.back = back; x.subject = sub; x.chapter = ch; } }
      else c.unshift({ id: uid(), front, back, at: Date.now(), subject: sub, chapter: ch });
    });
    toast(card ? F.saved : F.added);
    close();
  };
  const SideEdit = ({ label, side, set }: { label: string; side: CardSide; set: (s: CardSide) => void }) => (
    <View style={{ gap: 10 }}>
      <Label>{label}</Label>
      <Field value={side.t || ''} onChangeText={(v) => set({ ...side, t: v })} placeholder={label === F.question ? F.qPh : F.aPh} multiline maxLength={300} style={{ minHeight: 70, textAlignVertical: 'top' }} />
      {side.img ? (
        <View style={styles.preview}>
          <Image source={{ uri: side.img }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          <Press onPress={() => set({ ...side, img: undefined })} style={styles.rmImg} accessibilityLabel={F.removePhoto}><X size={16} color="#fff" /></Press>
        </View>
      ) : (
        <View style={styles.photoRow}>
          <Press onPress={async () => { const u = await pick(false); if (u) set({ ...side, img: u }); }} style={styles.photoBtn} accessibilityLabel={F.gallery}>
            <ImagePlus size={16} color={colors.accentSoft} /><Txt size={13} font="semibold" color={colors.accentSoft}>{F.gallery}</Txt>
          </Press>
          <Press onPress={async () => { const u = await pick(true); if (u) set({ ...side, img: u }); }} style={styles.photoBtn} accessibilityLabel={F.camera}>
            <Camera size={16} color={colors.accentSoft} /><Txt size={13} font="semibold" color={colors.accentSoft}>{F.camera}</Txt>
          </Press>
        </View>
      )}
    </View>
  );
  return (
    <Sheet tall onClose={onClose} eyebrow={F.title} title={card ? F.edit : F.new} footer={(close) => <Btn label={card ? F.save : F.add} onPress={() => save(close)} />}>
      <View style={{ gap: 10 }}>
        <Label>{F.subject}</Label>
        <Field value={subject} onChangeText={setSubject} placeholder={F.subjectPh} maxLength={40} />
        {subjects.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }}>{subjects.map((x) => <Chip key={x} small label={x} on={x === subject.trim()} onPress={() => { setSubject(x); if (x !== subject.trim()) setChapter(''); }} />)}</ScrollView> : null}
      </View>
      <View style={{ gap: 10 }}>
        <Label>{F.chapter}</Label>
        <Field value={chapter} onChangeText={setChapter} placeholder={F.chapterPh} maxLength={50} />
        {chapters.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }}>{chapters.map((x) => <Chip key={x} small label={x} on={x === chapter.trim()} onPress={() => setChapter(x)} />)}</ScrollView> : null}
      </View>
      {SideEdit({ label: F.question, side: front, set: setFront })}
      {SideEdit({ label: F.answer, side: back, set: setBack })}
    </Sheet>
  );
}

export function StudyScreen({ add, bottom, embedded }: { add: number; bottom: number; embedded?: boolean }) {
  const { cards, setCards, confirm } = useStore();
  const [i, setI] = useState(0);
  const [order, setOrder] = useState<string[] | null>(null);
  const [editing, setEditing] = useState<FlashCard | null | undefined>(undefined);
  const [subj, setSubj] = useState<string | null>(null);
  const [chap, setChap] = useState<string | null>(null);
  useEffect(() => { if (add) setEditing(null); }, [add]);
  const subOf = (c: FlashCard) => (c.subject || '').trim() || F.general;
  const chOf = (c: FlashCard) => (c.chapter || '').trim() || F.other;
  const subjects = [...new Set(cards.map(subOf))];
  const chapters = subj ? [...new Set(cards.filter((c) => subOf(c) === subj).map(chOf))] : [];
  const pool = cards.filter((c) => (!subj || subOf(c) === subj) && (!chap || chOf(c) === chap));
  const pickSub = (x: string | null) => { setSubj(x); setChap(null); setOrder(null); setI(0); };
  const pickCh = (x: string | null) => { setChap(x); setOrder(null); setI(0); };
  // a group that no longer has cards falls back to all
  useEffect(() => { if (subj && !subjects.includes(subj)) pickSub(null); else if (chap && !chapters.includes(chap)) pickCh(null); });
  // the list, grouped by subject then chapter
  const groups: { key: string; title: string; items: FlashCard[] }[] = [];
  pool.forEach((c) => {
    const key = `${subOf(c)}\u0000${chOf(c)}`;
    let g = groups.find((x) => x.key === key);
    if (!g) { g = { key, title: chOf(c) === F.other ? subOf(c) : `${subOf(c)} · ${chOf(c)}`, items: [] }; groups.push(g); }
    g.items.push(c);
  });
  const deck = order ? order.map((id) => pool.find((c) => c.id === id)).filter(Boolean) as FlashCard[] : pool;
  const n = deck.length, cur = n ? deck[Math.min(i, n - 1)] : null;
  const go = (by: number) => n && setI((x) => (x + by + n) % n);
  const shuffle = () => { setOrder([...pool].sort(() => Math.random() - 0.5).map((c) => c.id)); setI(0); };

  const body = (
    <>
        {!cur ? (
          <>
            <Empty icon="doc" title={F.emptyTitle} sub={F.emptyText} />
            <Btn label={F.add} icon="plus" onPress={() => setEditing(null)} />
          </>
        ) : (
          <>
            {subjects.length > 1 || subjects[0] !== F.general ? (
              <View style={{ gap: 8 }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  <Chip small label={F.allSubjects} on={!subj} onPress={() => pickSub(null)} count={cards.length} />
                  {subjects.map((x) => <Chip key={x} small label={x} on={subj === x} onPress={() => pickSub(x)} count={cards.filter((c) => subOf(c) === x).length} />)}
                </ScrollView>
                {subj && chapters.length > 1 ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    <Chip small label={F.allChapters} on={!chap} onPress={() => pickCh(null)} />
                    {chapters.map((x) => <Chip key={x} small label={x} on={chap === x} onPress={() => pickCh(x)} />)}
                  </ScrollView>
                ) : null}
              </View>
            ) : null}
            <Flip card={cur} />
            <View style={styles.ctrls}>
              <Press onPress={() => go(-1)} style={styles.ctrl} accessibilityLabel={F.prev}><ArrowLeft size={20} color={colors.fg} /></Press>
              <Txt size={14} font="bold" color={colors.muted}>{`${Math.min(i, n - 1) + 1} / ${n}`}</Txt>
              <Press onPress={() => go(1)} style={styles.ctrl} accessibilityLabel={F.next}><ArrowRight size={20} color={colors.fg} /></Press>
              <View style={{ flex: 1 }} />
              <Press onPress={order ? () => { setOrder(null); setI(0); } : shuffle} style={styles.ctrl} accessibilityLabel={order ? F.inOrder : F.shuffle}>
                {order ? <RotateCcw size={18} color={colors.accentSoft} /> : <Shuffle size={18} color={colors.fg} />}
              </Press>
            </View>
            <Label>{F.all(pool.length)}</Label>
            {groups.map((g) => (
            <View key={g.key} style={{ gap: 8 }}>
              {groups.length > 1 || g.title !== F.general ? <Txt size={13} font="bold" color={colors.muted}>{g.title}</Txt> : null}
              {g.items.map((c) => (
                <Press key={c.id} onPress={() => setEditing(c)} to={0.98} style={styles.row} accessibilityLabel={c.front.t || F.photoCard}>
                  <Obsidian />
                  <View style={{ flex: 1 }}><Face side={c.front} /></View>
                  <View style={styles.rule} />
                  <View style={{ flex: 1 }}><Face side={c.back} /></View>
                  <Press onPress={() => confirm({ title: F.delTitle, ok: content.common.remove, danger: true, onOk: () => { setCards((x) => x.filter((y) => y.id !== c.id)); setOrder(null); setI(0); } })} hitSlop={8} accessibilityLabel={content.common.remove}>
                    <Trash2 size={16} color={colors.faint} />
                  </Press>
                </Press>
              ))}
            </View>
            ))}
          </>
        )}
    </>
  );
  return (
    <>
      {embedded ? <View style={{ gap: 18 }}>{body}</View> : (
        <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>{body}</ScrollView>
      )}
      {editing !== undefined ? <CardSheet key={editing?.id || 'new'} card={editing} onClose={() => setEditing(undefined)} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 4, gap: 14 },
  flipWrap: { height: 360 },
  side: { ...StyleSheet.absoluteFillObject, padding: 18, gap: 10, borderRadius: 28, overflow: 'hidden', backgroundColor: th('#0B0B0D'), borderWidth: 1, borderColor: th('rgba(255,255,255,0.1)'), backfaceVisibility: 'hidden' },
  sideBack: { backgroundColor: '#F5F5F7', borderColor: '#FFFFFF' },
  face: { flex: 1, justifyContent: 'center', gap: 6 },
  img: { width: '100%', borderRadius: 14 },
  ctrls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ctrl: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: th('rgba(255,255,255,0.07)'), borderWidth: 1, borderColor: th('rgba(255,255,255,0.1)') },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, padding: 12, borderRadius: 18, overflow: 'hidden', backgroundColor: th('#0B0B0D'), borderWidth: 1, borderColor: th('rgba(255,255,255,0.09)') },
  rule: { width: 1, alignSelf: 'stretch', backgroundColor: th('rgba(255,255,255,0.1)') },
  preview: { height: 160, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.surf2 },
  rmImg: { position: 'absolute', top: 8, right: 8, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: th('rgba(0,0,0,0.6)') },
  photoRow: { flexDirection: 'row', gap: 10 },
  photoBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, height: 44, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: th('rgba(165,139,255,0.45)') },
});
