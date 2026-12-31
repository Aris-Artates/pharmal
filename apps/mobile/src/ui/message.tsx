import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GUTTER } from './theme';

/** Says something where a list would be. */
export function Message({ children }: { children: ReactNode }) {
  return <View style={styles.message}>{children}</View>;
}

const styles = StyleSheet.create({ message: { gap: 4, paddingHorizontal: GUTTER, paddingVertical: 24 } });
