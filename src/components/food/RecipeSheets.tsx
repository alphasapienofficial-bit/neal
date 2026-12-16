// A recipe to cook from, and the form to add or edit your own (Pro).
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { content } from '../../constants/content';
import { colors, font } from '../../constants/theme';
import { Recipe } from '../../constants/types';
import { uid } from '../../helpers/dates';
import { useStore } from '../../store';
import { Sheet } from '../Sheet';
import { Label, Txt } from '../Txt';
import { Btn, Chip, Field } from '../ui';

const R = content.food;

// Step text: {name} and {qty|name} are highlighted.
function StepText({ text }: { text: string }) {
  const parts = text.split(/(\{[^}]*\})/g);
  return (
    <Text allowFontScaling={false} style={styles.step}>
      {parts.map((p, i) => {
        const m = /^\{([^}]*)\}$/.exec(p);
        if (!m) return p;
        const [q, n] = m[1].includes('|') ? m[1].split('|') : ['', m[1]];
        return <Text key={i} style={styles.hl}>{q ? `${q} ${n.toLowerCase()}` : n}</Text>;
      })}
    </Text>
  );
}

export function RecipeSheet({ r, onClose, onEdit }: { r: Recipe; onClose: () => void; onEdit?: () => void }) {
  return (
    <Sheet tall onClose={onClose} eyebrow={r.type === 'veg' ? R.veg : R.nonveg} title={r.name}>
      {r.meta ? <Txt size={13.5} color={colors.muted} lh={1.5}>{r.meta}</Txt> : null}
      {r.stats?.length ? (
        <View style={styles.stats}>
          {r.stats.map(([a, b]) => <View key={a} style={styles.stat}><Txt size={12.5} font="bold">{a}</Txt><Txt size={12.5} color={colors.muted}>{b}</Txt></View>)}
        </View>
      ) : null}
      <Label>{R.ingredients}</Label>
      <View style={styles.box}>
        {r.ingredients.map(([a, b], i) => a === '#'
          ? <Txt key={i} size={11.5} font="bold" spacing={0.1} color={colors.accentSoft} style={styles.ingHead}>{b.toUpperCase()}</Txt>
          : (
            <View key={i} style={styles.ing}>
              <Txt size={14.5} font="semibold" style={{ flex: 1 }}>{a}</Txt>
              <Txt size={13.5} color={colors.muted} style={{ flex: 1.2, textAlign: 'right' }}>{b}</Txt>
            </View>
          ))}
      </View>
      <Label>{R.method}</Label>
      <View style={{ gap: 14 }}>
        {r.steps.map(([t, s], i) => (
          <View key={i} style={styles.stepRow}>
            <View style={styles.num}><Txt size={13} font="bold" color={colors.accentSoft}>{String(i + 1)}</Txt></View>
            <View style={{ flex: 1, gap: 3 }}>
              <Txt size={15} font="bold">{t}</Txt>
              <StepText text={s} />
            </View>
          </View>
        ))}
      </View>
      {r.serve ? <View style={styles.note}><Txt size={14} lh={1.5}>{r.serve}</Txt></View> : null}
      {r.tips?.length ? (
        <>
          <Label>{R.tips}</Label>
          {r.tips.map(([a, b]) => <View key={a} style={{ gap: 2 }}><Txt size={14} font="bold">{a}</Txt><Txt size={13.5} color={colors.muted}>{b}</Txt></View>)}
        </>
      ) : null}
      {onEdit ? <Btn small kind="ghost" icon="edit" label={R.edit} onPress={onEdit} style={{ alignSelf: 'flex-start' }} /> : null}
    </Sheet>
  );
}

