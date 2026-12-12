import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import {
  AndroidImportance, cancelScheduledNotificationAsync, getAllScheduledNotificationsAsync,
  getPermissionsAsync, requestPermissionsAsync, SchedulableTriggerInputTypes,
  scheduleNotificationAsync, setNotificationChannelAsync, setNotificationHandler,
} from 'expo-notifications';
import { useEffect, useState } from 'react';
import { Alert, AppState, Platform, Pressable, Text } from 'react-native';
import { reminderAt, type Scorecard } from '../data/scoreboard';
import { matchTime } from './matches';
import { common, ui } from './ui';

const channelId = 'match-reminders';
setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

async function requestPermission() {
  if (Platform.OS === 'android') {
    await setNotificationChannelAsync(channelId, {
      name: 'Match reminders', importance: AndroidImportance.DEFAULT,
    });
  }
  const previous = await getPermissionsAsync();
  if (previous.granted) return true;
  return previous.canAskAgain && (await requestPermissionsAsync()).granted;
}

export function Reminder({ match, stale }: { match: Scorecard; stale: boolean }) {
  const id = 'pbavn:' + match.id;
  const [saved, setSaved] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    let current = true;
    async function read() {
      try {
        const list = await getAllScheduledNotificationsAsync();
        const time = list.find(item => item.identifier === id)?.content.data?.at;
        if (current) setSaved(typeof time === 'number' ? time : null);
      } catch {
        // Some clients cannot report pending notifications. Scheduling uses a stable ID.
      } finally {
        if (current) setReady(true);
      }
    }
    void read();
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') {
        setNow(Date.now());
        void read();
      }
    });
    return () => { current = false; clearInterval(timer); listener.remove(); };
  }, [id]);

  const time = reminderAt(match, now);
  const enabled = !!saved && saved > now;
  if (!enabled && (!time || stale)) return null;

  async function toggle() {
    if (busy) return;
    setBusy(true);
    try {
      if (enabled) {
        await cancelScheduledNotificationAsync(id);
        setSaved(null);
        return;
      }
      if (!(await requestPermission())) {
        Alert.alert('Notifications are off', 'Allow notifications in system settings to get match reminders.');
        return;
      }
      const at = reminderAt(match, Date.now());
      if (!at) return;
      await scheduleNotificationAsync({
        identifier: id,
        content: {
          title: match.sides.map(p => p.name).join(' vs '),
          body: [match.label, match.detail, 'Scheduled for ' + matchTime(match.start)].filter(Boolean).join(' · '),
          data: { at, matchId: match.id },
        },
        trigger: { type: SchedulableTriggerInputTypes.DATE, date: new Date(at), channelId },
      });
      setSaved(at);
    } catch {
      Alert.alert('Couldn’t update reminder', 'Check notification settings and try again.');
    } finally {
      setBusy(false);
    }
  }

  const label = enabled ? 'Cancel reminder · ' + matchTime(saved)
    : time === match.start ? 'Remind me at start' : 'Remind me 15 min before';
  return (
    <Pressable accessibilityRole="button" onPress={toggle} disabled={busy || !ready}
      style={[common.button, enabled && { backgroundColor: ui.raised }, (busy || !ready) && common.pressed]}>
      <Icon name={enabled ? 'bell-check' : 'bell-ring-outline'} color={enabled ? ui.accent : ui.bg} size={20} />
      <Text style={[common.buttonText, enabled && { color: ui.white }]}>{label}</Text>
    </Pressable>
  );
}
