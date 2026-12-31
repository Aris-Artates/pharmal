import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './icons';
import { headlineSize, Text } from './text';
import { colors, GUTTER, useIsWide, useSideWidth } from './theme';

interface SheetProps {
  title: string;
  open: boolean;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}

/** A panel that rises from the bottom of the screen. On a wide one it covers the left side, so the map stays in view. */
export function Sheet({ title, open, onClose, footer, children }: SheetProps) {
  const insets = useSafeAreaInsets();
  const wide = useIsWide();
  const sideWidth = useSideWidth();
  const [rise] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!open) return;
    rise.setValue(0);
    Animated.timing(rise, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [open, rise]);

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
      aria-label={title}
    >
      <View style={styles.layout}>
        <Pressable aria-hidden focusable={false} onPress={onClose} style={styles.backdrop} />
        <Animated.View
          style={[
            styles.panel,
            wide
              ? { flex: 1, width: sideWidth, paddingTop: insets.top }
              : { marginTop: insets.top + 24, paddingBottom: insets.bottom },
            {
              transform: [
                wide
                  ? { translateX: rise.interpolate({ inputRange: [0, 1], outputRange: [-60, 0] }) }
                  : { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [120, 0] }) },
              ],
            },
          ]}
        >
          <View style={styles.top}>
            <Text variant="name" role="heading" aria-level={2} style={styles.title}>
              {title}
            </Text>
            <Pressable
              role="button"
              aria-label="Close"
              onPress={onClose}
              style={({ pressed }) => [styles.close, pressed && styles.closePressed]}
            >
              <Icon name="close" color={colors.white} size={24} />
            </Pressable>
          </View>
          <ScrollView style={wide ? styles.scrollWide : styles.scroll}>{children}</ScrollView>
          {footer && <View style={styles.footer}>{footer}</View>}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  layout: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(18, 33, 28, 0.5)' },
  panel: { flexShrink: 1, width: '100%', backgroundColor: colors.white },
  top: { flexDirection: 'row', backgroundColor: colors.green },
  title: {
    ...headlineSize(32),
    flex: 1,
    paddingHorizontal: GUTTER,
    paddingTop: 18,
    paddingBottom: 14,
    color: colors.white,
  },
  close: { width: 64, alignItems: 'center', justifyContent: 'center', outlineOffset: -5 },
  closePressed: { backgroundColor: colors.greenDark },
  scroll: { flexGrow: 0 },
  scrollWide: { flex: 1 },
  footer: { flexDirection: 'row' },
});
