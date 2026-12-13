import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import calendar from '../data/competitions.json';
import { useDirectory } from '../data/use-directory';
import { common, PlayerRow, ui } from './ui';
import { openPage } from '../data/navigation';

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const full = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export function TourCalendar({ now, tour }: { now: number; tour: 'LPBA' | 'Team League' }) {
  const directory = useDirectory();
  const team = tour === 'Team League';
  const events = calendar.events.filter(e => e.tour === tour);
  const players = directory.data?.filter(p => team ? !!p.club : p.tour === tour).slice(0, 3) ?? [];
  // Tournament dates are Korean calendar days, not time-zone-adjusted match start times.
  const today = new Date(now + 9 * 3600_000).toISOString().slice(0, 10);
  const next = events.find(event => event.end >= today);
  const last = events.filter(event => event.end < today).at(-1);
  const panels = [
    { event: next, label: next && next.start <= today ? 'Current event' : team ? 'Next round' : 'Next tournament' },
    { event: last, label: team ? 'Latest round' : 'Latest tournament' },
  ];
  return (
    <View style={styles.wrap}>
      <Text accessibilityRole="header" style={common.section}>{team ? 'Team League' : 'LPBA Tour'}</Text>
      <Text style={common.caption}>No upcoming {tour} matches listed for today or tomorrow.</Text>
      {panels.map(({ event, label }) => event && (
        <Pressable key={event.id} accessibilityRole="button" onPress={() => openPage('event?id=' + event.id)}
          style={({ pressed }) => [common.card, styles.card, pressed && common.pressed]}>
          <View style={common.row}>
            <Icon name={event === next ? 'calendar-blank-outline' : 'trophy-outline'}
              color={event === next ? ui.accent : ui.yellow} size={18} />
            <Text style={[common.label, common.flex]}>{label.toUpperCase()}</Text>
            <Icon name="chevron-right" size={18} color={ui.sub} />
          </View>
          <Text style={common.name}>{event.name}</Text>
          <Text style={common.caption}>
            {day.format(Date.parse(event.start))} – {full.format(Date.parse(event.end))}
          </Text>
        </Pressable>
      ))}
      {!!players.length && (
        <View>
          <View style={common.row}>
            <Text style={[common.section, common.flex]}>{tour} players</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={'See all ' + tour + ' players'}
              style={styles.directory} onPress={() => router.navigate({ pathname: '/players', params: { tour } })}>
              <Text style={styles.link}>See all</Text>
              <Icon name="chevron-right" color={ui.accent} size={17} />
            </Pressable>
          </View>
          {players.map(player => <PlayerRow key={player.id} player={player} subtitle={team ? player.club : player.subtitle} />)}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10, paddingTop: 6 },
  card: { gap: 10, marginTop: 5 },
  directory: { flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 2 },
  link: { color: ui.accent, fontSize: 13, fontFamily: 'InterMedium' },
});
