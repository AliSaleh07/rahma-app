import { recipientDisplay } from '../personalization';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { Button } from '../components/Button';
import { Ring } from '../components/Ring';
import { Reveal } from '../components/Reveal';
import { StreakStrip } from '../components/StreakStrip';
import { PressableScale } from '../components/PressableScale';
import { useToast } from '../components/Toast';
import { ios, radius, space } from '../theme';
import { useTheme } from '../theme-context';
import type { DailyData } from '../daily';
import { State } from '../storage';
import { GratitudeCard } from './Extras';
import { GardenCard } from './Garden';
import { RoseDivider } from '../components/Rose';
import { adhkarEvening, adhkarMorning, comfort, knowledge, poetry, wisdom } from '../data/content';
import { bump } from '../perf';

export type ToolKey = 'tasbeeh' | 'khatma' | 'names' | 'flash' | 'study' | 'vitamins' | 'breath' | 'exams' | 'summary' | 'garden' | 'notes' | 'glossary' | 'stats' | 'dose' | 'cases' | 'contact';

type Props = { state: State; update: (patch: Partial<State>) => void; changeDaily: (fn: (data: DailyData) => DailyData) => void; onOpenTool: (tool: ToolKey) => void };

function greeting(hour: number, name = '') {
  const base = hour < 12 ? 'صباح الخير' : hour < 18 ? 'نهارك سعيد' : 'مساء الخير';
  return name ? `${base} يا ${name}` : base;
}

function todayLabel() {
  return new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
}

const stripBrackets = (value: string) => value.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, '').trim();

function HomeScreenView({ state, update, changeDaily, onOpenTool }: Props) {
  bump('Home');
  const { colors } = useTheme();
  const toast = useToast();
  const [tipIndex, setTipIndex] = useState(0);
  const hour = new Date().getHours();
  const displayName = recipientDisplay(state.recipientName, state.recipientNickname);
  const dateLine = useMemo(() => todayLabel(), []);


  const adhkarDone =
    adhkarMorning.filter((item) => state.adhkar['m:' + item.label]).length +
    adhkarEvening.filter((item) => state.adhkar['e:' + item.label]).length;
  const adhkarTotal = adhkarMorning.length + adhkarEvening.length;

  const tips = useMemo(
    () => [
      ...wisdom.map((text) => ({ kind: 'حكمة اليوم', text })),
      ...poetry.map((text) => ({ kind: 'مختارات الشعر', text })),
      ...knowledge.filter((_, i) => i === 0 || i === 5).map((text) => ({ kind: 'معلومة تمريضية', text })),
      ...comfort.map((text) => ({ kind: 'جرعة حنان', text })),
    ],
    []
  );
  const tip = tips[tipIndex % Math.max(tips.length, 1)];

  const setWater = useCallback((value: number) => update({ water: value }), [update]);

  return (
    <Screen
      title={greeting(hour, displayName)}
      subtitle={dateLine}
      heroSlot={
        <HeroRow water={state.water} waterTarget={state.waterTarget} adhkarDone={adhkarDone} adhkarTotal={adhkarTotal} wird={state.wird} />
      }
    >
      <Reveal index={0}>
        <GardenCard state={state} onOpen={() => onOpenTool('garden')} />
      </Reveal>

      <Reveal index={1}>
        <WaterCard water={state.water} target={state.waterTarget} onSet={setWater} />
      </Reveal>

      <Reveal index={2}>
        <Card>
          <View style={styles.cardHead}>
            <Text variant="title">الورد اليومي</Text>
            <Ionicons name="leaf-outline" size={18} color={colors.accent} />
          </View>
          <Button
            label={state.wird ? 'خلصتيه النهاردة ✓' : 'علّمي الورد'}
            tone={state.wird ? 'soft' : 'solid'}
            onPress={() => {
              update({ wird: !state.wird });
              if (!state.wird) toast.show('الورد اتعلّم، ويومك بقى أحلى والله.');
            }}
            testID="wird-button"
          />
        </Card>
      </Reveal>

      <Reveal index={3}>
        <Card>
          <View style={styles.cardHead}>
            <Text variant="title">تذكرة اليوم</Text>
            <Text variant="label">{tip.kind}</Text>
          </View>
          <Text style={{ fontFamily: 'Amiri_400Regular', fontSize: 17, lineHeight: 36 }}>{stripBrackets(tip.text)}</Text>
          <Button label="كمان واحدة" tone="soft" onPress={() => setTipIndex((index) => index + 1)} testID="tip-next" />
        </Card>
      </Reveal>

      <Reveal index={4}>
        <GratitudeCard daily={state.daily} change={changeDaily} />
      </Reveal>

      <RoseDivider seed={0} />

      <Reveal index={5}>
        <ToolsCard
          tasbeeh={state.tasbeeh}
          khatma={state.khatma}
          nameIndex={state.nameIndex}
          notes={state.daily.noteBook.length}
          cases={state.daily.cases.length}
          exams={state.daily.exams.length}
          onOpenTool={onOpenTool}
        />
      </Reveal>

      <Reveal index={6}>
        <Card>
          <View style={styles.cardHead}>
            <Text variant="title">آخر ٧ أيام</Text>
            <Ionicons name="flower-outline" size={17} color={colors.accent} />
          </View>
          <StreakStrip state={state} />
        </Card>
      </Reveal>
    </Screen>
  );
}

