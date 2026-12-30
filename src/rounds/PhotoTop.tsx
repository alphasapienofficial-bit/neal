// A plan photo in a square (or any box), showing the top of the picture: the photos are 3:4 portraits
// with the face near the top, so a centred crop would cut heads off.
import React from 'react';
import { Image, ImageSourcePropType, StyleProp, View, ViewStyle } from 'react-native';

export function PhotoTop({ source, w, h, style }: { source: ImageSourcePropType; w: number; h: number; style?: StyleProp<ViewStyle> }) {
  const ph = Math.max(h, Math.round((w * 4) / 3)); // the picture at full width, as a 3:4 portrait
  return (
    <View style={[{ width: w, height: h, overflow: 'hidden', backgroundColor: '#0A0A0A' }, style]}>
      <Image source={source} resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, width: w, height: ph }} />
    </View>
  );
}
