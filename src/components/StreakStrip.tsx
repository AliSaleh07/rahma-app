import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { radius, space } from '../theme';
import { useTheme } from '../theme-context';
import { Text } from './Text';
import { State, today } from '../storage';

const pad = (n: number) => String(n).padStart(2, '0');

// The last seven days, the same idea as the garden on the site: a full day
// is a rose, a partial one is a sprout, an empty one is a quiet dot.
export function StreakStrip({ state }: { state: State }) {
  const { colors } = useTheme();
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const key = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    return { key, done: !!state.days[key], isToday: key === today() };
  });

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {days.map((day, index) => (
          <View
            key={day.key}
            style={[
              styles.cell,
              {
                backgroundColor: day.done ? colors.accent : colors.cardAlt,
                borderColor: day.isToday ? colors.accent : colors.border,
                borderWidth: day.isToday ? 1.5 : StyleSheet.hairlineWidth,
              },
            ]}
          >
            <Ionicons
              name={day.done ? 'flower' : 'leaf-outline'}
              size={14}
              color={day.done ? colors.onAccent : colors.faint}
            />
          </View>
        ))}
      </View>
      <Text variant="caption">
        {state.streak > 0
          ? `${state.streak} يوم ورا بعض كاملين · أحسن ${state.bestStreak}`
          : 'كمّلي المية والورد والأذكار عشان اليوم يتلوّن'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  row: { flexDirection: 'row-reverse', justifyContent: 'space-between', gap: 6 },
  cell: { flex: 1, height: 34, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});
