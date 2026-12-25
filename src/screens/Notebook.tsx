import React, { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { Button } from '../components/Button';
import { PressableScale } from '../components/PressableScale';
import { RoseDivider } from '../components/Rose';
import { useTheme } from '../theme-context';
import { radius, space } from '../theme';
import type { DailyData, Note } from '../daily';
import { today } from '../storage';

type Props = { daily: DailyData; change: (fn: (data: DailyData) => DailyData) => void };

const soften = (value: string) =>
  value.replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
const id = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const when = (at: number) => new Date(at).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });

// دفتر الملاحظات: notes with a title, kept on the phone like everything else.
export function NoteBookTool({ daily, change }: Props) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Note | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const notes = useMemo(() => [...daily.noteBook].sort((a, b) => b.at - a.at), [daily.noteBook]);
  const term = soften(query.trim());
  const shown = term
    ? notes.filter((note) => soften(`${note.title} ${note.body}`).includes(term))
    : notes;

  const openNew = () => {
    setEditing({ id: '', title: '', body: '', at: Date.now() });
    setTitle('');
    setBody('');
  };
  const openEdit = (note: Note) => {
    setEditing(note);
    setTitle(note.title);
    setBody(note.body);
  };
  const save = () => {
    if (!editing) return;
    const text = body.trim();
    if (!text) return;
    const cleanTitle = title.trim() || text.split('\n')[0].slice(0, 40);
    change((d) => {
      const exists = d.noteBook.some((note) => note.id === editing.id);
      const next = exists
        ? d.noteBook.map((note) => (note.id === editing.id ? { ...note, title: cleanTitle, body: text, at: Date.now() } : note))
        : [...d.noteBook, { id: id(), title: cleanTitle, body: text, at: Date.now() }].slice(-300);
      return { ...d, noteBook: next };
    });
    setEditing(null);
  };
  const remove = () => {
    if (!editing) return;
    change((d) => ({ ...d, noteBook: d.noteBook.filter((note) => note.id !== editing.id) }));
    setEditing(null);
  };

  if (editing) {
    return (
      <View style={styles.tool}>
        <Card>
          <Text variant="label">العنوان</Text>
          <TextInput
            testID="note-title"
            value={title}
            onChangeText={setTitle}
            placeholder="مثال: ملاحظات محاضرة التشريح"
            placeholderTextColor={colors.faint}
            maxLength={80}
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt }]}
          />
          <Text variant="label">الملاحظة</Text>
          <TextInput
            testID="note-body"
            value={body}
            onChangeText={setBody}
            placeholder="اكتبي اللي عايزة تفتكريه"
            placeholderTextColor={colors.faint}
            multiline
            maxLength={4000}
            style={[styles.input, styles.multiline, { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt }]}
          />
          <Button testID="note-save" label="احفظيها" onPress={save} />
          <View style={styles.row}>
            <Button label="إلغاء" tone="soft" onPress={() => setEditing(null)} style={{ flex: 1 }} />
            {editing.id ? <Button label="امسحي" tone="soft" onPress={remove} style={{ flex: 1 }} /> : null}
          </View>
        </Card>
        <Text variant="caption">الملاحظات على موبايلك، وبتدخل في النسخة الاحتياطية لو صدّرتيها.</Text>
      </View>
    );
  }

  return (
    <View style={styles.tool}>
      <View style={[styles.search, { borderColor: colors.border, backgroundColor: colors.cardAlt }]}>
        <Ionicons name="search-outline" size={16} color={colors.muted} />
        <TextInput
          testID="notebook-search"
          value={query}
          onChangeText={setQuery}
          placeholder="دوّري في دفترك"
          placeholderTextColor={colors.muted}
          maxLength={60}
          style={{ flex: 1, minWidth: 0, color: colors.text, fontSize: 14, textAlign: 'right', paddingVertical: 4 }}
        />
      </View>

      <Button testID="note-new" label="ملاحظة جديدة" onPress={openNew} />

      {shown.length === 0 ? (
        <Text variant="caption">{term ? 'مفيش حاجة بالكلمة دي.' : 'الدفتر لسه فاضي. أول سطر بيبدأ بضغطة.'}</Text>
      ) : (
        shown.map((note) => (
          <PressableScale
            key={note.id}
            testID={`note-${note.id}`}
            onPress={() => openEdit(note)}
            style={[styles.noteRow, { borderColor: colors.border, backgroundColor: colors.cardAlt }]}
          >
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Text numberOfLines={1} style={{ fontFamily: 'Amiri_700Bold', fontSize: 18, lineHeight: 26, color: colors.text }}>{note.title}</Text>
              <Text numberOfLines={2} style={{ fontSize: 13, color: colors.muted }}>{note.body}</Text>
              <Text variant="caption" style={{ fontSize: 11 }}>{when(note.at)}</Text>
            </View>
            <Ionicons name="chevron-back" size={15} color={colors.faint} />
          </PressableScale>
        ))
      )}

      <RoseDivider seed={2} />
      <Text variant="caption">{notes.length} ملاحظة في الدفتر. آخر ملاحظة كتبتيها: {notes[0] ? when(notes[0].at) : 'لسه مفيش'}.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tool: { gap: space.md },
  row: { flexDirection: 'row-reverse', gap: space.sm },
  input: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.sm, paddingHorizontal: space.md, paddingVertical: space.sm, fontSize: 14, textAlign: 'right', minHeight: 44 },
  multiline: { minHeight: 140, textAlignVertical: 'top' },
  search: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.sm, paddingHorizontal: space.sm, minHeight: 42 },
  noteRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md, padding: space.md },
});
