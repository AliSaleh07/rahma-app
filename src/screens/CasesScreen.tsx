import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { Button } from '../components/Button';
import { useTheme } from '../theme-context';
import { radius, space } from '../theme';
import type { CaseNote, DailyData } from '../daily';
import { ToolInput } from './DailyTools';

type Props = { daily: DailyData; change: (fn: (data: DailyData) => DailyData) => void };
const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const when = (at: number) => new Date(at).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });

// Photos live in the app's own folder so they survive a restart. If the copy
// fails for any reason the picked link is kept instead of losing the case.
async function keepPhoto(uri: string, name: string) {
  try {
    const folder = `${FileSystem.documentDirectory}cases/`;
    const info = await FileSystem.getInfoAsync(folder);
    if (!info.exists) await FileSystem.makeDirectoryAsync(folder, { intermediates: true });
    const safe = name.replace(/[^a-zA-Z0-9._-]/g, '-');
    const target = `${folder}${Date.now()}-${safe}`;
    await FileSystem.copyAsync({ from: uri, to: target });
    return target;
  } catch {
    return uri;
  }
}

// دفتر المحاضرات والعملي: a lecture or a lab session with photos and notes,
// kept on the phone so a first-year student can read it again later.
export function CasesTool({ daily, change }: Props) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);

  const cases = daily.cases;

  const pick = async () => {
    if (photos.length >= 6) return;
    setBusy(true);
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true, multiple: false });
      if (!picked.canceled && picked.assets?.[0]) {
        const asset = picked.assets[0];
        const kept = await keepPhoto(asset.uri, asset.name ?? 'photo.jpg');
        setPhotos((list) => [...list, kept].slice(0, 6));
      }
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    const name = title.trim();
    if (!name) return;
    const entry: CaseNote = { id: newId(), title: name, note: note.trim(), photos, at: Date.now() };
    change((d) => ({ ...d, cases: [entry, ...d.cases].slice(0, 100) }));
    setTitle('');
    setNote('');
    setPhotos([]);
    setOpen(false);
  };

  const remove = (id: string) => {
    change((d) => ({ ...d, cases: d.cases.filter((item) => item.id !== id) }));
    setViewing(null);
  };

  const current = cases.find((item) => item.id === viewing);

  return (
    <View style={styles.tool}>
      {open ? (
        <Card>
          <View style={styles.head}>
            <Text variant="title">محاضرة جديدة</Text>
            <Ionicons name="folder-open-outline" size={17} color={colors.accent} />
          </View>
          <ToolInput testID="case-title" label="اسم المحاضرة أو الحصة العملي" value={title} change={setTitle} limit={80} />
          <ToolInput testID="case-note" label="اللي قاله الدكتور، خطوات العملي، وأي سؤال محتاج مراجعة" value={note} change={setNote} limit={4000} multiline />
          {photos.length ? (
            <View style={styles.thumbs}>
              {photos.map((uri) => (
                <Image key={uri} source={{ uri }} style={[styles.thumb, { borderColor: colors.border }]} />
              ))}
            </View>
          ) : null}
          <Button testID="case-pick" label={photos.length ? `صور تانية (${photos.length}/6)` : 'ضيفي صورة'} tone="soft" onPress={pick} />
          <Button testID="case-save" label="احفظي المحاضرة" onPress={save} />
          <Button label="إلغاء" tone="soft" onPress={() => { setOpen(false); setPhotos([]); }} />
        </Card>
      ) : current ? (
        <Card>
          <View style={styles.head}>
            <Text variant="title">{current.title}</Text>
            <Text variant="caption">{when(current.at)}</Text>
          </View>
          {current.photos.map((uri) => (
            <Image key={uri} source={{ uri }} style={[styles.photo, { borderColor: colors.border }]} resizeMode="cover" />
          ))}
          {current.note ? <Text variant="body">{current.note}</Text> : null}
          <Button label="رجوع للدفتر" tone="soft" onPress={() => setViewing(null)} />
          <Button label="امسحي المحاضرة" tone="soft" onPress={() => remove(current.id)} />
        </Card>
      ) : (
        <Card>
          <View style={styles.head}>
            <Text variant="title">دفتر المحاضرات والعملي</Text>
            <Ionicons name="images-outline" size={17} color={colors.accent} />
          </View>
          {cases.length === 0 ? (
            <Text variant="caption">لسه مفيش محاضرات. أول محاضرة بتتكتب في دقيقة، ومعاها صور السبورة أو العملي لو حبيتي.</Text>
          ) : (
            cases.map((item) => (
              <View key={item.id} style={[styles.caseRow, { borderBottomColor: colors.border }]}>
                <Button testID={`case-open-${item.id}`} label="افتحي" tone="soft" onPress={() => setViewing(item.id)} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="body" style={{ fontSize: 14 }}>{item.title}</Text>
                  <Text variant="caption">{when(item.at)}{item.photos.length ? ` · ${item.photos.length} صورة` : ''}</Text>
                </View>
                {item.photos.length ? <Image source={{ uri: item.photos[0] }} style={[styles.mini, { borderColor: colors.border }]} /> : null}
              </View>
            ))
          )}
          <Button testID="case-new" label="محاضرة جديدة" onPress={() => setOpen(true)} />
        </Card>
      )}
      <Text variant="caption">المحاضرات وصورها على موبايلك بس. الصور بتتحفظ في مجلد التطبيق، والنسخة الاحتياطية بتحفظ الكلام مش الصور.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tool: { gap: space.md },
  head: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  thumbs: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: space.sm },
  thumb: { width: 64, height: 64, borderRadius: radius.sm, borderWidth: StyleSheet.hairlineWidth },
  photo: { width: '100%', height: 190, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth },
  mini: { width: 44, height: 44, borderRadius: radius.sm, borderWidth: StyleSheet.hairlineWidth },
  caseRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm, paddingVertical: space.sm, borderBottomWidth: StyleSheet.hairlineWidth },
});
