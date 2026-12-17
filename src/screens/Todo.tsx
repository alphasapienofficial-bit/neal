// To-do, under Productivity: your tasks as cards with a round tick. Pro; free users see what it is and
// a button to unlock it. The + above the nav adds a task.
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Vibration, View } from 'react-native';
import { Cta } from '../components/Cta';
import { HabitSheet } from '../components/HabitSheet';
import { Txt } from '../components/Txt';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { Habit } from '../constants/types';
import { isTask, status, toggle } from '../helpers/habits';
import { useStore } from '../store';
import { HabitCard } from './Home';

const E = content.essentials;

export function TodoScreen({ add, bottom }: { add: number; bottom: number }) {
  const { habits, setHabits, toast, celebrate, pro, openPro } = useStore();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  useEffect(() => { if (add) { if (pro) setAdding(true); else openPro(E.todoPro); } }, [add]); // eslint-disable-line react-hooks/exhaustive-deps
  const todos = habits.habits.filter((h) => isTask(h)).map((h) => status(habits, h));
  const left = todos.filter((s) => !s.done).length;
  const tick = (h: Habit) => {
    Vibration.vibrate(20);
    const next = JSON.parse(JSON.stringify(habits));
    const x = next.habits.find((y: Habit) => y.id === h.id);
    if (!x) return;
    const res = toggle(next, x);
    setHabits(() => next);
    if (res.msg) toast(res.msg);
    if (res.party) celebrate();
  };
  return (
    <>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        {!pro ? (
          <View style={styles.lock}>
            <Txt size={20} font="head">{E.todoLockTitle}</Txt>
            <Txt size={14} color={colors.muted} lh={1.5}>{E.todoLockText}</Txt>
            <Cta label={E.todoUnlock} icon="lock" onPress={() => openPro(E.todoPro)} id="todoUnlock" style={{ marginTop: 6 }} />
          </View>
        ) : (
          <>
            {todos.length ? <Txt size={12} font="bold" color={colors.muted} style={{ letterSpacing: 1.2 }}>{E.todoLeft(left).toUpperCase()}</Txt> : null}
            {todos.map((s, i) => <HabitCard key={s.h.id} s={s} i={i + 2} onTick={() => tick(s.h)} onEdit={() => setEditing(s.h)} />)}
            {todos.length ? null : (
              <View style={styles.lock}>
                <Txt size={14} color={colors.muted}>{E.todoEmpty}</Txt>
                <Cta label={E.addTodo} onPress={() => setAdding(true)} id="addTodo" />
              </View>
            )}
          </>
        )}
      </ScrollView>
      {adding ? <HabitSheet habit={null} task onClose={() => setAdding(false)} /> : null}
      {editing ? <HabitSheet key={editing.id} habit={editing} task onClose={() => setEditing(null)} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 8, gap: 10 },
  lock: { gap: 12, padding: 18, borderRadius: 24, backgroundColor: '#0A0A0C', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
});
