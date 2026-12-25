import React, { useRef } from 'react';
import { Animated, Easing, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';

type Props = PressableProps & {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  haptic?: boolean;
  scaleTo?: number;
};

// One press behaviour for the whole app: the scale starts the moment the finger
// lands, so a tap is acknowledged before anything else runs. The haptic fires
// on touch-down for the same reason.
export const PressableScale = React.memo(function PressableScale({ children, style, haptic = false, scaleTo = 0.97, onPressIn, onPressOut, onPress, ...rest }: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const down = () => {
    Animated.timing(scale, { toValue: scaleTo, duration: 90, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    Animated.timing(opacity, { toValue: 0.9, duration: 90, useNativeDriver: true }).start();
  };
  const up = () => {
    Animated.timing(scale, { toValue: 1, duration: 150, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }).start();
  };

  return (
    <Pressable
      {...rest}
      onPressIn={(event) => {
        if (haptic) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        down();
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        up();
        onPressOut?.(event);
      }}
      onPress={onPress}
    >
      <Animated.View style={[style, { transform: [{ scale }], opacity }]}>{children}</Animated.View>
    </Pressable>
  );
});