export function RecipeForm({ r, onClose }: { r: Recipe | null; onClose: () => void }) {
  const { setRecipes, confirm, toast } = useStore();
  const [name, setName] = useState(r?.name || '');
  const [type, setType] = useState<'veg' | 'nonveg'>(r?.type || 'veg');
  const [meta, setMeta] = useState(r?.meta || '');
  const [ing, setIng] = useState(r ? r.ingredients.filter(([a]) => a !== '#').map(([a, b]) => (b ? `${a} - ${b}` : a)).join('\n') : '');
  const [steps, setSteps] = useState(r ? r.steps.map(([t, s]) => (t && t !== `Step` ? `${t}: ${s.replace(/[{}]/g, '').replace(/\|/g, ' ')}` : s)).join('\n') : '');
  const [serve, setServe] = useState(r?.serve || '');
  const [err, setErr] = useState('');

  const save = (close: () => void) => {
    const n = name.trim();
    const ingredients = ing.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const m = /^(.*?)\s+[-–:]\s+(.*)$/.exec(l);
      return (m ? [m[1], m[2]] : [l, '']) as [string, string];
    });
    const st = steps.split('\n').map((l) => l.trim()).filter(Boolean).map((l, i) => {
      const m = /^([^:]{2,30}):\s+(.*)$/.exec(l);
      return (m ? [m[1], m[2]] : [`Step ${i + 1}`, l]) as [string, string];
    });
    if (!n) { setErr(R.errName); return; }
    if (!ingredients.length) { setErr(R.errIng); return; }
    if (!st.length) { setErr(R.errSteps); return; }
    const rec: Recipe = { id: r?.id || 'my' + uid(), name: n, type, meta: meta.trim(), ingredients, steps: st, serve: serve.trim() || undefined, mine: true };
    setRecipes((d) => {
      const i = d.add.findIndex((x) => x.id === rec.id);
      if (i > -1) d.add[i] = rec; else d.add.unshift(rec);
    });
    toast(r ? content.sheet.saved : content.sheet.added(n));
    close();
  };
  const del = (close: () => void) => confirm({
    title: R.delTitle(r!.name), text: R.delText, ok: content.common.remove, danger: true,
    onOk: () => { setRecipes((d) => { d.add = d.add.filter((x) => x.id !== r!.id); }); close(); },
  });

  return (
    <Sheet tall onClose={onClose} title={r ? R.editRecipe : R.addRecipe} footer={(close) => <Btn label={R.save} onPress={() => save(close)} />}>
      {(close) => (
        <>
          <Field accent="#34D399" label={R.name} placeholder={R.namePh} value={name} onChangeText={(v) => { setName(v); setErr(''); }} maxLength={50} autoFocus={!r} />
          <View style={{ gap: 8 }}>
            <Label>{R.type}</Label>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Chip label={R.veg} on={type === 'veg'} onPress={() => setType('veg')} />
              <Chip label={R.nonveg} on={type === 'nonveg'} onPress={() => setType('nonveg')} />
            </View>
          </View>
          <Field accent="#34D399" label={R.about} placeholder={R.aboutPh} value={meta} onChangeText={setMeta} maxLength={90} />
          <Field accent="#34D399" label={R.ingredients} placeholder={R.ingPh} value={ing} onChangeText={(v) => { setIng(v); setErr(''); }} multiline />
          <Txt size={12} color={colors.muted} style={{ marginTop: -8 }}>{R.ingHint}</Txt>
          <Field accent="#34D399" label={R.method} placeholder={R.stepsPh} value={steps} onChangeText={(v) => { setSteps(v); setErr(''); }} multiline />
          <Txt size={12} color={colors.muted} style={{ marginTop: -8 }}>{R.stepsHint}</Txt>
          <Field accent="#34D399" label={R.serve} value={serve} onChangeText={setServe} maxLength={140} />
          {err ? <Txt size={13.5} color={colors.danger}>{err}</Txt> : null}
          {r ? <Btn small kind="danger" icon="trash" label={R.del} onPress={() => del(close)} style={{ alignSelf: 'flex-start' }} /> : null}
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stat: { flexDirection: 'row', gap: 6, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 12, backgroundColor: colors.surf2 },
  box: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 4, backgroundColor: colors.surf, borderWidth: 1, borderColor: colors.line },
  ing: { flexDirection: 'row', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line, borderStyle: 'dashed' },
  ingHead: { paddingTop: 14, paddingBottom: 4 },
  stepRow: { flexDirection: 'row', gap: 12 },
  num: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(240,240,240,0.07)' },
  step: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: '#C8C8D2' },
  hl: { fontFamily: font.semibold, color: colors.fg },
  note: { padding: 14, borderRadius: 16, backgroundColor: 'rgba(240,240,240,0.05)', borderWidth: 1, borderColor: 'rgba(240,240,240,0.11)' },
});
