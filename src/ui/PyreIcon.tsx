import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { colors } from './theme';

// Contornos da prancha G14, em grade 24 × 24, com detalhe separado para fundos de ação.
const calendar = ['M4 5H20V20H4Z', 'M4 10H20'] as const;
const paths: Record<string, readonly [string, string?]> = {
  'barbell-outline': ['M3 7H6V17H3ZM18 7H21V17H18Z', 'M6 12H18'],
  'walk-outline': ['M5 18L11 6L15 12L19 6V18Z', 'M4 20H20'],
  'hand-left-outline': ['M6 5H18L20 12L16 19H8L4 12Z', 'M9 12H15'],
  'restaurant-outline': ['M6 4H18L20 14L12 20L4 14Z', 'M8 10H16'],
  'moon-outline': ['M15 4L7 8L5 15L10 20L18 18L13 13Z'],
  'book-outline': ['M4 5L12 7L20 5V18L12 20L4 18Z', 'M12 7V20'],
  'calendar-outline': calendar,
  'calendar-number-outline': calendar,
  'trophy-outline': ['M12 3L20 9L17 20H7L4 9Z', 'M12 8L15 12L12 16L9 12Z'],
  'sunny-outline': ['M12 1V5M12 19V23M1 12H5M19 12H23M4 4L7 7M17 17L20 20M4 20L7 17M17 7L20 4M10 8H14L16 10V14L14 16H10L8 14V10Z'],
  'grid-outline': ['M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V18L18 21H14Z'],
};

export function hasPyreIcon(name: string) {
  return Object.hasOwn(paths, name);
}

export function PyreIcon({ name, size, color }: { name: string; size: number; color: string }) {
  const [outline, detail] = paths[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth={2} accessible={false}>
      <Path d={outline} stroke={color} />
      {detail && <Path d={detail} stroke={color === colors.text ? colors.accent : color} />}
    </Svg>
  );
}
