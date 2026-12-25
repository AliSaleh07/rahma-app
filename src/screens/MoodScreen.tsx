import React, { useState } from 'react';
import type { DailyData } from '../daily';
import { Button } from '../components/Button';
import { ToolInput } from './DailyTools';
import { StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { SearchField } from '../components/SearchField';
import { Text } from '../components/Text';
import { Sparkline } from '../components/Sparkline';
import { RoseDivider } from '../components/Rose';
import { PressableScale } from '../components/PressableScale';
import { radius, space } from '../theme';
import { useTheme } from '../theme-context';
import { State, today } from '../storage';
import { duas, encouragement } from '../data/content';
import { bump } from '../perf';

type Props = { state: State; update: (patch: Partial<State>) => void; changeDaily: (fn: (data: DailyData) => DailyData) => void };

const MOODS: { label: string; icon: keyof typeof Ionicons.glyphMap; value: number }[] = [
  { label: 'مرتاحة', icon: 'happy-outline', value: 5 },
  { label: 'حلو', icon: 'sunny-outline', value: 4 },
  { label: 'عادي', icon: 'remove-outline', value: 3 },
  { label: 'تعبانة', icon: 'battery-half-outline', value: 2 },
  { label: 'مضغوطة', icon: 'cloud-outline', value: 1 },
];

function replyFor(mood: string) {
  if (mood === 'تعبانة') return 'ريحي شوية، إنتِ بتدّي كتير وتستاهلي تاخدي.';
  if (mood === 'مضغوطة') return 'خدي نفس عميق.. إنتِ بتعملي أكتر مما تتخيلي.';
  if (mood === 'مرتاحة') return 'فرحتك بتفرّح القلب، يا رب دايماً أيامك سكينة.';
  if (mood === 'حلو') return 'الله على الحلاوة، خدي لحظة وافتخري بنفسك.';
  return encouragement[Math.floor(Math.random() * Math.max(encouragement.length, 1))] ?? 'إنتِ أقوى مما بتتخيلي.';
}

function MoodScreenView({ state, update, changeDaily }: Props) {
  bump('Mood');
  const { colors } = useTheme();
  const history = [...state.moodHistory].reverse();
  const series = history.slice(-7).map((entry) => MOODS.find((m) => m.label === entry.mood)?.value ?? 3);
  const current = MOODS.find((m) => m.label === state.mood);

  function pick(mood: string) {
    update({ mood, moodHistory: [{ mood, at: Date.now() }, ...state.moodHistory].slice(0, 40) });
  }

  return (
    <Screen
      title="مزاجك"
      subtitle="قولي لي إزاي حسّاك النهاردة؟"
      heroSlot={
        <View style={styles.heroRow}>
          <View style={styles.heroText}>
            <Text style={{ fontFamily: 'Amiri_700Bold', fontSize: 22, color: colors.text }}>
              {state.mood || 'لسه مسجلتيش'}
            </Text>
            <Text variant="caption">آخر {Math.max(series.length, 0)} تسجيلات</Text>
          </View>
          {series.length > 1 ? <Sparkline values={series} width={104} height={40} /> : <Ionicons name="heart-outline" size={26} color={colors.accent} />}
        </View>
      }
    >
      <Card>
        <Text variant="label">اختاري اللي جواكي</Text>
        <View style={styles.chips}>
          {MOODS.map((mood) => {
            const active = state.mood === mood.label;
            return (
              <PressableScale
                key={mood.label}
                testID={`mood-${mood.label}`}
                haptic
                onPress={() => pick(mood.label)}
                style={[
                  styles.chip,
                  {
                    borderColor: active ? colors.accent : colors.border,
                    backgroundColor: active ? colors.accent : colors.cardAlt,
                  },
                ]}
              >
                <Ionicons name={mood.icon} size={16} color={active ? colors.onAccent : colors.muted} />
                <Text style={{ fontSize: 13, color: active ? colors.onAccent : colors.text }}>{mood.label}</Text>
              </PressableScale>
            );
          })}
        </View>
      </Card>

      {state.moodHistory.length ? <MoodWhy state={state} update={update} /> : null}

      <MoodNote notes={state.daily.notes} change={changeDaily} />

      {current ? (
        <Card>
          <View style={styles.replyHead}>
            <Ionicons name="chatbubble-ellipses-outline" size={16} color={colors.accent} />
            <Text variant="label">ردّي عليكِ</Text>
          </View>
          <Text style={{ fontFamily: 'Amiri_400Regular', fontSize: 17, lineHeight: 34 }}>{replyFor(state.mood)}</Text>
        </Card>
      ) : null}

      <Card>
        <View style={styles.replyHead}>
          <Ionicons name="sparkles-outline" size={16} color={colors.accent} />
          <Text variant="label">دعاء صغير</Text>
        </View>
        {duas.slice(0, 2).map((dua) => (
          <Text key={dua} style={{ fontFamily: 'Amiri_400Regular', fontSize: 16, lineHeight: 32 }}>{dua}</Text>
        ))}
      </Card>

      <RoseDivider seed={4} />

      {state.moodHistory.length > 0 ? (
        <Card>
          <Text variant="label">آخر تسجيلاتك</Text>
          {state.moodHistory.slice(0, 6).map((entry) => (
            <View key={entry.at} style={[styles.historyRow, { borderBottomColor: colors.border }]}>
              <Text variant="body" style={{ fontSize: 13.5 }}>{entry.mood}</Text>
              <View style={{ flex: 1, minWidth: 0, alignItems: 'flex-start', gap: 2 }}>
                <Text variant="caption" style={{ fontSize: 11.5 }}>
                  {new Date(entry.at).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })} ·{' '}
                  {new Date(entry.at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                </Text>
                {entry.note ? <Text style={{ fontSize: 12.5, color: colors.muted }}>{entry.note}</Text> : null}
              </View>
            </View>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

// Arabic search that ignores the little marks and the alef/ya/ta spellings.
const soften = (value: string) =>
  value
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase();

// A line about why the mood was what it was, kept with that check-in.
function MoodWhy({ state, update }: { state: State; update: Props['update'] }) {
  const { colors } = useTheme();
  const latest = state.moodHistory[0];
  const [draft, setDraft] = useState(latest?.note ?? '');
  const [open, setOpen] = useState(false);

  return <Card>
    <View style={styles.replyHead}>
      <Ionicons name="create-outline" size={16} color={colors.accent} />
      <Text variant="label">إيه اللي عمل المزاج ده يا ترى؟</Text>
    </View>
    {open ? <>
      <ToolInput testID="mood-why" label="سطر صغير، لو حبيتي" value={draft} change={setDraft} limit={160} />
      <Button testID="mood-why-save" label="احفظي" onPress={() => {
        const note = draft.trim();
        update({ moodHistory: state.moodHistory.map((entry, index) => (index === 0 ? { ...entry, ...(note ? { note } : {}) } : entry)) });
        setOpen(false);
      }} />
      <Button label="إلغاء" tone="soft" onPress={() => setOpen(false)} />
    </> : <>
      <Text variant="caption">{latest?.note ?? 'لسه مفيش سطر على آخر تسجيل.'}</Text>
      <Button testID="mood-why-open" label={latest?.note ? 'عدّلي السطر' : 'اكتبي سطر'} tone="soft" onPress={() => { setDraft(latest?.note ?? ''); setOpen(true); }} />
    </>}
  </Card>;
}

function MoodNote({ notes, change }: { notes: DailyData['notes']; change: Props['changeDaily'] }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const day = today();
  const others = Object.entries(notes).filter(([date]) => date !== day).sort(([a], [b]) => b.localeCompare(a));
  const term = soften(query.trim());
  const found = term ? others.filter(([, note]) => soften(note).includes(term)) : [];
  const shown = term ? found : others.slice(0, 3);

  return <Card>
    <Text variant="title">سطر من يومك</Text>
    <Text variant="caption">اكتبي لنفسك بس. الملاحظات على موبايلك، وبتدخل في النسخة الاحتياطية لو صدّرتيها.</Text>
    {open ? <>
      <ToolInput testID="mood-note" label="إيه اللي حابة تفتكريه؟" value={draft} change={setDraft} limit={500} multiline />
      <Button testID="mood-note-save" label="احفظي" onPress={() => {
        change(d => { const next = { ...d.notes }; if (draft.trim()) next[day] = draft.trim(); else delete next[day]; return { ...d, notes: next }; });
        setOpen(false);
      }} />
      <Button label="إلغاء" tone="soft" onPress={() => setOpen(false)} />
    </> : <>
      {notes[day] ? <Text testID="mood-note-saved">{notes[day]}</Text> : null}
      <Button testID="mood-note-open" label={notes[day] ? 'عدّلي سطر النهاردة' : 'اكتبي سطر'} tone="soft" onPress={() => { setDraft(notes[day] ?? ''); setOpen(true); }} />
    </>}

    {others.length ? <>
      <SearchField
        testID="notes-search"
        clearTestID="notes-search-clear"
        value={query}
        onChangeText={setQuery}
        placeholder="دوّري في ملاحظاتك"
        maxLength={60}
      />

      {term ? <Text variant="caption" testID="notes-search-count">{found.length ? `لقيت ${found.length} ملاحظة` : `مفيش ملاحظة فيها «${query.trim()}».`}</Text> : null}
      {shown.map(([date, note]) => (
        <View key={date} style={[styles.historyRow, { borderBottomColor: colors.border }]}>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text variant="caption" style={{ fontSize: 11.5 }}>{new Date(`${date}T00:00:00`).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' })}</Text>
            <Text style={{ fontSize: 14 }}>{note}</Text>
          </View>
        </View>
      ))}
      {!term && others.length > 3 ? <Text variant="caption">فيه {others.length - 3} ملاحظة أقدم. دوّري بكلمة.</Text> : null}
    </> : null}
  </Card>;
}

const styles = StyleSheet.create({
  heroRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xs },
  heroText: { gap: 0 },
  chips: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs },
  chip: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, paddingVertical: space.sm, paddingHorizontal: space.md, borderRadius: radius.pill, borderWidth: 1 },
  replyHead: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm },
  historyRow: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
});

export const MoodScreen = React.memo(MoodScreenView);
