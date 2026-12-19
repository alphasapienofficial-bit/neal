// An icon for each part of the day.
import { Clock3, Moon, Sun, Sunrise, Sunset } from 'lucide-react-native';
import type { ComponentType } from 'react';
import { Part } from '../helpers/parts';

export const PART_ICON: Record<Part, ComponentType<{ size?: number; color: string; strokeWidth?: number }>> = {
  morning: Sunrise, afternoon: Sun, evening: Sunset, night: Moon, any: Clock3,
};
export const PART_TINT: Record<Part, string> = { morning: '#FBBF24', afternoon: '#FB923C', evening: '#F472B6', night: '#818CF8', any: '#A1A1AA' };
