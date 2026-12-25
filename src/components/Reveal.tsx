import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleProp, ViewStyle } from 'react-native';

// A short, cheap entrance: fade up with a small stagger per item.
// Durations come from Material 3 (short4 = 200ms, medium1 = 250ms) and the
// emphasized easing curve, so it reads calm instead of bouncy.
type Props = {
  children: React.ReactNode;
  index?: number;
  style?: StyleProp<ViewStyle>;
  delay?: number;
};

export const Reveal = React.memo(function Reveal({ children, index = 0, style, delay }: Props) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const start = delay ?? Math.min(index, 6) * 30;
    Animated.timing(progress, {
      toValue: 1,
      duration: 200,
      delay: start,
      easing: Easing.bezier(0.2, 0, 0, 1),
      useNativeDriver: true,
    }).start();
  }, [progress, index, delay]);

  return (
    <Animated.View
      style={[
        {
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
});
