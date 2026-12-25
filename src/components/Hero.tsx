import { eyebrow } from '../palettes';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ios, space } from '../theme';
import { useTheme } from '../theme-context';
import { Text } from './Text';
import { Rose } from './Rose';

type Props = {
  title: string;
  subtitle?: string;
  identityLine?: string;
  children?: React.ReactNode;
};

// The top of every screen, iOS large-title style: a compact eyebrow line, one
// big bold title, then a quiet subtitle. No rule under it - the grouped cards
// below do the separating.
export function Hero({ title, subtitle, identityLine, children }: Props) {
  const { colors } = useTheme();
  const long = title.length > 16;
  return (
    <View style={styles.hero}>
      <View style={styles.eyebrowRow}>
        <Rose size={11} />
        <Text variant="label" style={{ color: colors.accentInk }}>{eyebrow}</Text>
      </View>
      <Text
        variant="display"
        numberOfLines={2}
        testID="screen-title"
        style={{ fontSize: long ? 26 : ios.type.largeTitle, lineHeight: long ? 40 : 42 }}
      >
        {title}
      </Text>
      {identityLine ? <Text variant="label" numberOfLines={2} testID="hero-identity" style={{ color: colors.accentInk }}>{identityLine}</Text> : null}
      {subtitle ? <Text variant="footnote" testID="screen-subtitle" style={{ color: colors.muted }}>{subtitle}</Text> : null}
      {children ? <View style={styles.slot}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingTop: space.xs, paddingBottom: space.md, gap: 2 },
  eyebrowRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5, marginBottom: 2 },
  slot: { gap: space.sm, marginTop: space.sm },
});
