import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { ios, space } from '../theme';
import { useTheme } from '../theme-context';

// An inset grouped card, the way iOS stacks settings and content: one rounded
// surface per group, a hairline edge, and a shadow soft enough to lift it off
// the grouped background without looking like Material elevation.
export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border, shadowColor: colors.shadow },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: ios.groupRadius,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: space.md,
    paddingHorizontal: space.md + 2,
    gap: space.sm,
    shadowOpacity: 1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
});
