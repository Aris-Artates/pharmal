import { explainError } from '@pharmal/contracts';
import { StyleSheet, View } from 'react-native';
import { Button } from './button';
import { Text } from './text';

export function LoadError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const { title, advice } = explainError(error);
  return (
    <View role="alert" style={styles.box}>
      <Text variant="strong">{title}</Text>
      {advice && <Text variant="soft">{advice}</Text>}
      <Button label="Try again" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({ box: { gap: 8, paddingVertical: 24 } });
