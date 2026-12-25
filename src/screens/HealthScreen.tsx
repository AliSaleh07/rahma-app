import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { Rose } from '../components/Rose';
import { Text } from '../components/Text';
import { Button } from '../components/Button';
import { Sparkline } from '../components/Sparkline';
import { EmptyState } from '../components/EmptyState';
import { fonts, ios, radius, space } from '../theme';
import { useTheme } from '../theme-context';
import { State } from '../storage';
import { knowledge, nursingTips } from '../data/content';
import { bump } from '../perf';

type Props = { state: State; update: (patch: Partial<State>) => void };

function HealthScreenView({ state, update }: Props) {
  bump('Health');
  const { colors } = useTheme();
  const [value, setValue] = useState('');

  const numbers = [...state.readings].reverse().map((reading) => Number(reading.value)).filter((n) => !Number.isNaN(n));
  const latest = state.readings[0];

  function addReading() {
    const clean = value.trim();
    if (!clean) return;
    update({ readings: [{ value: clean, at: Date.now() }, ...state.readings].slice(0, 60) });
    setValue('');
  }

  return (
    <Screen
      title="صحتك"
      subtitle="الهيموجلوبين ونصايح تمريض"
      heroSlot={
        <View style={styles.heroRow}>
          <View style={styles.heroText}>
            <Text style={{ fontFamily: 'Amiri_700Bold', fontSize: 24, color: colors.text }}>
              {latest ? latest.value : '—'}
            </Text>
            <Text variant="caption">{latest ? 'آخر قراءة محفوظة' : 'لسه مفيش قراءات'}</Text>
          </View>
          {numbers.length > 1 ? <Sparkline values={numbers.slice(-8)} width={104} height={40} /> : <Ionicons name="pulse-outline" size={26} color={colors.accent} />}
        </View>
      }
    >
      <Card>
        <View style={styles.cardHead}>
          <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 6 }}>
            <Text variant="title">قراءة جديدة</Text>
            <Rose size={12} faded />
          </View>
          <Ionicons name="water-outline" size={17} color={colors.accent} />
        </View>
        <View style={styles.row}>
          <TextInput
            value={value}
            onChangeText={setValue}
            keyboardType="decimal-pad"
            onSubmitEditing={addReading}
            placeholder="مثال 12.5"
            placeholderTextColor={colors.faint}
            testID="hb-input"
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt, fontFamily: fonts.body }]}
          />
          <Button label="حفظ" onPress={addReading} testID="hb-save" />
        </View>
        {state.readings.length === 0 ? (
          <EmptyState kind="heart" message="لسه مفيش قراءات محفوظة" hint="سجّلي أول قراءة فوق وهتظهر هنا بالتاريخ" />
        ) : (
          state.readings.slice(0, 8).map((reading) => (
            <View key={reading.at} testID="reading-row" style={[styles.readingRow, { borderBottomColor: colors.border }]}>
              <Text style={{ fontFamily: fonts.display, fontSize: 19, color: colors.accent }}>{reading.value}</Text>
              <Text variant="caption" style={{ fontSize: 11.5 }}>
                {new Date(reading.at).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })}
              </Text>
            </View>
          ))
        )}
      </Card>

      <Card>
        <View style={styles.cardHead}>
          <Text variant="title">نصيحة تمريض</Text>
          <Ionicons name="medkit-outline" size={17} color={colors.accent} />
        </View>
        {nursingTips.slice(0, 3).map((tip) => (
          <Text key={tip} variant="body" style={{ fontSize: 13.5, lineHeight: 25 }}>{tip}</Text>
        ))}
      </Card>

      <Card>
        <View style={styles.cardHead}>
          <Text variant="title">معلومة تهمك</Text>
          <Ionicons name="book-outline" size={17} color={colors.accent} />
        </View>
        {knowledge.slice(0, 2).map((item) => (
          <Text key={item} variant="body" style={{ fontSize: 13.5, lineHeight: 25 }}>{item}</Text>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xs },
  heroText: { gap: 0 },
  cardHead: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  row: { flexDirection: 'row-reverse', gap: space.sm, alignItems: 'center', marginTop: space.xs },
  input: { flex: 1, borderWidth: StyleSheet.hairlineWidth, borderRadius: ios.controlRadius, paddingHorizontal: space.md, paddingVertical: space.md, minHeight: 44, fontSize: 15, textAlign: 'right' },
  readingRow: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
});

export const HealthScreen = React.memo(HealthScreenView);
