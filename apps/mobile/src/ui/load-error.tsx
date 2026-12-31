import { explainError } from '@pharmal/contracts';
import { View } from 'react-native';
import { Button } from './button';
import { Message } from './message';
import { Text } from './text';

export function LoadError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const { title, advice } = explainError(error);
  return (
    <View role="alert">
      <Message>
        <Text variant="heading">{title}</Text>
        {advice && <Text>{advice}</Text>}
      </Message>
      <Button label="Try again" onPress={onRetry} />
    </View>
  );
}
