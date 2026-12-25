import React, { useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { fonts, radius, space } from '../theme';
import { useTheme } from '../theme-context';
import { Text } from '../components/Text';
import { PressableScale } from '../components/PressableScale';

const SLIDES: { icon: keyof typeof Ionicons.glyphMap; title: string; body: string }[] = [
  {
    icon: 'heart',
    title: '',
    body: 'تذكرة شفاء مكان صغير ليومك: مية، أذكار، مزاج، ومهام. كله على موبايلك وبس، مفيش سيرفر ولا حد بيشوفه.',
  },
  {
    icon: 'flower',
    title: 'يومك على شكل أرقام',
    body: 'دايرة للمية، بار للأذكار، وسبع أيام بتتلوّن لما تكمّلي يومك كامل.',
  },
  {
    icon: 'notifications',
    title: 'تذكيرات لو حبيتي',
    body: 'مية وأذكار الصبح والمساء، من الإعدادات. كلها مقفولة في الأول، وتشغّليها بنفسك وقت ما تحبي.',
  },
];

export function Onboarding({ onDone, recipientName }: { onDone: () => void; recipientName: string }) {
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;

  const move = (next: number) => {
    Animated.timing(fade, { toValue: 0, duration: 140, useNativeDriver: true }).start(() => {
      setIndex(next);
      Animated.timing(fade, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    });
  };

  const slide = SLIDES[index];
  const last = index === SLIDES.length - 1;

  return (
    <LinearGradient colors={[colors.heroFrom, colors.bg]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.root}>
      <Pressable testID="onboarding-skip" onPress={onDone} style={styles.skip} hitSlop={12}>
        <Text variant="caption">تخطي</Text>
      </Pressable>

      <Animated.View style={[styles.center, { opacity: fade }]}>
        <View style={[styles.mark, { backgroundColor: colors.accentSoft, borderColor: colors.border }]}>
          <Ionicons name={slide.icon} size={40} color={colors.accent} />
        </View>
        <Text numberOfLines={3} testID="onboarding-title" style={{ fontFamily: fonts.display, fontSize: 30, lineHeight: 48, color: colors.text, textAlign: 'center' }}>
          {index === 0 ? (recipientName ? `أهلا يا ${recipientName}` : 'أهلا بيكي يا قمر') : slide.title}
        </Text>
        <Text style={{ fontSize: 14.5, lineHeight: 27, color: colors.muted, textAlign: 'center', maxWidth: 300 }}>
          {slide.body}
        </Text>
      </Animated.View>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((item, dot) => (
            <View
              key={item.title}
              style={[
                styles.dot,
                { backgroundColor: dot === index ? colors.accent : colors.border, width: dot === index ? 22 : 7 },
              ]}
            />
          ))}
        </View>
        <PressableScale
          testID="onboarding-next"
          haptic
          onPress={() => (last ? onDone() : move(index + 1))}
          style={[styles.button, { backgroundColor: colors.accent }]}
        >
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.onAccent, textAlign: 'center' }}>
            {last ? 'يلا بينا' : 'التالي'}
          </Text>
        </PressableScale>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: space.xl, justifyContent: 'space-between' },
  skip: { alignSelf: 'flex-start', paddingTop: space.xl, paddingHorizontal: space.xs },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg },
  mark: { width: 96, height: 96, borderRadius: 30, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
  footer: { gap: space.lg, paddingBottom: space.xl },
  dots: { flexDirection: 'row-reverse', justifyContent: 'center', gap: 6 },
  dot: { height: 7, borderRadius: 4 },
  button: { paddingVertical: 15, borderRadius: radius.pill },
});
