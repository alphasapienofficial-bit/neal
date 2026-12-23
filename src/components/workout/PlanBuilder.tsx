// Create your own plan, or tweak your copy of a curated one.
import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { content } from '../../constants/content';
import { partOf } from '../../constants/exercises';
import { colors, VIOLET } from '../../constants/theme';
import { Plan } from '../../constants/types';
import { CUR, getPlan } from '../../helpers/gym';
import { useStore } from '../../store';
import { Grad } from '../Grad';
import { Icon } from '../Icon';
import { Press } from '../Press';
import { Sheet } from '../Sheet';
import { Label, Txt } from '../Txt';
import { Btn, Field } from '../ui';
import { LibrarySheet } from './LibrarySheet';

const B = content.builder;

export function PlanBuilder({ id, onClose, onSaved }: { id: string | null; onClose: () => void; onSaved: (id: string) => void }) {
  const { gym, setGym, confirm, success, toast } = useStore();
  const src = id ? getPlan(gym, id) : null;
  const [draft, setDraft] = useState<Plan>(() => (src ? JSON.parse(JSON.stringify(src)) : { id: 'my' + Date.now().toString(36), name: '', src: null, next: 0, days: [{ name: '', items: [] }] }));
  const start = useRef(JSON.stringify(draft)).current;
  const [err, setErr] = useState('');
  const [lib, setLib] = useState<number | null>(null);
  const closeRef = useRef<(() => void) | null>(null);
  const edit = (fn: (p: Plan) => void) => setDraft((p) => { const c = JSON.parse(JSON.stringify(p)); fn(c); return c; });

  const save = () => {
    const name = draft.name.trim();
    if (!name) { setErr(B.errName); return; }
    if (!draft.days.some((d) => d.items.length)) { setErr(B.errEx); return; }
    const p: Plan = { ...draft, name, days: draft.days.map((d, i) => ({ ...d, name: d.name.trim() || `Day ${i + 1}` })), next: Math.min(draft.next || 0, draft.days.length - 1) };
    setGym((g) => {
      const i = g.plans.findIndex((x) => x.id === p.id);
      if (i > -1) g.plans[i] = p; else g.plans.push(p);
      g.active = p.id;
    });
    onSaved(p.id);
    closeRef.current?.();
    // a new plan gets a proper "done" card; an edit just a short note
    if (src) toast(B.savedToast, 'good');
    else setTimeout(() => success({ title: B.madeTitle, text: B.madeText(p.name, p.days.length) }), 280);
  };
  const del = () => {
    const cur = !!CUR[draft.id];
    confirm({
      title: cur ? B.resetTitle : B.delTitle(draft.name.trim() || 'this plan'), text: cur ? B.resetText : B.delText, ok: cur ? B.reset : B.del, danger: true,
      onOk: () => {
        setGym((g) => { g.plans = g.plans.filter((p) => p.id !== draft.id); if (g.active === draft.id) g.active = null; });
        closeRef.current?.();
      },
    });
  };
  const tryClose = () => {
    if (JSON.stringify(draft) !== start) confirm({ title: B.discardTitle, text: B.discardText, ok: B.discard, danger: true, onOk: onClose });
    else onClose();
  };

  return (
    <>
      <Sheet tall closeRef={closeRef} onClose={onClose} eyebrow={src && CUR[draft.id] ? B.curatedCopy : B.yours} title={src ? B.edit : B.create}
        footer={<Btn label={B.save} onPress={save} />}
      >
        <Field accent="#FB923C" label={B.name} placeholder={B.namePh} value={draft.name} maxLength={30} autoFocus={!src} onChangeText={(v) => { edit((p) => { p.name = v; }); setErr(''); }} error={err} />
        {draft.days.map((d, i) => (
          <View key={i} style={styles.day}>
            {/* the day's number sits on the card's top edge as a chip; the name is a field like the plan's */}
            <View style={styles.dayChip}><Grad radius={99} stops={VIOLET} /><Txt size={12} font="bold" color="#FFFFFF">{B.day(i + 1)}</Txt></View>
            {draft.days.length > 1 ? (
              <Press accessibilityLabel={B.removeDay} onPress={() => {
                const go = () => edit((p) => { p.days.splice(i, 1); });
                if (d.items.length) confirm({ title: B.delDay(d.name || B.day(i + 1)), text: B.delDayText(d.items.length), ok: content.common.remove, danger: true, onOk: go }); else go();
              }} style={styles.dayDel}><Icon name="close" size={13} color={colors.danger} /></Press>
            ) : null}
            <Field accent="#FB923C" label={B.dayName} placeholder={B.dayNamePh} value={d.name} maxLength={24} onChangeText={(v) => edit((p) => { p.days[i].name = v; })} />
            {d.items.length ? d.items.map((x, j) => (
              <View key={x.name} style={styles.item}>
                <View style={{ flex: 1 }}>
                  <Txt size={14.5} font="semibold">{x.name}</Txt>
                  <Txt size={11.5} color={colors.muted}>{partOf(x.name)}</Txt>
                </View>
                <Press disabled={!j} onPress={() => edit((p) => { const it = p.days[i].items; [it[j - 1], it[j]] = [it[j], it[j - 1]]; })} style={[styles.x, !j && { opacity: 0.3 }]}><Icon name="up" size={15} /></Press>
                <Press disabled={j >= d.items.length - 1} onPress={() => edit((p) => { const it = p.days[i].items; [it[j + 1], it[j]] = [it[j], it[j + 1]]; })} style={[styles.x, j >= d.items.length - 1 && { opacity: 0.3 }]}><Icon name="down" size={15} /></Press>
                <Press onPress={() => edit((p) => { p.days[i].items.splice(j, 1); })} style={styles.x}><Icon name="close" size={14} color={colors.danger} /></Press>
              </View>
            )) : <Txt size={13} color={colors.muted}>{B.empty}</Txt>}
            <Btn small kind="ghost" label={B.addEx} onPress={() => setLib(i)} />
          </View>
        ))}
        <Btn kind="ghost" label={B.addDay} onPress={() => edit((p) => { p.days.push({ name: '', items: [] }); })} />
        {src && (stored(gym, draft.id) || !CUR[draft.id]) ? <Btn kind="danger" small label={CUR[draft.id] ? B.reset : B.del} onPress={del} style={{ alignSelf: 'flex-start' }} /> : null}
        <Btn kind="text" small label={content.common.cancel} onPress={tryClose} />
      </Sheet>
      {lib !== null ? (
        <LibrarySheet target={draft.days[lib]?.name || B.day(lib + 1)} items={draft.days[lib]?.items || []} onAdd={(x) => edit((p) => { if (!p.days[lib].items.some((y) => y.name === x.name)) p.days[lib].items.push(x); })} onRemove={(n) => edit((p) => { p.days[lib].items = p.days[lib].items.filter((y) => y.name !== n); })} onClose={() => setLib(null)} />
      ) : null}
    </>
  );
}
const stored = (g: { plans: Plan[] }, id: string) => g.plans.find((p) => p.id === id);

const styles = StyleSheet.create({
  day: { gap: 10, padding: 14, paddingTop: 22, marginTop: 12, borderRadius: 20, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  dayChip: { position: 'absolute', top: -12, left: 14, height: 24, paddingHorizontal: 12, borderRadius: 99, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  dayDel: { position: 'absolute', top: -12, right: 14, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1A1012', borderWidth: 1, borderColor: 'rgba(248,113,113,0.4)', zIndex: 2 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 },
  x: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
});
