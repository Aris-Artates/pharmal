import { StyleSheet, Text as NativeText, type TextProps } from 'react-native';
import { colors } from './theme';

// Atkinson Hyperlegible keeps 0 and O, and 1, l and I, clearly apart. That matters for strengths.
const REGULAR = 'AtkinsonHyperlegibleNext_400Regular';
const SEMIBOLD = 'AtkinsonHyperlegibleNext_600SemiBold';
const BOLD = 'AtkinsonHyperlegibleNext_700Bold';
// Looks like a sign cut by hand. For names and prices, which are large enough for it.
const HEADLINE = 'PharmaLHeadline';

type Variant = 'headline' | 'name' | 'price' | 'heading' | 'strong' | 'body' | 'small';

export function Text({ variant = 'body', style, ...props }: TextProps & { variant?: Variant }) {
  return <NativeText {...props} style={[styles[variant], style]} />;
}

/** Headlines have their lines close together. Any closer, and Android cuts off the tails of g and y. */
export const headlineSize = (fontSize: number) => ({ fontSize, lineHeight: Math.ceil(fontSize * 0.9) });

export const styles = StyleSheet.create({
  headline: { fontFamily: HEADLINE, ...headlineSize(52), color: colors.ink },
  name: { fontFamily: HEADLINE, ...headlineSize(27), color: colors.ink },
  price: { fontFamily: HEADLINE, ...headlineSize(34), color: colors.ink },
  heading: { fontFamily: BOLD, fontSize: 19, lineHeight: 25, color: colors.ink },
  strong: { fontFamily: SEMIBOLD, fontSize: 17, lineHeight: 23, color: colors.ink },
  body: { fontFamily: REGULAR, fontSize: 17, lineHeight: 24, color: colors.ink },
  small: { fontFamily: REGULAR, fontSize: 15, lineHeight: 20, color: colors.ink },
});