// Each card a tap can change is its own component, so tapping a cup of water
// redraws the cups and nothing else on the screen.
const HeroRow = React.memo(function HeroRow({ water, waterTarget, adhkarDone, adhkarTotal, wird }: {
  water: number;
  waterTarget: number;
  adhkarDone: number;
  adhkarTotal: number;
  wird: boolean;
}) {
  return (
    <View style={styles.heroRow}>
      <Ring value={water} total={waterTarget} label="مية" testID="summary-water" />
      <View style={styles.heroStats}>
        <Stat icon="sparkles-outline" value={`${adhkarDone}/${adhkarTotal}`} label="أذكار الصبح والمساء" />
        <Stat icon="checkmark-circle-outline" value={wird ? 'تم' : 'لسه'} label="الورد اليومي" testID="summary-wird" />
      </View>
    </View>
  );
});

const WaterCard = React.memo(function WaterCard({ water, target, onSet }: { water: number; target: number; onSet: (value: number) => void }) {
  const { colors } = useTheme();
  return (
    <Card>
      <View style={styles.cardHead}>
        <Text variant="title">المية</Text>
        <Text variant="caption">{water} من {target} كوبايات</Text>
      </View>
      <View style={styles.cupsRow}>
        {Array.from({ length: target }, (_, i) => i + 1).map((n) => {
          const filled = n <= water;
          return (
            <PressableScale
              key={n}
              testID={`cup-${n}`}
              haptic
              onPress={() => onSet(water === n ? n - 1 : n)}
              style={[
                styles.cup,
                {
                  borderColor: filled ? colors.accent : colors.border,
                  backgroundColor: filled ? colors.accent : colors.cardAlt,
                },
              ]}
            >
              <Ionicons name="water-outline" size={15} color={filled ? colors.onAccent : colors.faint} />
            </PressableScale>
          );
        })}
      </View>
      <Text variant="caption">دوسي على كل كوباية شربتيها.</Text>
    </Card>
  );
});

