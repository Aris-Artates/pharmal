import { useLocalSearchParams } from 'expo-router';
import { ResultsScreen } from '@/features/results/results-screen';

export default function MedicineRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return <ResultsScreen slug={slug} />;
}
