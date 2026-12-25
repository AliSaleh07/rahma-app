import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { PressableScale } from '../components/PressableScale';
import { Ring } from '../components/Ring';
import { radius, space } from '../theme';
import { useTheme } from '../theme-context';
import { namesOfAllah } from '../data/extra';

// المسبحة: one big tap target, a target you pick, and a quiet reset.
export function TasbeehTool({ count, setCount }: { count: number; setCount: (next: number) => void }) {
  const { colors } = useTheme();
  const [target, setTarget] = React.useState(33);

  return (
    <View style={styles.tool}>
      <PressableScale
        testID="tasbeeh-tap"
        haptic
        scaleTo={0.96}
        onPress={() => setCount(count + 1)}
        style={[styles.tasbeehCircle, { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}
      >
        <Text style={{ fontFamily: 'Amiri_700Bold', fontSize: 52, lineHeight: 74, color: colors.accentInk, textAlign: 'center' }}>
          {count}
        </Text>
        <Text variant="caption">من {target}</Text>
      </PressableScale>

      <View style={styles.chipRow}>
        {[33, 99, 100].map((value) => (
          <PressableScale
            key={value}
            onPress={() => setTarget(value)}
            style={[
              styles.chip,
              {
                backgroundColor: target === value ? colors.accent : colors.cardAlt,
                borderColor: target === value ? colors.accent : colors.border,
              },
            ]}
          >
            <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 12.5, color: target === value ? colors.onAccent : colors.muted }}>
              {value}
            </Text>
          </PressableScale>
        ))}
        <PressableScale
          testID="tasbeeh-reset"
          onPress={() => setCount(0)}
          style={[styles.chip, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}
        >
          <Ionicons name="refresh" size={14} color={colors.muted} />
        </PressableScale>
      </View>
      <Text variant="caption">دوسي في النص وعدّي. العدد بيترجع صفر كل يوم.</Text>
    </View>
  );
}

// ختمتي: how much of the Qur'an is read, kept as a running total.
export function KhatmaTool({ pages, setPages }: { pages: number; setPages: (next: number) => void }) {
  const { colors } = useTheme();
  const total = 604;
  const percent = Math.round((Math.min(pages, total) / total) * 100);

  return (
    <View style={styles.tool}>
      <View style={styles.khatmaRow}>
        <Ring value={pages} total={total} label="ختمة" testID="khatma-ring" size={96} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: 'Amiri_700Bold', fontSize: 22, color: colors.text }}>{pages} صفحة</Text>
          <Text variant="caption">{percent}% من الختمة · فاضل {Math.max(total - pages, 0)} صفحة</Text>
        </View>
      </View>
      <View style={styles.chipRow}>
        {[1, 5, 10, 20].map((value) => (
          <PressableScale
            key={value}
            testID={`khatma-add-${value}`}
            haptic
            onPress={() => setPages(Math.min(total, pages + value))}
            style={[styles.chip, { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}
          >
            <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 12.5, color: colors.accentInk }}>+{value}</Text>
          </PressableScale>
        ))}
        <PressableScale
          onPress={() => setPages(0)}
          style={[styles.chip, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}
        >
          <Ionicons name="refresh" size={14} color={colors.muted} />
        </PressableScale>
      </View>
      <Text variant="caption">الختمة 604 صفحة. سجّلي اللي قرأتيه وهي بتتحسب لوحدها.</Text>
    </View>
  );
}

// أسماء الله: one name at a time with its meaning, like the site's rotation.
export function NamesTool({ index, setIndex }: { index: number; setIndex: (next: number) => void }) {
  const { colors } = useTheme();
  const name = namesOfAllah[index % namesOfAllah.length];

  return (
    <View style={styles.tool}>
      <View style={[styles.nameCard, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}>
        <Text style={{ fontFamily: 'Amiri_700Bold', fontSize: 34, lineHeight: 52, color: colors.accentInk, textAlign: 'center' }}>
          {name.name}
        </Text>
        <Text style={{ fontSize: 14, lineHeight: 26, color: colors.muted, textAlign: 'center' }}>{name.meaning}</Text>
      </View>
      <View style={styles.chipRow}>
        <PressableScale
          testID="names-next"
          haptic
          onPress={() => setIndex((index + 1) % namesOfAllah.length)}
          style={[styles.chip, { backgroundColor: colors.accent, borderColor: colors.accent, flex: 1 }]}
        >
          <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 13, color: colors.onAccent, textAlign: 'center' }}>اسم تاني</Text>
        </PressableScale>
        <Text variant="caption">{index + 1} من {namesOfAllah.length}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tool: { gap: space.md },
  tasbeehCircle: {
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  chipRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm },
  chip: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  khatmaRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.md },
  nameCard: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: space.lg, gap: space.xs },
});
