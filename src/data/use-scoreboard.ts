import { useQuery } from '@tanstack/react-query';
import { createContext, useContext, useMemo, useState } from 'react';
import { mergeMatches, pba, readFeed, umb, upcoming, worldSchedule, type Scorecard } from './scoreboard';
import { enrichMatch } from './portraits';

function useLive(path: string, schema: typeof pba | typeof umb) {
  return useQuery({
    queryKey: [path],
    queryFn: async ({ signal }) => (await readFeed<Scorecard[]>(path, schema, signal)).map(enrichMatch),
    refetchInterval: query => query.state.data?.length ? 15_000 : 60_000,
  });
}

// One set of polling timers for the tabs and the open match.
export function useBoardFeeds() {
  const tour = useLive('/api/live', pba);
  const world = useLive('/api/umb/live?mode=poll', umb);
  const fixtures = useQuery({
    queryKey: ['/api/upcoming'],
    queryFn: async ({ signal }) => (await readFeed('/api/upcoming', upcoming, signal)).map(enrichMatch),
    refetchInterval: 120_000,
  });
  const schedule = useQuery({
    queryKey: ['/api/umb/live'],
    queryFn: async ({ signal }) => (await readFeed('/api/umb/live', worldSchedule, signal)).map(enrichMatch),
    refetchInterval: 300_000,
  });
  const matches = useMemo(() => mergeMatches(
    [...tour.data ?? [], ...world.data ?? []],
    [...fixtures.data ?? [], ...schedule.data ?? []],
  ), [tour.data, world.data, fixtures.data, schedule.data]);

  const [refreshing, setRefreshing] = useState(false);
  const sources = [tour, world, fixtures, schedule];
  const names = ['PBA scores', 'UMB scores', 'PBA schedule', 'UMB events'];

  async function refresh() {
    setRefreshing(true);
    try {
      await Promise.all(sources.map(source => source.refetch({ cancelRefetch: false })));
    } finally {
      setRefreshing(false);
    }
  }

  return {
    matches, refreshing, refresh,
    updatedAt: Math.max(...sources.map(source => source.dataUpdatedAt)),
    loading: sources.some(source => source.isPending),
    errors: names.filter((_, i) => sources[i].isError),
    stale: (match: Scorecard) => match.state === 'live'
      ? (match.tour === 'UMB' ? world : tour).isError
      : (match.tour === 'UMB' ? schedule : fixtures).isError,
  };
}

export const Board = createContext<ReturnType<typeof useBoardFeeds> | null>(null);
export function useScoreboard() {
  const board = useContext(Board);
  if (!board) throw new Error('Missing scoreboard');
  return board;
}
