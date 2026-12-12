// A person sitting cross-legged in meditation, drawn like the other line icons.
import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

export function MeditateIcon({ size = 24, color = '#FFFFFF', strokeWidth = 2 }: { size?: number; color?: string; strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={12} cy={4.6} r={2.1} />
      <Path d="M12 8.2v5.6" />
      <Path d="M12 9.6c-1.6 1-2.6 2.3-4.1 2.9-.8.3-1.6.2-2.2-.3" />
      <Path d="M12 9.6c1.6 1 2.6 2.3 4.1 2.9.8.3 1.6.2 2.2-.3" />
      <Path d="M4 18.2c1.6-1.9 4.6-2.6 8-1.4 3.4-1.2 6.4-.5 8 1.4" />
      <Path d="M6.2 19.6c2.2.8 4.1.6 5.8-.8 1.7 1.4 3.6 1.6 5.8.8" />
    </Svg>
  );
}
