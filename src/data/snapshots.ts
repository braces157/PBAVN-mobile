export const restored = 1; // Force revalidation on mount.

export function cacheable(path: string, raw: unknown) {
  if (['/api/upcoming','/api/search-index','/api/umb/live'].includes(path)) return true;
  return ['schedule','rankings','calendar','records','teams','world-schedule']
    .some(topic => path.split('?')[0] === '/api/mobile/' + topic)
    && !!raw && typeof raw === 'object' && !('partial' in raw && raw.partial);
}

export function retain<T extends {time:number; size:number}>(entries:T[], now:number) {
  let size = 0;
  return entries.sort((a,b) => b.time - a.time).filter(entry => {
    if (entry.time > now || now - entry.time > 7 * 86400_000 || entry.size > 500_000) return false;
    if (size + entry.size > 1_800_000) return false;
    size += entry.size;
    return true;
  }).slice(0, 24);
}
