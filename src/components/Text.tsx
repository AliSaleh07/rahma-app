import React from 'react';
import { Text as RNText, TextProps } from 'react-native';
import { fonts } from '../theme';
import { useTheme } from '../theme-context';

type Variant = 'display' | 'title' | 'body' | 'caption' | 'label' | 'footnote';

export function Text({ variant = 'body', style, children, ...rest }: TextProps & { variant?: Variant }) {
  const { colors } = useTheme();
  const base = {
    display: { fontFamily: fonts.display, fontSize: 30, lineHeight: 42, color: colors.text },
    title: { fontFamily: fonts.display, fontSize: 20, lineHeight: 30, color: colors.text },
    body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 25, color: colors.text },
    footnote: { fontFamily: fonts.body, fontSize: 13, lineHeight: 20, color: colors.muted },
    caption: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 20, color: colors.muted },
    label: { fontFamily: fonts.bodyBold, fontSize: 11.5, lineHeight: 18, letterSpacing: 0.2, color: colors.muted },
  }[variant];
  return (
    <RNText {...rest} style={[{ textAlign: 'right', includeFontPadding: false, textAlignVertical: 'center' }, base, style]}>
      {children}
    </RNText>
  );
}
