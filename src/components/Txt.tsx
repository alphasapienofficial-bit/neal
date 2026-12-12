import React from 'react';
import { Text as RNText, TextProps, TextStyle } from 'react-native';
import { colors, font as fonts } from '../constants/theme';
import { typeFor } from '../helpers/type';

type Props = TextProps & {
  size?: number;
  lh?: number; // line height as a multiple of size
  font?: keyof typeof fonts;
  color?: string;
  spacing?: number; // letter spacing in em
  center?: boolean;
};

// All text in the app: Google Sans, with headings in Playfair Display (see helpers/type for the scale).
export function Txt({ size = 14, lh, font = 'regular', color = colors.fg, spacing, center, style, children, ...rest }: Props) {
  const t = typeFor(size, font, typeof children === 'string' ? children : undefined);
  const base: TextStyle = {
    fontFamily: t.family,
    fontSize: t.fs,
    lineHeight: Math.round(t.fs * (lh ?? t.lh)),
    color,
    includeFontPadding: false,
    letterSpacing: (spacing ?? t.track) * t.fs,
    ...(center ? { textAlign: 'center' } : {}),
  };
  return <RNText maxFontSizeMultiplier={1.3} style={[base, style]} {...rest}>{children}</RNText>;
}

// The small uppercase label above a block.
export const Label = ({ children, color = colors.muted, style }: { children: string; color?: string; style?: TextStyle }) => (
  <Txt size={11.5} font="bold" color={color} spacing={0.14} style={style}>{children.toUpperCase()}</Txt>
);