const ToolsCard = React.memo(function ToolsCard({ tasbeeh, khatma, nameIndex, notes, cases, exams, onOpenTool }: {
  tasbeeh: number;
  khatma: number;
  nameIndex: number;
  notes: number;
  cases: number;
  exams: number;
  onOpenTool: (tool: ToolKey) => void;
}) {
  const { colors } = useTheme();
  // One inset list instead of a tile grid: every row leads somewhere, so every
  // row gets an iOS disclosure chevron and a value on the trailing edge.
  const rows: { key: ToolKey; icon: keyof typeof Ionicons.glyphMap; label: string; hint: string }[] = [
    { key: 'tasbeeh', icon: 'ellipse-outline', label: 'المسبحة', hint: `${tasbeeh}` },
    { key: 'khatma', icon: 'book-outline', label: 'ختمتي', hint: `${khatma}/604` },
    { key: 'names', icon: 'sparkles-outline', label: 'من أسماء الله', hint: `${nameIndex + 1}/12` },
    { key: 'flash', icon: 'albums-outline', label: 'فلاش كاردز', hint: 'راجعي بسرعة' },
    { key: 'study', icon: 'timer-outline', label: 'وقت المذاكرة', hint: '٢٥ دقيقة' },
    { key: 'vitamins', icon: 'checkmark-circle-outline', label: 'الفيتامينات', hint: 'سجّلي حبة' },
    { key: 'breath', icon: 'heart-circle-outline', label: 'تنفس', hint: '٣ دقايق' },
    { key: 'exams', icon: 'calendar-outline', label: 'الامتحانات', hint: `${exams}` },
    { key: 'summary', icon: 'stats-chart-outline', label: 'ملخص الأسبوع', hint: 'آخر ٧ أيام' },
    { key: 'notes', icon: 'document-text-outline', label: 'دفتر ملاحظات', hint: `${notes}` },
    { key: 'glossary', icon: 'library-outline', label: 'مصطلحات', hint: 'أساسيات أولى' },
    { key: 'stats', icon: 'pie-chart-outline', label: 'إحصائياتي', hint: 'من الأول' },
    { key: 'dose', icon: 'calculator-outline', label: 'حاسبة الجرعات', hint: 'بالخطوات' },
    { key: 'cases', icon: 'images-outline', label: 'المحاضرات والعملي', hint: `${cases}` },
    { key: 'contact', icon: 'chatbubble-ellipses-outline', label: 'كلمني', hint: 'أنا هنا' },
  ];
  return (
    <Card style={{ paddingVertical: 0, paddingHorizontal: 0, gap: 0 }}>
      <View style={[styles.cardHead, { paddingHorizontal: space.md + 2, paddingTop: space.md, paddingBottom: space.sm }]}>
        <Text variant="title">أدواتك</Text>
        <Ionicons name="apps-outline" size={17} color={colors.accent} />
      </View>
      {rows.map((row, index) => (
        <PressableScale
          key={row.key}
          testID={`tool-${row.key}`}
          haptic
          onPress={() => onOpenTool(row.key)}
          style={[
            styles.toolRow,
            index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.hairline },
          ]}
        >
          <View style={[styles.toolIcon, { backgroundColor: colors.accentSoft }]}>
            <Ionicons name={row.icon} size={16} color={colors.accent} />
          </View>
          <Text numberOfLines={1} style={{ flex: 1, fontSize: 15, color: colors.text }}>{row.label}</Text>
          <Text numberOfLines={1} variant="caption" style={{ color: colors.muted }}>{row.hint}</Text>
          <Ionicons name="chevron-back" size={15} color={colors.faint} />
        </PressableScale>
      ))}
    </Card>
  );
});

function Stat({ icon, value, label, testID }: { icon: keyof typeof Ionicons.glyphMap; value: string; label: string; testID?: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Ionicons name={icon} size={15} color={colors.accent} />
      <View style={{ flex: 1 }}>
        <Text testID={testID} style={{ fontFamily: 'Amiri_700Bold', fontSize: 18, color: colors.text }}>{value}</Text>
        <Text variant="caption" style={{ fontSize: 11 }}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heroRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xs },
  heroStats: { flex: 1, gap: space.sm, marginRight: space.md },
  stat: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm, borderWidth: StyleSheet.hairlineWidth, borderRadius: ios.controlRadius, paddingVertical: space.sm, paddingHorizontal: space.md },
  cardHead: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  cupsRow: { flexDirection: 'row-reverse', justifyContent: 'space-between', marginVertical: space.xs },
  cup: { width: 34, height: 40, borderRadius: ios.controlRadius, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  toolRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm, minHeight: ios.rowMin, paddingHorizontal: space.md + 2, paddingVertical: space.sm },
  toolIcon: { width: 29, height: 29, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});

export const HomeScreen = React.memo(HomeScreenView);
