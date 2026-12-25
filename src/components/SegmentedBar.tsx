import React from 'react';
import { StyleSheet, View } from 'react-native';
import { radius, space } from '../theme';
import { useTheme } from '../theme-context';

type Props = { total: number; done: number };

// Adhkar progress as segments, so the count is readable at a glance
// without doing arithmetic on a number.
export function SegmentedBar({ total, done }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      {Array.from({ length: total }).map((_, index) => (
        <View
          key={index}
          style={[
            styles.segment,
            {
              backgroundColor: index < done ? colors.accent : colors.ringTrack,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row-reverse', gap: space.xs, marginTop: space.xs },
  segment: { flex: 1, height: 6, borderRadius: radius.pill },
});
