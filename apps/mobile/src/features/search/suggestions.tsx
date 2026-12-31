import { medicineSlug, type Medicine } from '@pharmal/contracts';
import type { Match } from '@pharmal/matching';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/ui/icons';
import { Text } from '@/ui/text';
import { colors } from '@/ui/theme';

/** One card per medicine name, one row per strength, because prices only compare within one strength. */
export function Suggestions({ typed, matches }: { typed: string; matches: Match<Medicine>[] }) {
  const groups = groupByName(matches);
  return (
    <View style={styles.list}>
      {!matches[0]?.exact && (
        <Text role="status">
          Nothing starts with “{typed}”. If you meant one of these, check that the name on your box is the same.
        </Text>
      )}
      {[...groups].map(([name, group]) => (
        <View key={name} style={styles.card}>
          <View style={styles.name}>
            <Text variant="heading" role="heading" aria-level={2}>
              {name}
            </Text>
            <OtherName name={name} matchedName={group[0]?.matchedName} />
          </View>
          {group.map(({ medicine }) => (
            <Link
              key={medicine.id}
              href={{ pathname: '/medicine/[slug]', params: { slug: medicineSlug(medicine) } }}
              asChild
            >
              <Pressable aria-label={`${name} ${medicine.strength} ${medicine.form}`}>
                {/* The style sits on a View because Link drops style functions from its child. */}
                {({ pressed }) => (
                  <View style={[styles.row, pressed && styles.pressed]}>
                    <Text variant="strong">{medicine.strength}</Text>
                    <Text variant="soft" style={styles.form}>
                      {medicine.form}
                    </Text>
                    <Icon name="forward" size={20} />
                  </View>
                )}
              </Pressable>
            </Link>
          ))}
        </View>
      ))}
    </View>
  );
}

function groupByName(matches: Match<Medicine>[]): Map<string, Match<Medicine>[]> {
  const groups = new Map<string, Match<Medicine>[]>();
  for (const match of matches) {
    const group = groups.get(match.medicine.name);
    if (group) group.push(match);
    else groups.set(match.medicine.name, [match]);
  }
  return groups;
}

function OtherName({ name, matchedName }: { name: string; matchedName: string | undefined }) {
  if (!matchedName || matchedName === name) return null;
  return <Text variant="soft">Also sold or known as {matchedName}</Text>;
}

const styles = StyleSheet.create({
  list: { gap: 14 },
  card: {
    overflow: 'hidden',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  name: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 54,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  form: { flex: 1 },
  pressed: { backgroundColor: colors.greenTint },
});
