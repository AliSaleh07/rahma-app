import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { Button } from '../components/Button';
import { PressableScale } from '../components/PressableScale';
import { StreakStrip } from '../components/StreakStrip';
import { useTheme } from '../theme-context';
import { radius, space } from '../theme';
import type { DailyData, Exam } from '../daily';
import { today, type State } from '../storage';
import { ToolInput } from './DailyTools';

type Props = { daily: DailyData; change: (fn: (data: DailyData) => DailyData) => void };
const row = { flexDirection: 'row-reverse', flexWrap: 'wrap', alignItems: 'center', gap: space.sm } as const;
const id = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const CYCLE = 12_000;
const PHASE: Record<'in' | 'hold' | 'out', string> = { in: 'شهيق', hold: 'احبسي شوية', out: 'زفير' };

// تنفس: a slow circle that grows and shrinks. Four in, two held, six out.
export function BreathTool({ daily, change }: Props) {
  const { colors } = useTheme();
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<'in' | 'hold' | 'out'>('in');
  const [done, setDone] = useState(0);
  const scale = useRef(new Animated.Value(0.74)).current;
  const day = today();

  useEffect(() => {
    if (!running) {
      scale.stopAnimation();
      scale.setValue(0.74);
      setPhase('in');
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.16, duration: 4000, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.delay(2000),
        Animated.timing(scale, { toValue: 0.74, duration: 6000, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();

    const started = Date.now();
    let cycles = 0;
    const tick = setInterval(() => {
      const elapsed = Date.now() - started;
      const at = elapsed % CYCLE;
      setPhase(at < 4000 ? 'in' : at < 6000 ? 'hold' : 'out');
      const finished = Math.floor(elapsed / CYCLE);
      if (finished > cycles) {
        cycles = finished;
        setDone(finished);
        change((d) => ({ ...d, breathByDay: { ...d.breathByDay, [day]: (d.breathByDay[day] ?? 0) + 1 } }));
      }
    }, 200);

    return () => {
      clearInterval(tick);
      loop.stop();
    };
  }, [running, scale, change, day]);

  return (
    <View style={styles.tool}>
      <View style={styles.breathWrap}>
        <Animated.View
          style={[
            styles.breathCircle,
            { borderColor: colors.accent, backgroundColor: colors.accentSoft, transform: [{ scale }] },
          ]}
        />
        <View style={styles.breathLabel}>
          <Text style={{ fontFamily: 'Amiri_700Bold', fontSize: 24, lineHeight: 34, color: colors.accentInk, textAlign: 'center' }}>
            {running ? PHASE[phase] : 'جاهزة يا قمر؟'}
          </Text>
          <Text variant="caption">{running ? `نفس ${done + 1}` : 'دوسي وابدأي'}</Text>
        </View>
      </View>

      <Button
        testID="breath-toggle"
        label={running ? 'وقفي' : 'ابدأي'}
        tone={running ? 'soft' : 'solid'}
        onPress={() => {
          if (running) setRunning(false);
          else {
            setDone(0);
            setRunning(true);
          }
        }}
      />
      <Text variant="caption" style={{ textAlign: 'center' }}>
        شهيق ٤ · حبسة ٢ · زفير ٦. خمس أنفاس وترجعي زي الفل.
      </Text>
      <View style={[styles.strip, { borderColor: colors.border, backgroundColor: colors.cardAlt }]}>
        <Ionicons name="heart-circle-outline" size={16} color={colors.accent} />
        <Text variant="caption">أنفاس النهاردة: {daily.breathByDay[day] ?? 0}</Text>
      </View>
    </View>
  );
}

// الامتحانات: a short list with the days left, kept on the phone.
export function ExamsTool({ daily, change }: Props) {
  const { colors } = useTheme();
  const [label, setLabel] = useState('');
  const [date, setDate] = useState('');
  const exams = useMemo(() => [...daily.exams].sort((a, b) => a.date.localeCompare(b.date)), [daily.exams]);
  const todayKey = today();

  const daysLeft = (value: string) => {
    const target = new Date(`${value}T00:00:00`).getTime();
    const now = new Date(`${todayKey}T00:00:00`).getTime();
    return Math.round((target - now) / 86_400_000);
  };
  const quick = (days: number) => {
    const d = new Date(`${todayKey}T00:00:00`);
    d.setDate(d.getDate() + days);
    setDate(today(d));
  };
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(new Date(`${date}T00:00:00`).getTime());

  return (
    <View style={styles.tool}>
      {exams.length ? exams.map((exam) => {
        const left = daysLeft(exam.date);
        return (
          <View key={exam.id} style={[styles.examRow, { borderColor: colors.border, backgroundColor: colors.cardAlt }]}>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text style={{ fontFamily: 'Amiri_700Bold', fontSize: 19, lineHeight: 28, color: colors.text }}>{exam.label}</Text>
              <Text variant="caption">{new Date(`${exam.date}T00:00:00`).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
            </View>
            <Text style={{ fontFamily: 'Amiri_700Bold', fontSize: 17, color: left <= 3 ? colors.accentInk : colors.muted, textAlign: 'center' }}>
              {left > 0 ? `${left} يوم` : left === 0 ? 'النهاردة' : 'عدّى'}
            </Text>
            <PressableScale
              testID={`exam-del-${exam.id}`}
              onPress={() => change((d) => ({ ...d, exams: d.exams.filter((item) => item.id !== exam.id) }))}
              style={[styles.small, { borderColor: colors.border }]}
            >
              <Ionicons name="trash-outline" size={14} color={colors.muted} />
            </PressableScale>
          </View>
        );
      }) : <Text variant="caption">لسه مفيش امتحانات. اكتبي أول واحد وأنا هعدّ الأيام معاكي.</Text>}

      <Card>
        <ToolInput testID="exam-label" label="اسم الامتحان" value={label} change={setLabel} limit={60} />
        <ToolInput testID="exam-date" label="التاريخ · سنة-شهر-يوم" value={date} change={setDate} limit={10} />
        <View style={row}>
          <Button label="بعد أسبوع" tone="soft" onPress={() => quick(7)} style={{ flex: 1 }} />
          <Button label="بعد شهر" tone="soft" onPress={() => quick(30)} style={{ flex: 1 }} />
        </View>
        <Button
          testID="exam-add"
          label="احفظيه"
          onPress={() => {
            if (!label.trim() || !valid || daily.exams.length >= 20) return;
            const exam: Exam = { id: id(), label: label.trim(), date };
            change((d) => ({ ...d, exams: [...d.exams, exam] }));
            setLabel('');
            setDate('');
          }}
        />
        {date && !valid ? <Text variant="caption">اكتبي التاريخ كده: سنة-شهر-يوم، مثال 2027-01-15</Text> : null}
        {daily.exams.length >= 20 ? <Text variant="caption">٢٠ امتحان كفاية علينا بقى.</Text> : null}
      </Card>
    </View>
  );
}

// ملخص الأسبوع: what the last seven days actually hold.
export function WeeklySummary({ state }: { state: State }) {
  const { colors } = useTheme();
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return today(d);
  }), []);
  const within = (key: string) => days.includes(key);

  const full = days.filter((d) => state.days[d]).length;
  const focus = days.reduce((sum, d) => sum + (state.daily.focusByDay[d] ?? 0), 0);
  const breaths = days.reduce((sum, d) => sum + (state.daily.breathByDay[d] ?? 0), 0);
  const notes = Object.keys(state.daily.notes).filter(within).length;
  const gratitude = Object.keys(state.daily.gratitude).filter(within).length;
  const vitamins = state.daily.vitamins.reduce((sum, v) => sum + v.checked.filter(within).length, 0);
  const moods = state.moodHistory.filter((entry) => days.includes(today(new Date(entry.at))));
  const topMood = moods.length
    ? Object.entries(moods.reduce<Record<string, number>>((acc, entry) => ({ ...acc, [entry.mood]: (acc[entry.mood] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1])[0][0]
    : '—';
  const nextExam = [...state.daily.exams].filter((e) => e.date >= today()).sort((a, b) => a.date.localeCompare(b.date))[0];

  const rows: { label: string; value: string }[] = [
    { label: 'أيام كاملة', value: `${full} من 7` },
    { label: 'جلسات تركيز', value: `${focus}` },
    { label: 'أنفاس هادية', value: `${breaths}` },
    { label: 'ملاحظات مكتوبة', value: `${notes}` },
    { label: 'سطور امتنان', value: `${gratitude}` },
    { label: 'فيتامينات', value: `${vitamins}` },
    { label: 'مزاجك الغالب', value: topMood },
    { label: 'أقرب امتحان', value: nextExam ? `${nextExam.label} · ${new Date(`${nextExam.date}T00:00:00`).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' })}` : '—' },
  ];

  return (
    <View style={styles.tool}>
      <Card>
        <StreakStrip state={state} />
        <Text variant="caption">اليوم الكامل = مية وورد وأذكار كاملة، كله مع بعض.</Text>
      </Card>
      <Card>
        {rows.map((item) => (
          <View key={item.label} style={[styles.sumRow, { borderBottomColor: colors.border }]}>
            <Text variant="body" style={{ fontSize: 14 }}>{item.label}</Text>
            <Text style={{ fontFamily: 'Amiri_700Bold', fontSize: 17, color: colors.text }}>{item.value}</Text>
          </View>
        ))}
      </Card>
      <Text variant="caption">
        {full >= 5 ? 'أسبوع حلو والله، إنتِ ماشية زي ما بحب.' : 'أسبوع عادي وده كفاية علينا. الجاي أحلى.'}
      </Text>
    </View>
  );
}

// سطر امتنان: one line a day, on the home screen.
export function GratitudeCard({ daily, change }: Props) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const day = today();
  const line = daily.gratitude[day];

  return (
    <Card>
      <View style={styles.head}>
        <Text variant="title">سطر امتنان</Text>
        <Ionicons name="sunny-outline" size={17} color={colors.accent} />
      </View>
      {open ? (
        <>
          <ToolInput testID="gratitude-input" label="حاجة واحدة حسّيتي إنها نعمة النهاردة" value={draft} change={setDraft} limit={160} />
          <Button
            testID="gratitude-save"
            label="احفظي"
            onPress={() => {
              const text = draft.trim();
              change((d) => {
                const next = { ...d.gratitude };
                if (text) next[day] = text;
                else delete next[day];
                return { ...d, gratitude: next };
              });
              setOpen(false);
            }}
          />
          <Button label="إلغاء" tone="soft" onPress={() => setOpen(false)} />
        </>
      ) : (
        <>
          <Text testID="gratitude-line" style={{ fontFamily: 'Amiri_400Regular', fontSize: 17, lineHeight: 34 }}>
            {line ?? 'لسه مفيش سطر النهاردة يا قمر.'}
          </Text>
          <Button
            testID="gratitude-open"
            label={line ? 'عدّلي سطر النهاردة' : 'اكتبي سطر صغير'}
            tone="soft"
            onPress={() => {
              setDraft(line ?? '');
              setOpen(true);
            }}
          />
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  tool: { gap: space.md },
  head: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  breathWrap: { height: 240, alignItems: 'center', justifyContent: 'center' },
  breathCircle: { position: 'absolute', width: 200, height: 200, borderRadius: 100, borderWidth: 1.5 },
  breathLabel: { alignItems: 'center', gap: 2 },
  strip: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.sm, paddingVertical: space.sm, paddingHorizontal: space.md },
  examRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md, padding: space.md },
  small: { width: 30, height: 30, borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  sumRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
});
