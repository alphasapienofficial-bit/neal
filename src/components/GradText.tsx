// One line of text filled with a gradient. A hidden copy sets the size; the same text is drawn on top in SVG.
import React, { useRef, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Text as SvgText, TSpan } from 'react-native-svg';
import { font as fonts } from '../constants/theme';
import { typeFor } from '../helpers/type';
import { Txt } from './Txt';

// lead / trail: plain text drawn before or after the gradient part, on the same baseline
// ("Hey " before "there", or " habits" after "Essential").
type Props = { children: string; size: number; font?: keyof typeof fonts; spacing?: number; lh?: number; stops: readonly string[]; style?: StyleProp<ViewStyle>; lead?: string; trail?: string; leadColor?: string };

export function GradText({ children, size, font = 'bold', spacing, lh = 1.2, stops, style, lead = '', trail = '', leadColor = '#F5F5F7' }: Props) {
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const [leadW, setLeadW] = useState(0);
  const [gradW, setGradW] = useState(0); // width of lead + gradient part, when there is a trail
  const id = useRef('gt' + Math.random().toString(36).slice(2, 9)).current;
  // the same type scale as Txt
  const all = lead + children + trail;
  const t = typeFor(size, font, all), fs = t.fs;
  const ls = (spacing ?? t.track) * fs;
  return (
    <View style={style} accessible accessibilityLabel={all}>
      <Txt size={size} font={font} spacing={spacing} lh={lh} numberOfLines={1} style={{ opacity: 0 }} onLayout={(e) => setBox(e.nativeEvent.layout)}>{all}</Txt>
      {trail ? <Txt size={size} font={font} spacing={spacing} lh={lh} numberOfLines={1} style={styles.measure} onLayout={(e) => setGradW(e.nativeEvent.layout.width)}>{lead + children}</Txt> : null}
      {lead ? <Txt size={size} font={font} spacing={spacing} lh={lh} numberOfLines={1} style={styles.measure} onLayout={(e) => setLeadW(e.nativeEvent.layout.width)}>{lead.replace(/ $/, '\u00A0')}</Txt> : null}
      {box && (!lead || leadW) && (!trail || gradW) ? (
        // the drawing starts a few points to the left so serif letters that lean out (Y, W, V) are not clipped
        <Svg pointerEvents="none" width={box.width + PAD * 2 + 4} height={box.height} style={{ position: 'absolute', left: -PAD, top: 0 }}>
          <Defs>
            <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={PAD + leadW} y1={0} x2={PAD + (trail ? gradW : box.width)} y2={box.height * 0.5}>
              {stops.map((c, i) => <Stop key={i} offset={stops.length === 1 ? 0 : i / (stops.length - 1)} stopColor={c} />)}
            </LinearGradient>
          </Defs>
          {/* one text line so both parts share a baseline */}
          <SvgText x={PAD} y={box.height / 2 + fs * 0.36} fontFamily={t.family} fontSize={fs} letterSpacing={ls}>
            {lead ? <TSpan fill={leadColor}>{lead.replace(/ $/, '\u00A0')}</TSpan> : null}
            <TSpan fill={`url(#${id})`}>{children}</TSpan>
            {trail ? <TSpan fill={leadColor}>{trail.replace(/^ /, '\u00A0')}</TSpan> : null}
          </SvgText>
        </Svg>
      ) : null}
    </View>
  );
}

const PAD = 6;
const styles = StyleSheet.create({ measure: { position: 'absolute', opacity: 0, left: 0, top: 0 } });
