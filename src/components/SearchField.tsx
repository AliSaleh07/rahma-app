import React from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ios, space } from '../theme';
import { useTheme } from '../theme-context';
import { PressableScale } from './PressableScale';

type Props = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  testID?: string;
  clearTestID?: string;
  accessibilityLabel?: string;
  maxLength?: number;
};

// The iOS search field: a soft rounded well, a magnifier at the leading edge
// and a clear button that only appears once there is something to clear.
export function SearchField({ value, onChangeText, placeholder, testID, clearTestID, accessibilityLabel, maxLength }: Props) {
  const { colors } = useTheme();
  return (
    <View style={[styles.wrap, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}>
      <Ionicons name="search" size={15} color={colors.faint} />
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        accessibilityLabel={accessibilityLabel ?? placeholder}
        placeholderTextColor={colors.faint}
        maxLength={maxLength}
        underlineColorAndroid="transparent"
        style={{
          ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
          flex: 1,
          minWidth: 0,
          color: colors.text,
          fontFamily: 'Cairo_400Regular',
          fontSize: ios.type.subhead,
          textAlign: 'right',
          paddingVertical: 6,
        }}
      />
      {value ? (
        <PressableScale testID={clearTestID} onPress={() => onChangeText('')} style={{ padding: 2 }}>
          <Ionicons name="close-circle" size={16} color={colors.faint} />
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: space.sm,
    borderRadius: ios.searchRadius,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: space.sm + 2,
    minHeight: 38,
  },
});
