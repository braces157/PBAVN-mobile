import { useQuery } from '@tanstack/react-query';
import { directory } from './players';
import { enrichDirectory } from './portraits';
import { readFeed } from './scoreboard';

export function useDirectory() {
  return useQuery({
    queryKey: ['/api/search-index'],
    queryFn: async ({ signal }) => (await readFeed('/api/search-index', directory, signal)).map(enrichDirectory),
    staleTime: 30 * 60_000,
    refetchOnWindowFocus: false,
  });
}
