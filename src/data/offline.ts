import AsyncStorage from '@react-native-async-storage/async-storage';
import type { QueryClient } from '@tanstack/react-query';
import { guide } from './guide';
import { directory } from './players';
import { completeDirectory, enrichMatch } from './portraits';
import { site, upcoming, worldSchedule } from './scoreboard';
import { cacheable, restored, retain } from './snapshots';

const prefix = 'pbavn.cache.v1:' + site + ':';
let entries: {key:string; time:number; size:number}[] = [];
let writes = Promise.resolve();

export function saveSnapshot(path: string, raw: unknown) {
  if (!cacheable(path, raw)) return;
  const key = prefix + path;
  const time = Date.now();
  const value = JSON.stringify({ time, raw });
  if (value.length > 500_000) return;
  writes = writes.then(async () => {
    await AsyncStorage.setItem(key, value);
    const all = [{key, time, size:value.length}, ...entries.filter(e => e.key !== key)];
    entries = retain(all, Date.now());
    const expired = all.filter(e => !entries.includes(e)).map(e => e.key);
    if (expired.length) await AsyncStorage.multiRemove(expired);
  }).catch(() => {}); // Storage failures must not fail successful network requests.
}

export async function restoreSnapshots(client: QueryClient) {
  const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith(prefix));
  const records = await AsyncStorage.multiGet(keys);
  const valid = records.flatMap(([key,value]) => {
    if (!value) return [];
    try {
      const {time,raw} = JSON.parse(value);
      const path = key.slice(prefix.length);
      if (!Number.isFinite(time) || !cacheable(path,raw)) return [];
      const queryKey = path.startsWith('/api/mobile/') ? ['guide',path.slice(12)] : [path];
      const data = path === '/api/search-index' ? completeDirectory(directory.parse(raw))
        : path === '/api/upcoming' ? upcoming.parse(raw).map(enrichMatch)
        : path === '/api/umb/live' ? worldSchedule.parse(raw).map(enrichMatch)
        : guide.parse(raw);
      return [{key,time,size:value.length,queryKey,data}];
    } catch { return []; }
  });
  entries = retain(valid, Date.now());
  for (const entry of valid) {
    if (entries.includes(entry) && !client.getQueryData(entry.queryKey)) {
      client.setQueryData(entry.queryKey,entry.data,{updatedAt:restored});
    }
  }
  const expired = keys.filter(key => !entries.some(e => e.key === key));
  if (expired.length) await AsyncStorage.multiRemove(expired);
}
