import { saveSnapshot } from './offline';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { guide, guidePath } from './guide';
import { readFeed } from './scoreboard';

export function useGuide(target: string) {
  const focused = useIsFocused();
  return useQuery({
    queryKey: ['guide', target],
    queryFn: ({ signal }) => readFeed(guidePath(target), guide, signal, 45_000, saveSnapshot),
    enabled: !!target && focused,
    placeholderData: keepPreviousData,
    staleTime: query => (query.state.data?.refresh ?? 300) * 1000,
    refetchInterval: query => {
      const seconds = query.state.data?.refresh;
      return seconds ? seconds * 1000 : false;
    },
    refetchOnWindowFocus: true,
  });
}
