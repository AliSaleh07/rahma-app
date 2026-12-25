import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { Button } from '../components/Button';
import { Rose, RoseBud, RoseDivider, RoseStrip } from '../components/Rose';
import { useTheme } from '../theme-context';
import { radius, space } from '../theme';
import type { DailyData } from '../daily';
import { isFullDay, rosesOf, type State } from '../storage';
import { adhkarEvening, adhkarMorning } from '../data/content';


// The garden grows by itself: one rose for every day that was completed.
// The stories are the only thing kept, so an old save simply starts at zero.
export const gardenStories: { at: number; title: string; text: string }[] = [
  { at: 1, title: 'أول وردة', text: 'بصي، دي أول وردة ليكي هنا. صغيرة؟ أيوة. بس كل حاجة حلوة بتبدأ ببرعم صغير، وإنتِ بدأتي.' },
  { at: 3, title: 'تلات ورود', text: 'تلات ورود يا قمر! الأيام اللي إنتِ فاكراها عادية، هي اللي بتعمل الحكاية دي.' },
  { at: 7, title: 'أسبوع كامل', text: 'سبع ورود. أسبوع كامل إنتِ اللي اخترتي فيه نفسك، وده مش حاجة صغيرة يا حبيبتي.' },
  { at: 14, title: 'نص شهر', text: 'بقى عندك حديقة صغيرة. كل يوم كنتِ بتقولي «مش قادرة» وبرضه كمّلتي، والورد ده شاهد.' },
  { at: 30, title: 'شهر', text: 'شهر يا روح قلبي. مش شهر مثالي، شهر حقيقي، فيه تعب وفيه رجوع، وبرضه كمّلتي.' },
  { at: 60, title: 'شهرين', text: 'شهرين ووردك بقى حديقة. الورد مش بيتفتح بالعافية، وإنتِ كمان بتتفتحي على مهلك، وده أحلى حاجة.' },
  { at: 100, title: 'مية وردة', text: 'مية وردة يا ست الكل. ده مش رقم، ده مية يوم فيهم إنتِ قولتي لنفسك «أنا بستاهل».' },
];

export const latestStory = (roses: number) => [...gardenStories].reverse().find((story) => roses >= story.at) ?? null;
export const nextStory = (roses: number) => gardenStories.find((story) => roses < story.at) ?? null;

type Props = { state: State; change: (fn: (data: DailyData) => DailyData) => void };

export function GardenCard({ state, onOpen }: { state: State; onOpen: () => void }) {
  const { colors } = useTheme();
  const roses = rosesOf(state);
  const story = latestStory(roses);
  const fresh = roses > state.daily.garden.seen && story;

  return (
    <Card>
      <View style={styles.head}>
        <Text variant="title">حديقتك</Text>
        <Rose size={16} />
      </View>
      <View style={styles.countRow}>
        <Text style={{ fontFamily: 'Amiri_700Bold', fontSize: 30, lineHeight: 42, color: colors.accentInk }}>{roses}</Text>
        <View style={{ flex: 1, gap: 1 }}>
          <Text variant="caption">{roses === 1 ? 'وردة واحدة' : 'وردة'}</Text>
          <Text variant="caption" style={{ fontSize: 11 }}>كل يوم تكمّليه، وردة</Text>
        </View>
        <RoseStrip filled={Math.min(roses, 7)} total={7} size={14} />
      </View>
      {fresh ? (
        <Text testID="garden-fresh" style={{ fontSize: 13, color: colors.accentInk }}>
          وردة جديدة ليكي · {story.title}
        </Text>
      ) : null}
      <Text variant="caption" style={{ fontSize: 11 }} testID="garden-rule">الوردة بتفتح لما تخلصي ميتك ووردك وأول ٧ أذكار صباح.</Text>
      <Button label="تعالي شوفي حديقتك" tone="soft" onPress={onOpen} testID="garden-open" />
    </Card>
  );
}

