import React, { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { Button } from '../components/Button';
import { Ring } from '../components/Ring';
import { EmptyState } from '../components/EmptyState';
import { PressableScale } from '../components/PressableScale';
import { RoseDivider } from '../components/Rose';
import { fonts, ios, radius, space } from '../theme';
import { useTheme } from '../theme-context';
import { State, today, type Task } from '../storage';
import { bump } from '../perf';

type Props = { state: State; update: (patch: Partial<State>) => void };

const PRIORITIES: { key: NonNullable<Task['priority']>; label: string }[] = [
  { key: 'normal', label: 'عادي' },
  { key: 'high', label: 'مهم' },
  { key: 'urgent', label: 'مستعجل' },
];
const WEIGHT: Record<NonNullable<Task['priority']>, number> = { urgent: 0, high: 1, normal: 2 };

const shift = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return today(d);
};

const dueLabel = (due: string) => {
  const now = today();
  if (due === now) return 'النهاردة';
  if (due === shift(1)) return 'بكرة';
  if (due < now) return 'متأخرة';
  return new Date(`${due}T00:00:00`).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
};

function TasksScreenView({ state, update }: Props) {
  bump('Tasks');
  const { colors } = useTheme();
  const [draft, setDraft] = useState('');
  const [priority, setPriority] = useState<NonNullable<Task['priority']>>('normal');
  const [due, setDue] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);

  const done = state.tasks.filter((task) => task.done).length;
  const open = useMemo(
    () =>
      [...state.tasks]
        .filter((task) => !task.done)
        .sort((a, b) => {
          const weight = WEIGHT[a.priority ?? 'normal'] - WEIGHT[b.priority ?? 'normal'];
          if (weight !== 0) return weight;
          if (a.due && b.due) return a.due.localeCompare(b.due);
          if (a.due) return -1;
          if (b.due) return 1;
          return 0;
        }),
    [state.tasks]
  );
  const finished = state.tasks.filter((task) => task.done);

  function add() {
    const text = draft.trim();
    if (!text) return;
    update({ tasks: [...state.tasks, { id: String(Date.now()), text, done: false, priority, due }] });
    setDraft('');
    setPriority('normal');
    setDue(null);
  }

  const row = (task: Task) => {
    const late = !!task.due && !task.done && task.due < today();
    return (
      <PressableScale
        key={task.id}
        testID={`task-${task.id}`}
        haptic
        onPress={() => update({ tasks: state.tasks.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)) })}
        style={[styles.task, { borderColor: task.done ? colors.accent : colors.border, backgroundColor: colors.card }]}
      >
        <View style={[styles.check, { borderColor: task.done ? colors.accent : colors.border, backgroundColor: task.done ? colors.accent : 'transparent' }]}>
          {task.done ? <Ionicons name="checkmark" size={13} color={colors.onAccent} /> : null}
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text
            variant="body"
            style={{ fontSize: 14, textDecorationLine: task.done ? 'line-through' : 'none', color: task.done ? colors.faint : colors.text }}
          >
            {task.text}
          </Text>
          {task.priority !== 'normal' || task.due ? (
            <View style={styles.metaRow}>
              {task.priority === 'urgent' ? <Text variant="caption" style={{ color: colors.accentInk, fontSize: 11 }}>مستعجل</Text> : null}
              {task.priority === 'high' ? <Text variant="caption" style={{ color: colors.accentInk, fontSize: 11 }}>مهم</Text> : null}
              {task.due ? <Text variant="caption" style={{ fontSize: 11, color: late ? colors.accentInk : colors.muted }}>{dueLabel(task.due)}</Text> : null}
            </View>
          ) : null}
        </View>
        <PressableScale
          onPress={() => update({ tasks: state.tasks.filter((t) => t.id !== task.id) })}
          testID={`delete-${task.id}`}
          style={[styles.deleteButton, { borderColor: colors.border }]}
        >
          <Ionicons name="close" size={15} color={colors.muted} />
        </PressableScale>
      </PressableScale>
    );
  };

  return (
    <Screen
      title="مهامك"
      subtitle={`${open.length} لسه · ${done} خلصوا`}
      heroSlot={
        <View style={styles.heroRow}>
          {state.tasks.length > 0 ? <Ring value={done} total={state.tasks.length} label="خلصوا" /> : null}
          <View style={styles.heroText}>
            <Text style={{ fontFamily: 'Amiri_700Bold', fontSize: 20, color: colors.text }}>
              {state.tasks.length === 0 ? 'يلا نبدأ يومك' : `${open.length} مهمة فاضلة`}
            </Text>
            <Text variant="caption">دوسي على المهمة لما تخلصيها، وعلامة الصح هتظهر لوحدها.</Text>
          </View>
        </View>
      }
    >
      <Card>
        <View style={styles.inputRow}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={add}
            placeholder="اكتبي مهمة جديدة"
            placeholderTextColor={colors.faint}
            testID="task-input"
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt, fontFamily: fonts.body }]}
          />
          <Button label="إضافة" onPress={add} testID="task-add" />
        </View>
        <View style={styles.chipRow}>
          {PRIORITIES.map((item) => {
            const active = priority === item.key;
            return (
              <PressableScale
                key={item.key}
                testID={`priority-${item.key}`}
                onPress={() => setPriority(item.key)}
                style={[styles.chip, { borderColor: active ? colors.accent : colors.border, backgroundColor: active ? colors.accent : colors.cardAlt }]}
              >
                <Text style={{ fontSize: 12, color: active ? colors.onAccent : colors.muted }}>{item.label}</Text>
              </PressableScale>
            );
          })}
          <View style={{ flex: 1 }} />
          <Text variant="caption" style={{ fontSize: 11 }}>الأولوية</Text>
        </View>
        <View style={styles.chipRow}>
          {[{ label: 'النهاردة', value: shift(0) }, { label: 'بكرة', value: shift(1) }, { label: 'بعد أسبوع', value: shift(7) }].map((item) => {
            const active = due === item.value;
            return (
              <PressableScale
                key={item.label}
                testID={`due-${item.label}`}
                onPress={() => setDue(active ? null : item.value)}
                style={[styles.chip, { borderColor: active ? colors.accent : colors.border, backgroundColor: active ? colors.accentSoft : colors.cardAlt }]}
              >
                <Text style={{ fontSize: 12, color: active ? colors.accentInk : colors.muted }}>{item.label}</Text>
              </PressableScale>
            );
          })}
          <View style={{ flex: 1 }} />
          <Text variant="caption" style={{ fontSize: 11 }}>{due ? dueLabel(due) : 'من غير موعد'}</Text>
        </View>
      </Card>

      {state.tasks.length === 0 ? (
        <Card>
          <EmptyState kind="leaf" message="لسه مفيش مهام" hint="اكتبي أول حاجة فوق وهتظهر هنا" />
        </Card>
      ) : null}

      {open.length ? <Card style={{ paddingVertical: 0, paddingHorizontal: 0, gap: 0 }}>{open.map(row)}</Card> : null}

      {finished.length ? (
        <>
          <RoseDivider seed={1} />
          <Button
            testID="toggle-done"
            label={showDone ? 'اخفي اللي خلص' : `شوفي اللي خلص (${finished.length})`}
            tone="soft"
            onPress={() => setShowDone(!showDone)}
          />
          {showDone ? finished.map(row) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.md, marginTop: space.xs },
  heroText: { flex: 1, gap: 2 },
  inputRow: { flexDirection: 'row-reverse', gap: space.sm, alignItems: 'center' },
  input: { flex: 1, borderWidth: StyleSheet.hairlineWidth, borderRadius: ios.controlRadius, paddingHorizontal: space.md, paddingVertical: space.md, minHeight: 44, fontSize: 15, textAlign: 'right' },
  chipRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  chip: { paddingVertical: 6, paddingHorizontal: 11, borderRadius: 9, borderWidth: StyleSheet.hairlineWidth },
  task: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm, borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: space.md - 2, paddingHorizontal: space.md + 2, minHeight: ios.rowMin },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  metaRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  deleteButton: { width: 30, height: 30, borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
});

export const TasksScreen = React.memo(TasksScreenView);
