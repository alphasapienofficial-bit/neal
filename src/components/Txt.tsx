import React, { useContext } from 'react';
import { InPress } from './Press';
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

// All text in the app: Google Sans, with headings and button labels in Unbounded (see helpers/type for the scale).
export function Txt({ size = 14, lh, font = 'regular', color = colors.fg, spacing, center, style, children, ...rest }: Props) {
  const inPress = useContext(InPress);
  const t = typeFor(size, font, typeof children === 'string' ? children : undefined, inPress);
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
export const Label = ({ children, color = colors.muted, style, center }: { children: string; color?: string; style?: TextStyle; center?: boolean }) => (
  <Txt size={11.5} font="headMed" color={color} spacing={0.12} style={style} center={center}>{children.toUpperCase()}</Txt>
);
