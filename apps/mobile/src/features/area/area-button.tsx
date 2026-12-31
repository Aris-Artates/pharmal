import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/ui/icons';
import { Sheet } from '@/ui/sheet';
import { Text } from '@/ui/text';
import { colors } from '@/ui/theme';
import { useArea } from './area';

/** Shows where the search looks, and opens the choice of somewhere else. */
export function AreaButton() {
  const [open, setOpen] = useState(false);
  const { area } = useArea();
  if (!area) return null;
  return (
    <>
      <Pressable
        role="button"
        aria-label={`Searching near ${area.name}. Change`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Icon name={area.isHere ? 'locate' : 'pin'} color={colors.green} size={20} />
        <Text variant="strong" style={styles.name}>
          {area.isHere ? 'Near you' : area.name}
        </Text>
        <Icon name="down" color={colors.green} size={18} />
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
    <View style={styles.choices}>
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
    </View>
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
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Icon name={icon} color={colors.green} />
      <View style={styles.rowText}>
        <Text variant="strong">{label}</Text>
        <Text variant="small">{detail}</Text>
      </View>
      {chosen && <Icon name="check" color={colors.green} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    borderRadius: 10,
    paddingHorizontal: 10,
    marginRight: -10,
  },
  name: { color: colors.green },
  pressed: { backgroundColor: colors.greenTint },
  choices: { marginHorizontal: -8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 64,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  rowText: { flex: 1 },
  problem: { padding: 12, marginVertical: 6, borderRadius: 10, backgroundColor: colors.amberTint, color: colors.amber },
});
