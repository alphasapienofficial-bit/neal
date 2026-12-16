// The large main call to action (Add a habit, Start): the primary Button at its biggest, with the icon in a
// light circle. Kept as its own name for the places that use it.
import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { BTN_VIOLET, Button } from './Button';

export const CTA_VIOLET = BTN_VIOLET;

type Props = {
  label: string; onPress: () => void; icon?: string;
  stops?: readonly string[]; text?: string; ink?: string;
  disabled?: boolean; compact?: boolean; id?: string; style?: StyleProp<ViewStyle>;
};

export function Cta({ label, onPress, icon = 'plus', stops, text, ink, disabled, compact, id, style }: Props) {
  return <Button label={label} onPress={onPress} icon={icon} stops={stops} text={text} ink={ink} disabled={disabled} id={id} style={style} size={compact ? 'md' : 'lg'} />;
}