export function GardenTool({ state, change }: Props) {
  const { colors } = useTheme();
  const roses = rosesOf(state);
  const story = latestStory(roses);
  const next = nextStory(roses);
  const todayFull = isFullDay(state);
  const shown = Math.min(roses, 48);

  useEffect(() => {
    const seen = latestStory(roses)?.at ?? 0;
    if (state.daily.garden.seen !== seen) change((d) => ({ ...d, garden: { ...d.garden, seen } }));
  }, [roses, state.daily.garden.seen, change]);

  return (
    <View style={styles.tool}>
      <View style={[styles.banner, { backgroundColor: colors.accentSoft, borderColor: colors.border }]}>
        <Rose size={120} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: 'Amiri_700Bold', fontSize: 24, lineHeight: 34, color: colors.accentInk }}>
            {roses === 0 ? 'الحديقة مستنياكي' : `${roses} وردة`}
          </Text>
          <Text variant="caption">كل يوم تكمّليه، وردة جديدة بتتفتح بإسمك وبتكبر معاكي.</Text>
        </View>
      </View>

      <View style={[styles.grid, { borderColor: colors.border }]}>
        {roses === 0 ? (
          <View style={styles.emptyGrid}>
            <Ionicons name="leaf-outline" size={26} color={colors.faint} />
            <Text variant="caption" style={{ textAlign: 'center' }}>لسه مفيش وردة هنا، ومستنيينك تبدأي. كمّلي يومك النهاردة وهتلاقي أول وردة مستنياك.</Text>
          </View>
        ) : (
          Array.from({ length: shown }, (_, i) => (
            <View key={i} style={styles.gridCell}>
              <Rose size={26} />
            </View>
          ))
        )}
        {!todayFull ? (
          <View style={styles.gridCell}>
            <RoseBud size={24} />
          </View>
        ) : null}
        {roses > 48 ? <Text variant="caption" style={{ width: '100%', textAlign: 'center' }}>و{roses - 48} وردة كمان</Text> : null}
      </View>

      <View style={[styles.todayRow, { borderColor: colors.border, backgroundColor: colors.cardAlt }]}>
        {todayFull ? <Rose size={18} /> : <RoseBud size={18} />}
        <Text variant="caption" style={{ flex: 1 }}>
          {todayFull ? 'وردة النهاردة اتفتحت، وشكلها حلو عليكي أوي.' : 'وردة النهاردة لسه برعم صغير. كمّلي المية والورد والأذكار وهتفتح على الآخر.'}
        </Text>
      </View>

      {next ? (
        <View style={{ gap: 6 }}>
          <Text variant="caption">فاضل {next.at - roses} وردة و«{next.title}» يبقى ليكي يا قمر.</Text>
          <View style={[styles.bar, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}>
            <View style={[styles.barFill, { width: `${Math.round((roses / next.at) * 100)}%`, backgroundColor: colors.accent }]} />
          </View>
        </View>
      ) : (
        <Text variant="caption">خلصتي الحكايات كلها يا قمر، والباقي ورد بيزيد ومش بيتوقف.</Text>
      )}

      <RoseDivider seed={5} />

      {story ? (
        <Card>
          <View style={styles.head}>
            <Text variant="label">{story.title}</Text>
            <Rose size={13} faded />
          </View>
          <Text style={{ fontFamily: 'Amiri_400Regular', fontSize: 17, lineHeight: 36 }}>{story.text}</Text>
        </Card>
      ) : (
        <Text variant="caption">أول ما وردة تتفتح، حكايتها هتستناكِ هنا.</Text>
      )}

      <Text variant="caption">الحديقة دي ملكك لوحدك، على موبايلك، ومحدش بيشوفها غيرك.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tool: { gap: space.md },
  head: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  countRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.md },
  banner: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.md, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md, padding: space.md },
  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md, padding: space.md, minHeight: 96, alignItems: 'center', justifyContent: 'center' },
  emptyGrid: { alignItems: 'center', gap: 6, paddingVertical: space.sm },
  gridCell: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  todayRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.sm, paddingVertical: space.sm, paddingHorizontal: space.md },
  bar: { height: 6, borderRadius: 3, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  barFill: { height: '100%' },
});
