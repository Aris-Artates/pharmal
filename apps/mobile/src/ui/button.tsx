import { Pressable, StyleSheet } from 'react-native';
import { Text } from './text';
import { colors } from './theme';

interface ButtonProps {
  label: string;
  onPress: () => void;
  /** For the smaller choice beside a main button. */
  quiet?: boolean;
}

export function Button({ label, onPress, quiet = false }: ButtonProps) {
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        quiet ? styles.quiet : styles.solid,
        pressed && (quiet ? styles.quietPressed : styles.solidPressed),
      ]}
    >
      <Text variant="strong" style={{ color: quiet ? colors.greenDark : colors.white }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'flex-start',
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
    borderRadius: 10,
    paddingHorizontal: 18,
  },
  solid: { backgroundColor: colors.green },
  solidPressed: { backgroundColor: colors.greenDark },
  quiet: { backgroundColor: colors.greenTint },
  quietPressed: { opacity: 0.7 },
});
