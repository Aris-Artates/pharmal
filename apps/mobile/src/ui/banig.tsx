import { Image, StyleSheet } from 'react-native';

/** A strip of a woven mat, with capsules for its threads. Across the screen, or down between two panels. */
export function Banig({ down = false }: { down?: boolean }) {
  return (
    <Image
      source={down ? require('../../assets/banig-down.png') : require('../../assets/banig.png')}
      resizeMode="repeat"
      aria-hidden
      style={down ? styles.down : styles.across}
    />
  );
}

// The pictures repeat at their own size, so the strips are exactly as high and as wide as those.
const styles = StyleSheet.create({
  across: { width: '100%', height: 42 },
  down: { width: 70, height: '100%' },
});
