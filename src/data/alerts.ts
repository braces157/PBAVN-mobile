import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { daily, dayOf, type Fixture } from './agenda';
import {
  AndroidImportance, cancelScheduledNotificationAsync, getAllScheduledNotificationsAsync,
  getPermissionsAsync, requestPermissionsAsync, SchedulableTriggerInputTypes,
  scheduleNotificationAsync, setNotificationChannelAsync, setNotificationHandler,
} from 'expo-notifications';
export const channelId = 'match-reminders';
setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

export async function requestPermission() {
  if (Platform.OS === 'android') {
    await setNotificationChannelAsync(channelId, {
      name: 'Match reminders', importance: AndroidImportance.DEFAULT,
    });
  }
  const previous = await getPermissionsAsync();
  if (previous.granted) return true;
  return previous.canAskAgain && (await requestPermissionsAsync()).granted;
}

const prefix = 'pbavn-daily:';
const ledger = 'pbavn.daily.times';
let queue = Promise.resolve();
export function serialize(work:()=>Promise<void>) {
  const next = queue.then(work);
  queue = next.catch(() => {});
  return next;
}

export async function syncAlerts(fixtures:Fixture[], enabled:boolean) {
  const now = Date.now();
  const all = await getAllScheduledNotificationsAsync();
  const pending = all.filter(n => n.identifier.startsWith(prefix));
  const times: number[] = JSON.parse(await AsyncStorage.getItem(ledger) ?? '[]');
  const elapsed = times.filter(t => t <= now && dayOf(t) === dayOf(now));
  const manual = all.filter(n => n.identifier.startsWith('pbavn:'))
    .map(n => Number(n.content.data?.start ?? n.content.data?.at));
  const wanted = enabled ? daily(fixtures,now,[...elapsed,...manual]) : [];
  const keep = new Set<string>();
  for (const item of pending) {
    const f = wanted.find(f => prefix + dayOf(f.at) === item.identifier);
    if (f && item.content.data?.matchId === f.id && item.content.data?.at === f.at && item.content.title === f.title) {
      keep.add(item.identifier);
    } else await cancelScheduledNotificationAsync(item.identifier);
  }
  await AsyncStorage.setItem(ledger, JSON.stringify([...elapsed,...wanted.map(f => f.at)]));
  for (const f of wanted) {
    const identifier = prefix + dayOf(f.at);
    if (keep.has(identifier) || f.at <= Date.now()) continue;
    await scheduleNotificationAsync({
      identifier,
      content: { title:f.title, body:f.tour + ' · Scheduled to start now', data:{at:f.at,matchId:f.id} },
      trigger: { type:SchedulableTriggerInputTypes.DATE, date:new Date(f.at), channelId },
    });
  }
}

export async function supersedeDaily(start:number) {
  const id = prefix + dayOf(start);
  if ((await getAllScheduledNotificationsAsync()).some(item => item.identifier === id)) {
    await cancelScheduledNotificationAsync(id);
  }
}
