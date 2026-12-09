// A tomato (the Pomodoro mark), drawn like the other line icons.
import React from 'react';
import Svg, { Path } from 'react-native-svg';

export function TomatoIcon({ size = 24, color = '#FFFFFF', strokeWidth = 2 }: { size?: number; color?: string; strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 7.2c-4.9 0-8.5 2.9-8.5 6.6 0 3.9 3.8 6.9 8.5 6.9s8.5-3 8.5-6.9c0-3.7-3.6-6.6-8.5-6.6Z" />
      <Path d="M12 7.2 9.3 5.2M12 7.2l2.7-2M12 7.2 8.6 8.6M12 7.2l3.4 1.4M12 7.2V3.4" />
    </Svg>
  );
}
