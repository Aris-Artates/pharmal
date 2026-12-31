import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isDemo } from '@/lib/api';
import { Text } from './text';
import { colors, GUTTER } from './theme';

/** Fills the phone. The clock and the battery sit on the colour of whatever comes first. */
export function Frame({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.frame, { paddingTop: insets.top }]}>
      {isDemo && (
        <View role="banner">
          <Text variant="small" style={styles.demo}>
            Demo with made-up pharmacies and prices
          </Text>
        </View>
      )}
      <View role="main" style={styles.main}>
        {children}
      </View>
    </View>
  );
}

/** Scrolls, and leaves room for the phone's own buttons at the end. */
export function ScrollingPage({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.fill}
      contentContainerStyle={[styles.page, { paddingBottom: insets.bottom }]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, backgroundColor: isDemo ? colors.ink : colors.green },
  main: { flex: 1, backgroundColor: colors.white },
  fill: { flex: 1 },
  page: { flexGrow: 1 },
  demo: { paddingTop: 5, paddingBottom: 6, paddingHorizontal: GUTTER, color: colors.white },
});
