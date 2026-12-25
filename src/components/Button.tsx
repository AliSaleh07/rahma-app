import React from 'react';
import { StyleSheet, type ViewStyle } from 'react-native';
import { fonts, radius, space } from '../theme';
import { useTheme } from '../theme-context';
import { Text } from './Text';
import { PressableScale } from './PressableScale';

export function Button({ label, onPress, tone = 'solid', testID, style }: { label: string; onPress: () => void; tone?: 'solid' | 'soft'; testID?: string; style?: ViewStyle }) {
  const { colors } = useTheme();
  const solid = tone === 'solid';
  return (
    <PressableScale
      onPress={onPress}
      testID={testID}
      haptic
      style={[
        styles.button,
        style,
        {
          backgroundColor: solid ? colors.accent : colors.accentSoft,
          borderColor: solid ? colors.accent : colors.border,
        },
      ]}
    >
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: solid ? colors.onAccent : colors.accentInk, textAlign: 'center' }}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radius.sm,
    minHeight: 44,
    paddingVertical: space.md - 1,
    paddingHorizontal: space.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
});
