import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { useTheme } from '../theme-context';
import { space } from '../theme';
import { ToolInput } from './DailyTools';

const num = (value: string) => {
  const cleaned = value.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(',', '.').trim();
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const show = (value: number) => {
  const rounded = Math.round(value * 1000) / 1000;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace(/0+$/, '').replace(/\.$/, '');
};

// حاسبة الجرعات: a calculation aid for a nursing student. It shows every step
// with its unit so she can check the arithmetic herself.
export function DoseTool() {
  const { colors } = useTheme();
  const [weight, setWeight] = useState('');
  const [perKg, setPerKg] = useState('');
  const [concentration, setConcentration] = useState('');

  const result = useMemo(() => {
    const w = num(weight);
    const d = num(perKg);
    const c = num(concentration);
    if (w === null || d === null || c === null) return null;
    const total = w * d;
    return { w, d, c, total, volume: total / c };
  }, [weight, perKg, concentration]);

  const missing = [weight, perKg, concentration].filter((value) => !value.trim()).length;

  return (
    <View style={styles.tool}>
      <Card>
        <View style={styles.head}>
          <Text variant="title">من الوزن للجرعة</Text>
          <Ionicons name="calculator-outline" size={17} color={colors.accent} />
        </View>
        <Text variant="caption">اكتبي الوزن والجرعة لكل كيلو والتركيز، وأنا أوريكي الخطوات بالوحدات.</Text>
        <Text variant="caption">الوزن (كجم)</Text>
        <ToolInput testID="dose-weight" label="مثال 12" value={weight} change={setWeight} limit={6} />
        <Text variant="caption">الجرعة لكل كيلو (مجم/كجم)</Text>
        <ToolInput testID="dose-per-kg" label="مثال 5" value={perKg} change={setPerKg} limit={6} />
        <Text variant="caption">التركيز (مجم/مل)</Text>
        <ToolInput testID="dose-conc" label="مثال 20" value={concentration} change={setConcentration} limit={6} />
      </Card>

      <Card>
        {result ? (
          <>
            <View style={styles.step}>
              <Text variant="caption">الجرعة الكلية</Text>
              <Text style={[styles.line, { color: colors.text }]} testID="dose-total">
                {show(result.w)} كجم × {show(result.d)} مجم/كجم = {show(result.total)} مجم
              </Text>
            </View>
            <View style={styles.step}>
              <Text variant="caption">الحجم اللي تسحبيه</Text>
              <Text style={[styles.line, { color: colors.text }]} testID="dose-work">
                {show(result.total)} مجم ÷ {show(result.c)} مجم/مل = {show(result.volume)} مل
              </Text>
            </View>
            <View style={[styles.result, { backgroundColor: colors.accentSoft, borderColor: colors.border }]}>
              <Text variant="caption">النتيجة</Text>
              <Text testID="dose-result" style={styles.big}>{show(result.volume)} مل</Text>
              <Text variant="caption">يعني {show(result.total)} مجم من الدوا.</Text>
            </View>
          </>
        ) : (
          <Text variant="caption">
            {missing === 3 ? 'لسه محتاجة التلات خانات. ابدئي بالوزن.' : 'كمّلي الخانات الناقصة عشان الحساب يطلع.'}
          </Text>
        )}
      </Card>

      <Text variant="caption">
        دي حاسبة للتعليم والمراجعة بس، مش نصيحة طبية ولا بديل عن تعليمات الدكتور أو البروتوكول. راجعي الرقم دايماً مع المشرفة قبل أي دوا.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tool: { gap: space.md },
  head: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  step: { gap: 2 },
  line: { fontFamily: 'Amiri_700Bold', fontSize: 18, lineHeight: 32, textAlign: 'right' },
  result: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: space.md, alignItems: 'center', gap: 2 },
  big: { fontFamily: 'Amiri_700Bold', fontSize: 32, lineHeight: 46 },
});
