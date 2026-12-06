import React from 'react';
import { Text as RNText, TextProps, TextStyle } from 'react-native';
import { colors, font as fonts } from '../constants/theme';

type Props = TextProps & {
  size?: number;
  lh?: number; // line height as a multiple of size
  font?: keyof typeof fonts;
  color?: string;
  spacing?: number; // letter spacing in em
  center?: boolean;
};

// All text in the app. Body text is Google Sans; titles and numbers use its bold weight (font="display").
export function Txt({ size = 15, lh = 1.4, font = 'regular', color = colors.fg, spacing, center, style, ...rest }: Props) {
  const base: TextStyle = {
    fontFamily: fonts[font],
    fontSize: size,
    lineHeight: Math.round(size * lh),
    color,
    includeFontPadding: false,
    letterSpacing: spacing ? spacing * size : 0,
    ...(center ? { textAlign: 'center' } : {}),
  };
  return <RNText allowFontScaling={false} style={[base, style]} {...rest} />;
}

// The small uppercase label above a block.
export const Label = ({ children, color = colors.muted, style }: { children: string; color?: string; style?: TextStyle }) => (
  <Txt size={11.5} font="bold" color={color} spacing={0.14} style={style}>{children.toUpperCase()}</Txt>
);
