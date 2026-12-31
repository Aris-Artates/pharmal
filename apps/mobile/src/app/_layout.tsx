import { ApiError } from '@pharmal/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AreaProvider } from '@/features/area/area';
import { colors } from '@/ui/theme';

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2 },
  },
});

export default function RootLayout() {
  const [loaded, error] = useFonts({
    AtkinsonHyperlegibleNext_400Regular: require('../../assets/fonts/AtkinsonHyperlegibleNext-400.ttf'),
    AtkinsonHyperlegibleNext_600SemiBold: require('../../assets/fonts/AtkinsonHyperlegibleNext-600.ttf'),
    AtkinsonHyperlegibleNext_700Bold: require('../../assets/fonts/AtkinsonHyperlegibleNext-700.ttf'),
    PharmaLHeadline: require('../../assets/fonts/PharmaLHeadline.ttf'),
  });
  const ready = loaded || error !== null; // without its font the app still works

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  return (
    <QueryClientProvider client={queryClient}>
      <AreaProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.white } }}>
          <Stack.Screen name="index" options={{ title: 'PharmaL' }} />
          <Stack.Screen name="medicine/[slug]" options={{ title: 'PharmaL' }} />
        </Stack>
      </AreaProvider>
    </QueryClientProvider>
  );
}
