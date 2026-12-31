import type { Catalogue, Medicine } from '@pharmal/contracts';
import type { Match } from '@pharmal/matching';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useArea } from '@/features/area/area';
import { AreaButton } from '@/features/area/area-button';
import { useCatalogue } from '@/lib/queries';
import { Icon, Mark } from '@/ui/icons';
import { LoadError } from '@/ui/load-error';
import { Screen } from '@/ui/screen';
import { styles as type, Text } from '@/ui/text';
import { colors } from '@/ui/theme';
import { Suggestions } from './suggestions';

export function SearchScreen() {
  const [typed, setTyped] = useState('');
  const [focused, setFocused] = useState(false);
  const catalogue = useCatalogue();
  const { area, cities } = useArea();

  return (
    <Screen>
      <View style={styles.brand}>
        <Mark size={30} />
        <Text variant="heading" style={styles.brandName}>
          PharmaL
        </Text>
        <AreaButton />
      </View>
      <Text variant="title" role="heading" aria-level={1} style={styles.title}>
        Find a medicine{area ? ` near ${area.name}` : ''}
      </Text>
      <View style={[styles.field, focused && styles.fieldFocused]}>
        <Icon name="search" />
        <TextInput
          value={typed}
          onChangeText={setTyped}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Medicine or brand name"
          placeholderTextColor={colors.soft}
          aria-label="Medicine or brand name"
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          inputMode="search"
          style={styles.input}
        />
      </View>
      {!catalogue.data && !catalogue.isError && <Text variant="soft">Loading medicine names</Text>}
      {!catalogue.data && catalogue.isError && (
        <LoadError error={catalogue.error} onRetry={() => void Promise.all([catalogue.refetch(), cities.refetch()])} />
      )}
      {catalogue.data && (
        <Answer typed={typed} catalogue={catalogue.data} matches={catalogue.match?.(typed) ?? []} onPick={setTyped} />
      )}
    </Screen>
  );
}

interface AnswerProps {
  typed: string;
  catalogue: Catalogue;
  matches: Match<Medicine>[];
  onPick: (name: string) => void;
}

function Answer({ typed, catalogue, matches, onPick }: AnswerProps) {
  if (typed.trim().length < 2) return <Examples names={mostKnownNames(catalogue)} onPick={onPick} />;
  if (matches.length === 0) {
    return (
      <Text variant="soft" role="status">
        No medicine matches “{typed.trim()}”. Check the spelling on the box, the bottle or your prescription.
      </Text>
    );
  }
  return <Suggestions typed={typed.trim()} matches={matches} />;
}

function Examples({ names, onPick }: { names: string[]; onPick: (name: string) => void }) {
  return (
    <>
      <Text variant="soft">Type the name on the box, the bottle or your prescription. Or try one of these:</Text>
      <View style={styles.examples}>
        {names.map((name) => (
          <Pressable
            key={name}
            role="button"
            onPress={() => onPick(name)}
            style={({ pressed }) => [styles.example, pressed && styles.pressed]}
          >
            <Text variant="strong" style={styles.exampleText}>
              {name}
            </Text>
          </Pressable>
        ))}
      </View>
    </>
  );
}

/** The medicines sold under the most names, which tend to be the ones people recognise. */
function mostKnownNames({ medicines, names }: Catalogue, count = 6): string[] {
  const nameOf = new Map(medicines.map((medicine) => [medicine.id, medicine.name]));
  const spellings = new Map<string, number>();
  for (const { medicineId } of names) {
    const name = nameOf.get(medicineId);
    if (name) spellings.set(name, (spellings.get(name) ?? 0) + 1);
  }
  return [...spellings]
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([name]) => name);
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  brandName: { flex: 1 },
  title: { marginTop: 28 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
    marginBottom: 18,
    paddingLeft: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.soft,
    backgroundColor: colors.white,
  },
  fieldFocused: { borderColor: colors.green },
  // The field around it shows focus, so the browser's own outline is switched off.
  input: {
    ...type.body,
    flex: 1,
    minHeight: 54,
    paddingRight: 14,
    lineHeight: undefined,
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  examples: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  example: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 10,
    paddingHorizontal: 14,
    backgroundColor: colors.greenTint,
  },
  exampleText: { color: colors.greenDark },
  pressed: { opacity: 0.7 },
});
