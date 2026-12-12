import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

const client = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: 'always' } },
});

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const change = AppState.addEventListener('change', state => {
      focusManager.setFocused(state === 'active');
    });
    return () => change.remove();
  }, []);

  return (
    <QueryClientProvider client={client}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#09090B' } }} />
    </QueryClientProvider>
  );
}
