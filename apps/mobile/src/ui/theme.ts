import { useWindowDimensions } from 'react-native';

/** The same colours as apps/web/src/app/globals.css */
export const colors = {
  ink: '#12211c',
  soft: '#51635c',
  line: '#dbe4df',
  ground: '#f3f7f5',
  white: '#ffffff',
  green: '#0a6b4a',
  greenDark: '#07523a',
  greenTint: '#e2f1e9',
  amber: '#844600',
  mango: '#ffc83d',
  cream: '#fff6df',
};

/** From the edge of the screen to its text. Panels themselves reach the edge. */
export const GUTTER = 20;

/** Wide enough for two panels side by side. */
export const useIsWide = () => useWindowDimensions().width >= 900;

/** How much larger than usual texts may be, on a screen with the room for it. */
export function useScale() {
  const { width, height } = useWindowDimensions();
  return Math.max(1, Math.min(width / 1440, height / 900));
}

/** The panel on the left of a wide screen. */
export const useSideWidth = () => Math.min(620, Math.max(420, useWindowDimensions().width * 0.34));
