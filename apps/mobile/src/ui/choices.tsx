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
  /** Drawn as one control. For two or three short options. */
  joined?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Pick exactly one. */
export function Choices<const T>({ label, options, value, onChange, joined = false, style }: ChoicesProps<T>) {
  return (
    <View role="radiogroup" aria-label={label} style={[joined ? styles.joined : styles.separate, style]}>
      {options.map((option) => {
        const chosen = option.value === value;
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
            style={[styles.option, joined ? styles.joinedOption : styles.separateOption, chosen && styles.chosen]}
          >
            {option.icon && <Icon name={option.icon} size={20} color={chosen ? colors.white : colors.greenDark} />}
            <Text variant="strong" style={chosen ? styles.chosenText : styles.text}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  joined: { flexDirection: 'row', borderRadius: 12, padding: 3, backgroundColor: colors.greenTint },
  separate: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 14 },
  joinedOption: { flexGrow: 1, minHeight: 42, borderRadius: 9 },
  separateOption: { minHeight: 44, borderRadius: 10, backgroundColor: colors.greenTint },
  chosen: { backgroundColor: colors.green },
  text: { color: colors.greenDark },
  chosenText: { color: colors.white },
});
