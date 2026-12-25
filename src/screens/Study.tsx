import React, { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { RoseDivider } from '../components/Rose';
import { useTheme } from '../theme-context';
import { radius, space } from '../theme';
import { terms } from '../data/glossary';
import { rosesOf, type State } from '../storage';

const soften = (value: string) =>
  value.replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();

// مصطلحات: a small offline glossary, Arabic or English search.
export function GlossaryTool() {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const term = soften(query.trim());
  const shown = useMemo(
    () => (term ? terms.filter((item) => soften(`${item.en} ${item.ar} ${item.note}`).includes(term)) : terms),
    [term]
  );

  return (
    <View style={styles.tool}>
      <View style={[styles.search, { borderColor: colors.border, backgroundColor: colors.cardAlt }]}>
        <Ionicons name="search-outline" size={16} color={colors.muted} />
        <TextInput
          testID="glossary-search"
          value={query}
          onChangeText={setQuery}
          placeholder="اكتبي كلمة عربي أو إنجليزي"
          placeholderTextColor={colors.muted}
          maxLength={40}
          style={{ flex: 1, minWidth: 0, color: colors.text, fontSize: 14, textAlign: 'right', paddingVertical: 4 }}
        />
      </View>
      <Text variant="caption">مصطلحات أولى تمريض: {shown.length} من {terms.length}. كلها محفوظة جوه التطبيق.</Text>
      {shown.map((item) => (
        <View key={item.en} style={[styles.row, { borderBottomColor: colors.border }]}>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text style={{ fontFamily: 'Amiri_700Bold', fontSize: 18, lineHeight: 26, color: colors.text }}>{item.ar}</Text>
            <Text variant="caption" style={{ fontSize: 11.5 }}>{item.en}</Text>
            <Text style={{ fontSize: 13, color: colors.muted, lineHeight: 22 }}>{item.note}</Text>
          </View>
        </View>
      ))}
      {shown.length === 0 ? <Text variant="caption">مفيش مصطلح بالكلمة دي، جربي أقصر شوية.</Text> : null}
    </View>
  );
}

// إحصائياتي: everything the app has collected, all-time.
export function StatsTool({ state }: { state: State }) {
  const { colors } = useTheme();
  const daysTracked = Object.keys(state.days).length;
  const full = Object.values(state.days).filter(Boolean).length;
  const focus = Object.values(state.daily.focusByDay).reduce((sum, n) => sum + n, 0);
  const breaths = Object.values(state.daily.breathByDay).reduce((sum, n) => sum + n, 0);
  const vitamins = state.daily.vitamins.reduce((sum, v) => sum + v.checked.length, 0);
  const gratitude = Object.keys(state.daily.gratitude).length;
  const dayNotes = Object.keys(state.daily.notes).length;
  const book = state.daily.noteBook.length;
  const moods = state.moodHistory.length;

  const rows: { label: string; value: string }[] = [
    { label: 'أيام مسجّلة', value: `${daysTracked}` },
    { label: 'أيام كاملة', value: `${full}` },
    { label: 'ورد في الحديقة', value: `${rosesOf(state)}` },
    { label: 'أطول سلسلة', value: `${state.bestStreak}` },
    { label: 'جلسات تركيز', value: `${focus}` },
    { label: 'أنفاس هادية', value: `${breaths}` },
    { label: 'فيتامينات', value: `${vitamins}` },
    { label: 'سطور امتنان', value: `${gratitude}` },
    { label: 'ملاحظات اليوم', value: `${dayNotes}` },
    { label: 'ملاحظات في الدفتر', value: `${book}` },
    { label: 'تسجيلات المزاج', value: `${moods}` },
    { label: 'امتحانات مسجلة', value: `${state.daily.exams.length}` },
  ];

  return (
    <View style={styles.tool}>
      <Card>
        {rows.map((item) => (
          <View key={item.label} style={[styles.sumRow, { borderBottomColor: colors.border }]}>
            <Text variant="body" style={{ fontSize: 14 }}>{item.label}</Text>
            <Text style={{ fontFamily: 'Amiri_700Bold', fontSize: 17, color: colors.text }}>{item.value}</Text>
          </View>
        ))}
      </Card>
      <RoseDivider seed={3} />
      <Text variant="caption">كل الأرقام دي من موبايلك، من أول يوم استخدمتي فيه التطبيق.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tool: { gap: space.md },
  search: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.sm, paddingHorizontal: space.sm, minHeight: 42 },
  row: { paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  sumRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
});
