import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { ios, space } from '../theme';
import { useTheme } from '../theme-context';
import { Text } from './Text';

export type SegmentOption = { key: string; label: string };

type Props = {
  options: SegmentOption[];
  value: string;
  onChange: (key: string) => void;
  testIDPrefix?: string;
};

// An iOS segmented control: a recessed track with a rounded thumb that slides
// under the selected label, and labels that only change weight and colour.
export function Segmented({ options, value, onChange, testIDPrefix }: Props) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((option) => option.key === value));
  const slide = useRef(new Animated.Value(index)).current;

  useEffect(() => {
    Animated.timing(slide, {
      toValue: index,
      duration: 260,
      easing: Easing.bezier(0.32, 0.72, 0, 1),
      useNativeDriver: true,
    }).start();
  }, [index, slide]);

  const padding = 2;
  const cell = width > 0 ? (width - padding * 2) / Math.max(options.length, 1) : 0;

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.track, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}
    >
      {cell > 0 ? (
        <Animated.View
          style={[
            styles.thumb,
            {
              width: cell,
              backgroundColor: colors.card,
              borderColor: colors.hairline,
              shadowColor: colors.shadow,
              transform: [{ translateX: slide.interpolate({ inputRange: [0, Math.max(options.length - 1, 1)], outputRange: [0, -cell * (options.length - 1)] }) }],
            },
          ]}
        />
      ) : null}
      {options.map((option) => {
        const active = option.key === value;
        return (
          <Pressable
            key={option.key}
            testID={testIDPrefix ? `${testIDPrefix}-${option.key}` : undefined}
            onPress={() => onChange(option.key)}
            style={styles.cell}
          >
            <Text
              style={{
                fontFamily: active ? 'Cairo_700Bold' : 'Cairo_400Regular',
                fontSize: ios.type.subhead,
                color: active ? colors.text : colors.muted,
                textAlign: 'center',
              }}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    borderRadius: ios.controlRadius,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 2,
  },
  thumb: {
    position: 'absolute',
    top: 2,
    bottom: 2,
    right: 2,
    borderRadius: ios.controlRadius - 1,
    borderWidth: StyleSheet.hairlineWidth,
    shadowOpacity: 1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: space.sm - 2, minHeight: 30 },
});
