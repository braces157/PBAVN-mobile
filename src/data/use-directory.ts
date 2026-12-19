import { saveSnapshot } from './offline';
import { useQuery } from '@tanstack/react-query';
import { directory } from './players';
import { completeDirectory } from './portraits';
import { readFeed } from './scoreboard';

export function useDirectory() {
  return useQuery({
    queryKey: ['/api/search-index'],
    queryFn: async ({ signal }) => completeDirectory(await readFeed('/api/search-index', directory, signal, undefined, saveSnapshot)),
    staleTime: 30 * 60_000,
    refetchOnWindowFocus: false,
  });
}
