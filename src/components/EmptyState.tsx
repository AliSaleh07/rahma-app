import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { space } from '../theme';
import { useTheme } from '../theme-context';
import { Text } from './Text';

type Props = { message: string; hint?: string; kind?: 'leaf' | 'cup' | 'heart' };

// An empty state should look composed, not like a missing list:
// a small drawn mark, a line, and a quieter hint.
export function EmptyState({ message, hint, kind = 'leaf' }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <Svg width={64} height={64} viewBox="0 0 64 64">
        <Circle cx={32} cy={32} r={30} fill={colors.accentSoft} />
        {kind === 'leaf' && (
          <>
            <Path d="M32 46c0-10 6-16 16-18-1 11-7 17-16 18z" fill={colors.accent} opacity={0.85} />
            <Path d="M32 46c0-10-6-16-16-18 1 11 7 17 16 18z" fill={colors.accent} opacity={0.45} />
            <Path d="M32 46V30" stroke={colors.accent} strokeWidth={2} strokeLinecap="round" />
          </>
        )}
        {kind === 'cup' && (
          <>
            <Path d="M24 24h16v14a8 8 0 0 1-16 0z" fill={colors.accent} opacity={0.85} />
            <Path d="M40 27h4a4 4 0 0 1 0 8h-4" stroke={colors.accent} strokeWidth={2} fill="none" />
          </>
        )}
        {kind === 'heart' && (
          <Path d="M32 44s-12-7-12-15a7 7 0 0 1 12-5 7 7 0 0 1 12 5c0 8-12 15-12 15z" fill={colors.accent} opacity={0.85} />
        )}
      </Svg>
      <Text variant="body" style={{ textAlign: 'center', fontSize: 14 }}>{message}</Text>
      {hint ? <Text variant="caption" style={{ textAlign: 'center' }}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.sm, paddingVertical: space.lg },
});
