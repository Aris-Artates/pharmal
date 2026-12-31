import { StyleSheet, Text as NativeText, type TextProps } from 'react-native';
import { colors } from './theme';

// Atkinson Hyperlegible keeps 0 and O, and 1, l and I, clearly apart. That matters for strengths.
const REGULAR = 'AtkinsonHyperlegibleNext_400Regular';
const SEMIBOLD = 'AtkinsonHyperlegibleNext_600SemiBold';
const BOLD = 'AtkinsonHyperlegibleNext_700Bold';

type Variant = 'title' | 'heading' | 'strong' | 'body' | 'soft' | 'small' | 'price';

export function Text({ variant = 'body', style, ...props }: TextProps & { variant?: Variant }) {
  return <NativeText {...props} style={[styles[variant], style]} />;
}

export const styles = StyleSheet.create({
  title: { fontFamily: BOLD, fontSize: 30, lineHeight: 36, letterSpacing: -0.4, color: colors.ink },
  heading: { fontFamily: BOLD, fontSize: 19, lineHeight: 25, color: colors.ink },
  strong: { fontFamily: SEMIBOLD, fontSize: 17, lineHeight: 24, color: colors.ink },
  body: { fontFamily: REGULAR, fontSize: 17, lineHeight: 24, color: colors.ink },
  soft: { fontFamily: REGULAR, fontSize: 16, lineHeight: 23, color: colors.soft },
  small: { fontFamily: SEMIBOLD, fontSize: 14, lineHeight: 19, color: colors.soft },
  price: { fontFamily: BOLD, fontSize: 22, lineHeight: 26, color: colors.ink, fontVariant: ['tabular-nums'] },
});
