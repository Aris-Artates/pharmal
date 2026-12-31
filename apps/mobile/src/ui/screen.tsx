import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isDemo } from '@/lib/api';
import { Text } from './text';
import { colors, GUTTER, MAX_WIDTH } from './theme';

/** Fills the phone, below the status bar. */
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
      <View role="main" style={styles.fill}>
        {children}
      </View>
    </View>
  );
}

/** One scrolling page. */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <Frame>
      <ScrollingPage>{children}</ScrollingPage>
    </Frame>
  );
}

export function ScrollingPage({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.fill}
      contentContainerStyle={{ paddingTop: 12, paddingBottom: insets.bottom + 40 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={contentWidth}>{children}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, backgroundColor: colors.ground },
  fill: { flex: 1 },
  demo: { paddingVertical: 5, textAlign: 'center', backgroundColor: colors.amberTint, color: colors.amber },
});

/** Keeps content readable when the web version is opened on a wide screen. */
export const contentWidth = StyleSheet.create({
  content: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: GUTTER },
}).content;
