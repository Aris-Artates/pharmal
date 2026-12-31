import { medicineSlug, type Medicine } from '@pharmal/contracts';
import type { Match } from '@pharmal/matching';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/ui/icons';
import { Message } from '@/ui/message';
import { Text } from '@/ui/text';
import { colors, GUTTER } from '@/ui/theme';

/** One heading per medicine name, one row per strength, because prices only compare within one strength. */
export function Suggestions({ typed, matches }: { typed: string; matches: Match<Medicine>[] }) {
  const groups = groupByName(matches);
  return (
    <>
      {!matches[0]?.exact && (
        <Message>
          <Text role="status">
            Nothing starts with “{typed}”. If you meant one of these, check that the name on your box is the same.
          </Text>
        </Message>
      )}
      {[...groups].map(([name, group]) => (
        <View key={name}>
          <View style={styles.name}>
            <Text variant="name" role="heading" aria-level={2}>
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
                    <Text variant="heading">{medicine.strength}</Text>
                    <Text style={styles.form}>{medicine.form}</Text>
                    <Icon name="forward" color={colors.ink} />
                  </View>
                )}
              </Pressable>
            </Link>
          ))}
        </View>
      ))}
    </>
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
  return <Text>Also sold or known as {matchedName}</Text>;
}

const styles = StyleSheet.create({
  name: { gap: 3, paddingHorizontal: GUTTER, paddingTop: 20, paddingBottom: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 60,
    paddingHorizontal: GUTTER,
    borderBottomWidth: 2,
    borderBottomColor: colors.ink,
    backgroundColor: colors.greenTint,
  },
  form: { flex: 1 },
  pressed: { backgroundColor: colors.mango },
});
