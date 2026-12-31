import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon, type IconName } from './icons';
import { Text } from './text';
import { colors } from './theme';

export interface Option<T> {
  value: T;
  label: string;
  icon?: IconName;
}

interface ChoicesProps<T> {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Two or three short options that share one bar, light or dark. Others lie in rows, like bricks. */
  bar?: 'light' | 'dark';
  style?: StyleProp<ViewStyle>;
}

/** Pick exactly one. */
export function Choices<const T>({ label, options, value, onChange, bar, style }: ChoicesProps<T>) {
  const [plain, plainText] =
    bar === 'dark' ? [colors.greenDark, colors.white] : [bar ? colors.white : colors.greenTint, colors.ink];
  return (
    <View role="radiogroup" aria-label={label} style={[styles.row, !bar && styles.bricks, style]}>
      {options.map((option) => {
        const chosen = option.value === value;
        const color = chosen ? colors.ink : plainText;
        return (
          <Pressable
            key={option.label}
            role="radio"
            aria-checked={chosen}
            onPress={() => onChange(option.value)}
            // React Native for the web only presses radio buttons on Enter.
            onKeyDown={(event) => {
              if (event.nativeEvent.key === ' ') onChange(option.value);
            }}
            style={[styles.option, bar && styles.inBar, { backgroundColor: chosen ? colors.mango : plain }]}
          >
            {option.icon && <Icon name={option.icon} size={22} color={color} />}
            <Text variant="strong" style={{ color }}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  bricks: { flexWrap: 'wrap', gap: 2 },
  option: {
    flexDirection: 'row',
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 54,
    paddingHorizontal: 14,
    outlineOffset: -5,
  },
  inBar: { flexBasis: 0, minHeight: 58, paddingHorizontal: 8 },
});
