import type { Catalogue, Medicine } from '@pharmal/contracts';
import type { Match } from '@pharmal/matching';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useArea } from '@/features/area/area';
import { TopBar } from '@/features/area/top-bar';
import { useCatalogue } from '@/lib/queries';
import { Banig } from '@/ui/banig';
import { Icon, Mark } from '@/ui/icons';
import { LoadError } from '@/ui/load-error';
import { Message } from '@/ui/message';
import { Frame, ScrollingPage } from '@/ui/screen';
import { headlineSize, styles as type, Text } from '@/ui/text';
import { colors, GUTTER, useIsWide, useScale } from '@/ui/theme';
import { Suggestions } from './suggestions';

export function SearchScreen() {
  const [typed, setTyped] = useState('');
  const catalogue = useCatalogue();
  const { cities } = useArea();
  const wide = useIsWide();

  const question = (
    <View style={[styles.question, wide && styles.fill]}>
      <TopBar>
        <View style={styles.brand}>
          <Mark size={28} />
          <Text variant="heading" style={styles.white}>
            PharmaL
          </Text>
        </View>
      </TopBar>
      <Headline />
    </View>
  );
  const field = <SearchField typed={typed} onType={setTyped} />;
  const answer = (
    <>
      {!catalogue.data && !catalogue.isError && (
        <Message>
          <Text>Loading medicine names</Text>
        </Message>
      )}
      {!catalogue.data && catalogue.isError && (
        <LoadError error={catalogue.error} onRetry={() => void Promise.all([catalogue.refetch(), cities.refetch()])} />
      )}
      {catalogue.data && (
        <Answer typed={typed} catalogue={catalogue.data} matches={catalogue.match?.(typed) ?? []} onPick={setTyped} />
      )}
    </>
  );

  return (
    <Frame>
      {wide ? (
        <View style={styles.sideBySide}>
          <View style={styles.half}>{question}</View>
          <Banig down />
          <View style={styles.half}>
            {field}
            <ScrollingPage>{answer}</ScrollingPage>
          </View>
        </View>
      ) : (
        <ScrollingPage>
          {question}
          {field}
          <View style={styles.fill}>{answer}</View>
          <Banig />
        </ScrollingPage>
      )}
    </Frame>
  );
}

/** What someone behind the counter asks, as large as its panel allows, and what the page is for. */
function Headline() {
  const { area } = useArea();
  const { width, height } = useWindowDimensions();
  const wide = useIsWide();
  const scale = useScale();
  // The longest line is 6.3 times as wide as the letters are high.
  const size = wide
    ? Math.min(((width - 70) / 2 - 2 * GUTTER) / 6.6, height / 5)
    : Math.min(66, (width - 2 * GUTTER) / 6.5);
  return (
    <View style={[styles.headline, wide && styles.headlineWide]}>
      <Text variant="headline" style={[headlineSize(size), styles.white]}>
        Anong gamot{'\n'}ang hanap mo?
      </Text>
      <Text
        variant="heading"
        role="heading"
        aria-level={1}
        style={[styles.white, { fontSize: 19 * scale, lineHeight: 25 * scale }]}
      >
        Find a medicine{area ? ` near ${area.name}` : ''}
      </Text>
    </View>
  );
}

function SearchField({ typed, onType }: { typed: string; onType: (typed: string) => void }) {
  const [focused, setFocused] = useState(false);
  const scale = useScale();
  return (
    <View style={styles.underline}>
      <View style={[styles.field, focused && styles.fieldFocused]}>
        <Icon name="search" color={colors.ink} size={26} />
        <TextInput
          value={typed}
          onChangeText={onType}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Medicine or brand name"
          placeholderTextColor={colors.soft}
          aria-label="Medicine or brand name"
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          inputMode="search"
          style={[styles.input, { minHeight: 60 * scale, fontSize: 19 * scale }]}
        />
      </View>
    </View>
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
      <Message>
        <Text role="status">
          No medicine matches “{typed.trim()}”. Check the spelling on the box, the bottle or your prescription.
        </Text>
      </Message>
    );
  }
  return <Suggestions typed={typed.trim()} matches={matches} />;
}

function Examples({ names, onPick }: { names: string[]; onPick: (name: string) => void }) {
  const wide = useIsWide();
  const scale = useScale();
  return (
    <>
      <Message>
        <Text>Type the name on the box, the bottle or your prescription. Or try one of these:</Text>
      </Message>
      {names.map((name) => (
        <Pressable
          key={name}
          role="button"
          onPress={() => onPick(name)}
          style={({ pressed }) => [styles.example, pressed && styles.pressed]}
        >
          <Text variant="name" style={[styles.fill, wide && headlineSize(40 * scale)]}>
            {name}
          </Text>
          <Icon name="forward" color={colors.ink} />
        </Pressable>
      ))}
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
  fill: { flexGrow: 1 },
  white: { color: colors.white },
  sideBySide: { flex: 1, flexDirection: 'row' },
  half: { flex: 1 },
  question: { backgroundColor: colors.green },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingLeft: GUTTER },
  headline: { gap: 8, paddingHorizontal: GUTTER, paddingTop: 20, paddingBottom: 18 },
  headlineWide: { flex: 1, justifyContent: 'flex-end', gap: 14, paddingBottom: 32 },
  underline: { borderBottomWidth: 2, borderBottomColor: colors.ink },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: GUTTER - 4,
    borderWidth: 4,
    borderColor: colors.white,
    backgroundColor: colors.white,
  },
  fieldFocused: { borderColor: colors.ink },
  // The field around it shows focus, so the browser's own outline is switched off.
  input: {
    ...type.body,
    flex: 1,
    paddingRight: 14,
    lineHeight: undefined,
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  example: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 58,
    paddingHorizontal: GUTTER,
    borderTopWidth: 2,
    borderTopColor: colors.ink,
    outlineOffset: -5,
  },
  pressed: { backgroundColor: colors.mango },
});
