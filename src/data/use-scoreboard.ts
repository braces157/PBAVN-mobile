import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { pba, readFeed, umb, upcoming, type Scorecard } from './scoreboard';

function useLive(path: string, schema: typeof pba | typeof umb) {
  return useQuery({
    queryKey: [path],
    queryFn: ({ signal }) => readFeed<Scorecard[]>(path, schema, signal),
    refetchInterval: query => query.state.data?.length ? 15_000 : 60_000,
  });
}

export function useScoreboard() {
  const tour = useLive('/api/live', pba);
  const world = useLive('/api/umb/live?mode=poll', umb);
  const fixtures = useQuery({
    queryKey: ['/api/upcoming'],
    queryFn: ({ signal }) => readFeed('/api/upcoming', upcoming, signal),
    refetchInterval: 120_000,
  });

  const [refreshing, setRefreshing] = useState(false);
  async function refresh() {
    setRefreshing(true);
    try {
      await Promise.all([tour.refetch(), world.refetch(), fixtures.refetch()]);
    } finally {
      setRefreshing(false);
    }
  }

  return { tour, world, fixtures, refreshing, refresh };
}
