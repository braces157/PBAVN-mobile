import { restored } from './snapshots';
import { saveSnapshot } from './offline';
import { useQuery } from '@tanstack/react-query';
import { createContext, useContext, useMemo, useState } from 'react';
import { mergeMatches, pba, readFeed, umb, upcoming, worldSchedule, type Scorecard } from './scoreboard';
import { enrichMatch } from './portraits';
import { completedMatches, guide, guidePath, type Guide } from './guide';

const toCards = (page: Guide) => completedMatches(page).map(enrichMatch);
function useResults(target: string, interval: number) {
  // Share the schedule cache. Historical requests never block a live score or fixture.
  return useQuery({
    queryKey:['guide',target],
    queryFn:({signal}) => readFeed(guidePath(target),guide,signal,45_000, saveSnapshot),
    select:toCards,staleTime:interval,refetchInterval:interval,refetchOnWindowFocus:true,
  });
}

function useLive(path: string, schema: typeof pba | typeof umb) {
  return useQuery({
    queryKey: [path],
    queryFn: async ({ signal }) => (await readFeed<Scorecard[]>(path, schema, signal)).map(enrichMatch),
    refetchInterval: query => query.state.data?.length ? 15_000 : 60_000,
  });
}

// One set of polling timers for the tabs and the open match.
export function useBoardFeeds() {
  const [opened] = useState(Date.now);
  const tour = useLive('/api/live', pba);
  const world = useLive('/api/umb/live?mode=poll', umb);
  const today = useResults('schedule',120_000);
  const previous = useResults('schedule?day=latest',900_000);
  const fixtures = useQuery({
    queryKey: ['/api/upcoming'],
    queryFn: async ({ signal }) => (await readFeed('/api/upcoming', upcoming, signal, undefined, saveSnapshot)).map(enrichMatch),
    refetchInterval: 120_000,
  });
  const schedule = useQuery({
    queryKey: ['/api/umb/live'],
    queryFn: async ({ signal }) => (await readFeed('/api/umb/live', worldSchedule, signal, undefined, saveSnapshot)).map(enrichMatch),
    refetchInterval: 300_000,
  });
  const matches = useMemo(() => mergeMatches(
    [...tour.data ?? [], ...world.data ?? []],
    [...fixtures.data ?? [], ...today.data ?? [], ...previous.data ?? [], ...schedule.data ?? []],
  ), [tour.data, world.data, fixtures.data, schedule.data,today.data,previous.data]);

  const [refreshing, setRefreshing] = useState(false);
  const primary = [tour, world, fixtures, schedule];
  const sources = [...primary,today,previous];
  const names = ['PBA scores', 'UMB scores', 'PBA schedule', 'UMB events','PBA results','PBA archives'];

  async function refresh() {
    setRefreshing(true);
    try {
      await Promise.all(sources.map(source => source.refetch({ cancelRefetch: false })));
    } finally {
      setRefreshing(false);
    }
  }

  function stale(match: Scorecard) {
    if (match.state === 'live') return (match.tour === 'UMB' ? world : tour).isError;
    if (match.state === 'final' && match.tour !== 'UMB') return false;
    const source = match.tour === 'UMB' ? schedule : fixtures;
    return source.isError || source.dataUpdatedAt === restored;
  }

  return {
    matches, refreshing, refresh,
    scheduleReady: [fixtures,schedule].every(q => q.isError || q.dataUpdatedAt > restored)
      && (!!fixtures.data || !!schedule.data),
    saved: sources.some(q => q.dataUpdatedAt === restored),
    updatedAt: Math.max(opened,...sources.map(source => source.dataUpdatedAt)),
    loading: primary.some(source => source.isPending),
    errors: names.filter((_, i) => sources[i].isError),
    stale,
  };
}

export const Board = createContext<ReturnType<typeof useBoardFeeds> | null>(null);
export function useScoreboard() {
  const board = useContext(Board);
  if (!board) throw new Error('Missing scoreboard');
  return board;
}
