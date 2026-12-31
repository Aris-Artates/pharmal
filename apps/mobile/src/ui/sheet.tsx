import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './icons';
import { Text } from './text';
import { colors, GUTTER, MAX_WIDTH, useIsWide } from './theme';

interface SheetProps {
  title: string;
  open: boolean;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}

/** A panel that rises from the bottom of the screen, or sits in the middle of a wide one. */
export function Sheet({ title, open, onClose, footer, children }: SheetProps) {
  const insets = useSafeAreaInsets();
  const wide = useIsWide();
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
      <View style={[styles.layout, wide && styles.layoutWide]}>
        <Pressable aria-hidden focusable={false} onPress={onClose} style={styles.backdrop} />
        <Animated.View
          style={[
            styles.panel,
            wide ? styles.panelWide : { marginTop: insets.top + 24, paddingBottom: insets.bottom + 16 },
            {
              transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [wide ? 16 : 120, 0] }) }],
            },
          ]}
        >
          <View style={styles.top}>
            <Text variant="heading" role="heading" aria-level={2} style={styles.title}>
              {title}
            </Text>
            <Pressable role="button" aria-label="Close" onPress={onClose} style={styles.close}>
              <Icon name="close" color={colors.ink} size={22} />
            </Pressable>
          </View>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
            {children}
          </ScrollView>
          {footer && <View style={styles.footer}>{footer}</View>}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  layout: { flex: 1, justifyContent: 'flex-end' },
  layoutWide: { justifyContent: 'center', padding: 24 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(18, 33, 28, 0.5)' },
  panel: {
    flexShrink: 1,
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: colors.white,
  },
  panelWide: { maxWidth: 480, borderRadius: 20, paddingBottom: 16 },
  top: { flexDirection: 'row', alignItems: 'center', paddingTop: 12, paddingLeft: GUTTER, paddingRight: 10 },
  title: { flex: 1 },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  scroll: { flexGrow: 0 },
  content: { paddingHorizontal: GUTTER, paddingBottom: 8 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 12,
    paddingHorizontal: GUTTER,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
});
