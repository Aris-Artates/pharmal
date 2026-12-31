import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/ui/icons';
import { Sheet } from '@/ui/sheet';
import { Text } from '@/ui/text';
import { colors, GUTTER } from '@/ui/theme';
import { useArea } from './area';

/** The top of every page. On its right is where the search looks. */
export function TopBar({ children }: { children: ReactNode }) {
  return (
    <View style={styles.bar}>
      <View style={styles.barStart}>{children}</View>
      <AreaButton />
    </View>
  );
}

/** Shows where the search looks, and opens the choice of somewhere else. */
function AreaButton() {
  const [open, setOpen] = useState(false);
  const { area } = useArea();
  if (!area) return null;
  return (
    <>
      <Pressable
        role="button"
        aria-label={`Searching near ${area.name}. Change`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
      >
        <Icon name={area.isHere ? 'locate' : 'pin'} color={colors.white} size={20} />
        <Text variant="strong" style={styles.white}>
          {area.isHere ? 'Near you' : area.name}
        </Text>
        <Icon name="down" color={colors.white} size={18} />
      </Pressable>
      <Sheet title="Where should we look?" open={open} onClose={() => setOpen(false)}>
        <AreaChoices onDone={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

function AreaChoices({ onDone }: { onDone: () => void }) {
  const { area, cities, chooseCity, chooseHere } = useArea();
  const [finding, setFinding] = useState(false);
  const [problem, setProblem] = useState<string>();

  async function pickHere() {
    setFinding(true);
    const wentWrong = await chooseHere();
    setFinding(false);
    setProblem(wentWrong);
    if (!wentWrong) onDone();
  }

  return (
    <>
      <Row
        icon="locate"
        label={finding ? 'Finding you' : 'Use my location'}
        detail="Used for your searches only. PharmaL does not keep it."
        chosen={area?.isHere ?? false}
        onPress={() => void pickHere()}
      />
      {problem && (
        <Text role="alert" style={styles.problem}>
          {problem}
        </Text>
      )}
      {cities.data?.map(({ name, branches }) => (
        <Row
          key={name}
          icon="pin"
          label={name}
          detail={branches === 1 ? '1 pharmacy branch' : `${branches} pharmacy branches`}
          chosen={!area?.isHere && area?.name === name}
          onPress={() => {
            chooseCity(name);
            onDone();
          }}
        />
      ))}
    </>
  );
}

interface RowProps {
  icon: 'locate' | 'pin';
  label: string;
  detail: string;
  chosen: boolean;
  onPress: () => void;
}

function Row({ icon, label, detail, chosen, onPress }: RowProps) {
  return (
    <Pressable
      role="button"
      aria-label={chosen ? `${label}, chosen` : label}
      onPress={onPress}
      style={({ pressed }) => [styles.row, chosen && styles.chosen, pressed && styles.rowPressed]}
    >
      <Icon name={icon} color={colors.ink} />
      <View style={styles.rowText}>
        <Text variant="name">{label}</Text>
        <Text variant="small">{detail}</Text>
      </View>
      {chosen && <Icon name="check" color={colors.ink} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', minHeight: 56, backgroundColor: colors.green },
  barStart: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 16,
    backgroundColor: colors.greenDark,
    outlineOffset: -5,
  },
  buttonPressed: { backgroundColor: colors.ink },
  white: { color: colors.white },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 76,
    paddingVertical: 12,
    paddingHorizontal: GUTTER,
    borderBottomWidth: 2,
    borderBottomColor: colors.ink,
    outlineOffset: -5,
  },
  rowText: { flex: 1 },
  rowPressed: { backgroundColor: colors.greenTint },
  chosen: { backgroundColor: colors.mango },
  problem: { paddingHorizontal: GUTTER, paddingVertical: 14, backgroundColor: colors.amber, color: colors.white },
});
