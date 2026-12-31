import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from './text';
import { colors, GUTTER } from './theme';

interface ButtonProps {
  label: string;
  onPress: () => void;
  /** For the smaller choice beside a main button. */
  quiet?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** A block of the panel it is in, up to the edges. */
export function Button({ label, onPress, quiet = false, style }: ButtonProps) {
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: quiet ? colors.greenTint : colors.green },
        pressed && { backgroundColor: quiet ? colors.line : colors.greenDark },
        style,
      ]}
    >
      <Text variant="heading" style={{ color: quiet ? colors.greenDark : colors.white }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 62,
    justifyContent: 'center',
    paddingHorizontal: GUTTER,
    paddingVertical: 10,
    outlineOffset: -5,
  },
});
