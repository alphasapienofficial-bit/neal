// One line of text filled with a gradient. A hidden copy sets the size; the same text is drawn on top in SVG.
import React, { useRef, useState } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { font as fonts } from '../constants/theme';
import { typeFor } from '../helpers/type';
import { Txt } from './Txt';

type Props = { children: string; size: number; font?: keyof typeof fonts; spacing?: number; lh?: number; stops: readonly string[]; style?: StyleProp<ViewStyle> };

export function GradText({ children, size, font = 'bold', spacing, lh = 1.2, stops, style }: Props) {
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const id = useRef('gt' + Math.random().toString(36).slice(2, 9)).current;
  // the same type scale as Txt
  const t = typeFor(size, font, children), fs = t.fs;
  const ls = (spacing ?? t.track) * fs;
  return (
    <View style={style} accessible accessibilityLabel={children}>
      <Txt size={size} font={font} spacing={spacing} lh={lh} numberOfLines={1} style={{ opacity: 0 }} onLayout={(e) => setBox(e.nativeEvent.layout)}>{children}</Txt>
      {box ? (
        <Svg pointerEvents="none" width={box.width + 6} height={box.height} style={{ position: 'absolute', left: 0, top: 0 }}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0.5">
              {stops.map((c, i) => <Stop key={i} offset={stops.length === 1 ? 0 : i / (stops.length - 1)} stopColor={c} />)}
            </LinearGradient>
          </Defs>
          <SvgText x={0} y={box.height / 2 + fs * 0.36} fill={`url(#${id})`} fontFamily={t.family} fontSize={fs} letterSpacing={ls}>{children}</SvgText>
        </Svg>
      ) : null}
    </View>
  );
}
