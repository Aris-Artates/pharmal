import Svg, { Path } from 'react-native-svg';
import { colors } from './theme';

const PATHS = {
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.3 15.3 20 20',
  forward: 'M4 12h15M13 6l6 6-6 6',
  back: 'm15 5-7 7 7 7',
  down: 'm6 9.5 6 6 6-6',
  close: 'm6 6 12 12M18 6 6 18',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  pin: 'M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  locate: 'M12 18.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22',
  filters:
    'M4 8h8.4M17.6 8H20M4 16h2.4M11.6 16H20M17.6 8a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 0 1 5.2 0ZM11.6 16a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 0 1 5.2 0Z',
  list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  map: 'm3.5 6.5 5.5-2.5 6 2.5 5.5-2.5v13.5L15 20l-6-2.5L3.5 20ZM9 4v13.5M15 6.5V20',
  directions: 'M5 20v-7a4 4 0 0 1 4-4h10M15 5l4 4-4 4',
};
export type IconName = keyof typeof PATHS;

export function Icon({ name, color = colors.soft, size = 24 }: { name: IconName; color?: string; size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d={PATHS[name]} />
    </Svg>
  );
}

/** A map pin holding a pharmacy cross, for a green panel. The portal uses the same drawing. */
export function Mark({ size = 32 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Path fill={colors.white} d="M16 31S27.5 20.6 27.5 12.5a11.5 11.5 0 1 0-23 0C4.5 20.6 16 31 16 31Z" />
      <Path fill={colors.green} d="M13.7 6h4.6v4.2h4.2v4.6h-4.2V19h-4.6v-4.2H9.5v-4.6h4.2Z" />
    </Svg>
  );
}
