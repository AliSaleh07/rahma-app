import React, { useMemo, useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { SegmentedBar } from '../components/SegmentedBar';
import { Rose } from '../components/Rose';
import { Segmented } from '../components/Segmented';
import { SearchField } from '../components/SearchField';
import { Reveal } from '../components/Reveal';
import { PressableScale } from '../components/PressableScale';
import { radius, space } from '../theme';
import { useTheme } from '../theme-context';
import { State } from '../storage';
import { Adhkar, adhkarEvening, adhkarMorning } from '../data/content';
import { adhkarNight } from '../data/extra';
import { bump } from '../perf';

type Props = { state: State; update: (patch: Partial<State>) => void };

const GROUPS: { key: 'm' | 'e' | 'n'; title: string; icon: keyof typeof Ionicons.glyphMap; items: Adhkar[] }[] = [
  { key: 'm', title: 'أذكار الصباح', icon: 'sunny-outline', items: adhkarMorning },
  { key: 'e', title: 'أذكار المساء', icon: 'moon-outline', items: adhkarEvening },
  { key: 'n', title: 'أذكار النوم', icon: 'cloudy-night-outline', items: adhkarNight },
];

// The remaining-taps counter is a calm gold: a light gold on the night cards so
// it stays readable on the purple, a deeper gold on the light themes so it does
// not wash out. One tone each, no second accent.
const counterGold = (night: boolean) => (night ? '#DCC189' : '#9A7B3F');
const counterGoldWash = (night: boolean) => (night ? 'rgba(220,193,137,0.14)' : 'rgba(154,123,63,0.12)');

// «مرة» for one, «مرتين» for two, then the counted plural.
const timesLabel = (n: number) => (n === 1 ? 'مرة' : n === 2 ? 'مرتين' : `${n} مرات`);

const normalize = (value: string) => value.normalize('NFKD').replace(/[\u0640\p{M}]/gu, '');

const ALL = GROUPS.reduce((sum, group) => sum + group.items.length, 0);

function AzkarScreenView({ state, update }: Props) {
  bump('Azkar');
  const { colors, name } = useTheme();
  const night = name === 'night';
  const [group, setGroup] = useState<'m' | 'e' | 'n'>('m');
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

  const done = GROUPS.reduce(
    (sum, item) => sum + item.items.filter((entry) => state.adhkar[`${item.key}:${entry.label}`]).length,
    0
  );

  const active = GROUPS.find((item) => item.key === group) ?? GROUPS[0];
  const doneInGroup = active.items.filter((entry) => state.adhkar[`${active.key}:${entry.label}`]).length;

  const visible = useMemo(() => {
    const needle = normalize(query.trim());
    if (!needle) return active.items;
    return active.items.filter((item) => normalize(item.label).includes(needle) || normalize(item.text).includes(needle));
  }, [active, query]);

  return (
    <Screen
      title="الأذكار"
      subtitle="دوسي على الذكر لما تخلصيه"
      heroSlot={
        <View style={styles.heroRow}>
          <View style={styles.heroText}>
            <Text style={{ fontFamily: 'Amiri_700Bold', fontSize: 24, color: colors.text }}>
              {done} من {ALL}
            </Text>
            <Text variant="caption">أذكار النهاردة</Text>
          </View>
          <Ionicons name="sparkles" size={26} color={colors.accent} />
        </View>
      }
    >
      <Reveal index={0}>
        <Segmented
          testIDPrefix="azkar-tab"
          options={[
            { key: 'm', label: 'الصبح' },
            { key: 'e', label: 'المساء' },
            { key: 'n', label: 'النوم' },
          ]}
          value={group}
          onChange={(next) => setGroup(next as 'm' | 'e' | 'n')}
        />
      </Reveal>

      <Reveal index={1}>
        <Card>
          <View style={styles.blockHead}>
            <View style={styles.blockTitle}>
              <Ionicons name={active.icon} size={17} color={colors.accent} />
              <Text variant="title">{active.title}</Text>
              <Rose size={12} faded />
            </View>
            <Text variant="caption">{doneInGroup}/{active.items.length}</Text>
          </View>
          <SegmentedBar total={active.items.length} done={doneInGroup} />
          <Text variant="caption">دوسي على الذكر بعدد مراته، ولما تخلص هيتقفل لوحده.</Text>

          <SearchField
            testID="azkar-search"
            clearTestID="azkar-clear"
            value={query}
            onChangeText={setQuery}
            placeholder="دوّري على ذكر"
          />

          {visible.length === 0 ? (
            <Text variant="caption">مفيش ذكر فيه «{query.trim()}». جرّبي كلمة تانية.</Text>
          ) : null}

          {visible.map((item, index) => {
            const key = `${active.key}:${item.label}`;
            // Old saves only have the boolean, so a ticked dhikr counts as full.
            const taps = Math.min(item.count, state.adhkarCount?.[key] ?? (state.adhkar[key] ? item.count : 0));
            const isDone = taps >= item.count;
            const pct = Math.round((taps / Math.max(item.count, 1)) * 100);
            const tap = () => {
              if (isDone) {
                update({ adhkar: { ...state.adhkar, [key]: false }, adhkarCount: { ...state.adhkarCount, [key]: 0 } });
                return;
              }
              const next = taps + 1;
              update({ adhkarCount: { ...state.adhkarCount, [key]: next }, adhkar: { ...state.adhkar, [key]: next >= item.count } });
            };
            const topLine = index === 0 ? { borderTopWidth: 0 } : null;
            if (isDone) {
              return (
                <PressableScale
                  key={key}
                  testID={`adhkar-${key}`}
                  haptic
                  onPress={tap}
                  style={[styles.item, styles.doneRow, topLine, { borderTopColor: colors.hairline, backgroundColor: colors.accentSoft }]}
                >
                  <View style={[styles.doneMark, { backgroundColor: colors.accent }]}>
                    <Ionicons name="checkmark" size={14} color={colors.onAccent} />
                  </View>
                  <Text style={{ flex: 1, fontSize: 15, color: colors.accentInk }}>{item.label}</Text>
                  <Text variant="caption" style={{ color: colors.accentInk }}>{timesLabel(item.count)}</Text>
                  <Ionicons name="refresh" size={15} color={colors.accentInk} />
                </PressableScale>
              );
            }
            return (
              <PressableScale
                key={key}
                testID={`adhkar-${key}`}
                haptic
                onPress={tap}
                style={[styles.item, topLine, { borderTopColor: colors.hairline }]}
              >
                <View style={styles.itemText}>
                  <View style={styles.itemHead}>
                    <Text variant="label" style={{ color: colors.muted }}>{item.label}</Text>
                  </View>
                  <Text style={{ fontFamily: 'Amiri_400Regular', fontSize: 16, lineHeight: 32 }}>{item.text}</Text>
                  {taps > 0 ? (
                    <View style={[styles.track, { backgroundColor: colors.cardAlt }]}>
                      <View style={[styles.fill, { width: `${pct}%`, backgroundColor: colors.accent }]} />
                    </View>
                  ) : null}
                </View>
                <View style={[styles.counter, { borderColor: counterGold(night), backgroundColor: counterGoldWash(night) }]}>
                  <Text style={[styles.counterText, { color: counterGold(night) }]}>{item.count - taps}</Text>
                  <Text style={[styles.counterHint, { color: counterGold(night) }]}>باقي</Text>
                </View>
              </PressableScale>
            );
          })}
        </Card>
      </Reveal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xs },
  heroText: { gap: 0 },
  blockHead: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  blockTitle: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm },
  item: { flexDirection: 'row-reverse', gap: space.sm, borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: space.md, marginTop: 0 },
  itemText: { flex: 1, gap: 2 },
  itemHead: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  track: { height: 3, borderRadius: 2, overflow: 'hidden', marginTop: 2 },
  fill: { height: 3, borderRadius: 2 },
  counter: { width: 50, height: 50, borderRadius: 25, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  counterText: { fontFamily: 'Cairo_700Bold', fontSize: 20, lineHeight: 24, textAlign: 'center' },
  counterHint: { fontSize: 9, lineHeight: 11, textAlign: 'center' },
  doneRow: { alignItems: 'center', gap: space.sm, paddingVertical: space.md - 2 },
  doneMark: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});

export const AzkarScreen = React.memo(AzkarScreenView);
