import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '../theme-context';
import { Text } from './Text';

type Props = {
  value: number;
  total: number;
  size?: number;
  stroke?: number;
  label?: string;
  testID?: string;
  hideValue?: boolean;
};

// A progress ring for a single number: how much of the day is done.
export function Ring({ value, total, size = 84, stroke = 8, label, testID, hideValue }: Props) {
  const { colors } = useTheme();
  const safeTotal = Math.max(total, 1);
  const percent = Math.min(Math.max(value / safeTotal, 0), 1);
  const radiusValue = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radiusValue;
  const dash = circumference * percent;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={radiusValue} stroke={colors.ringTrack} strokeWidth={stroke} fill="none" />
        {value > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radiusValue}
            stroke={colors.accent}
            strokeWidth={stroke}
            strokeLinecap="butt"
            fill="none"
            strokeDasharray={`${dash} ${circumference - dash}`}
          />
        ) : null}
      </Svg>
      {hideValue ? null : <Text testID={testID} style={{ fontFamily: 'Amiri_700Bold', fontSize: 20, color: colors.text, textAlign: 'center' }}>
        {value}/{total}
      </Text>}
      {label ? <Text variant="caption" style={{ textAlign: 'center', fontSize: 10.5 }}>{label}</Text> : null}
    </View>
  );
}
