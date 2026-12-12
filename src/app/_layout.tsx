import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { FollowingProvider } from '../data/following';
import { Board, useBoardFeeds } from '../data/use-scoreboard';
import { ui } from '../components/ui';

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
      <ThemeProvider value={DarkTheme}>
        <FollowingProvider>
          <Screens />
        </FollowingProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

function Screens() {
  const feeds = useBoardFeeds();
  return (
    <Board.Provider value={feeds}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: ui.bg } }} />
    </Board.Provider>
  );
}
