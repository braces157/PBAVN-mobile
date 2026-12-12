import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { BarlowSemiCondensed_700Bold } from '@expo-google-fonts/barlow-semi-condensed/700Bold';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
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
  const [loaded, error] = useFonts({
    ...Icon.font,
    Inter: Inter_400Regular,
    InterMedium: Inter_600SemiBold,
    InterBold: Inter_700Bold,
    Score: BarlowSemiCondensed_700Bold,
  });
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
          <Screens ready={loaded || !!error} />
        </FollowingProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

function Screens({ ready }: { ready: boolean }) {
  const feeds = useBoardFeeds();
  if (!ready) return null;
  return (
    <Board.Provider value={feeds}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: ui.bg } }} />
    </Board.Provider>
  );
}
