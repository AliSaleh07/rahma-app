import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { groupedBg, ios, space } from '../theme';
import { useTheme } from '../theme-context';
import { Hero } from './Hero';
import { Reveal } from './Reveal';

type Props = {
  title: string;
  subtitle?: string;
  identityLine?: string;
  heroSlot?: React.ReactNode;
  children: React.ReactNode;
};

export function Screen({ title, subtitle, identityLine, heroSlot, children }: Props) {
  const { colors, name } = useTheme();
  const page = groupedBg(colors, name === 'night');
  return (
    <View style={{ flex: 1, backgroundColor: page }}>
    <ScrollView
      testID="screen-bg"
      style={{ flex: 1, backgroundColor: page, width: '100%' }}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Hero title={title} subtitle={subtitle} identityLine={identityLine}>{heroSlot}</Hero>
      <View style={styles.body}>
        {React.Children.toArray(children).map((child, index) => (
          <Reveal key={index} index={index}>{child}</Reveal>
        ))}
      </View>
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: ios.inset, paddingTop: 74, paddingBottom: 140, gap: space.xs },
  body: { gap: space.md - 2 },
});
