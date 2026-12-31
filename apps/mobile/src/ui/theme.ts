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
  amberTint: '#fdefd9',
};

export const MAX_WIDTH = 560;
export const GUTTER = 20;

/** Wide enough for the list and the map side by side. */
export const useIsWide = () => useWindowDimensions().width >= 900;
