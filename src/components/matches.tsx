import { memo } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View, type TextStyle } from 'react-native';
import { site, type Fixture, type Scorecard } from '../data/scoreboard';

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export async function openHub(path: string) {
  try {
    const url = new URL(path, site);
    if (url.origin !== new URL(site).origin) throw new Error('Unexpected destination');
    await Linking.openURL(url.href);
  } catch {
    Alert.alert('Could not open PBA Hub', 'Try again in your browser.');
  }
}

export const LiveMatch = memo(function LiveMatch({ match, stale }: { match: Scorecard; stale: boolean }) {
  return (
    <Pressable accessibilityRole="link" onPress={() => openHub(match.path)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.heading}>
        <Text style={[styles.status, (stale || match.paused) && styles.muted]}>
          {stale ? 'LAST SCORE' : match.paused ? 'PAUSED' : 'LIVE'}
        </Text>
        <Text style={styles.caption}>{[match.label, match.detail].filter(Boolean).join(' · ')}</Text>
      </View>
      <View style={styles.row}>
        <View style={styles.flex} />
        {match.series && <Text style={styles.column}>{match.series}</Text>}
        <Text style={styles.column}>Pts</Text>
      </View>
      {match.sides.map((side, i) => (
        <View key={i} style={styles.row}>
          <View style={[styles.dot, side.active && !stale && !match.paused && styles.turn]} />
          <Text style={[styles.name, styles.flex]} numberOfLines={2}>{side.name}</Text>
          {match.series && <Text style={styles.wins}>{side.wins}</Text>}
          <Text style={styles.score}>{side.points ?? '–'}</Text>
        </View>
      ))}
    </Pressable>
  );
});

export const ScheduleRow = memo(function ScheduleRow({ fixture }: { fixture: Fixture }) {
  const { start, sides, round, href, iso } = fixture;
  return (
    <Pressable accessibilityRole="link" onPress={() => openHub(href)}
      style={({ pressed }) => [styles.fixture, pressed && styles.pressed]}>
      <View style={styles.date}>
        <Text style={styles.time}>{start === null ? 'TBD' : clock.format(start)}</Text>
        <Text style={styles.caption}>{start === null ? `${iso.slice(5)} KST` : day.format(start)}</Text>
      </View>
      <View style={[styles.flex, styles.names]}>
        {!!round && <Text style={styles.caption}>{round}</Text>}
        {sides.map((side, i) => <Text key={i} style={styles.name}>{side.name}</Text>)}
      </View>
      <Text style={styles.arrow}>›</Text>
    </Pressable>
  );
});

const numeric: TextStyle = { fontVariant: ['tabular-nums'], color: '#FAFAFA' };
const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { backgroundColor: '#17191F', borderRadius: 18, marginTop: 12, padding: 16 },
  heading: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginBottom: 6 },
  status: { color: '#5DE4AE', fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  muted: { color: '#E9BD72' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  turn: { backgroundColor: '#5DE4AE' },
  column: { width: 50, color: '#ADB3C3', fontSize: 12, textAlign: 'right' },
  wins: { ...numeric, width: 50, fontSize: 19, color: '#AECDFD', textAlign: 'right' },
  score: { ...numeric, width: 50, fontSize: 28, fontWeight: '800', textAlign: 'right' },
  name: { color: '#FAFAFA', fontSize: 16, fontWeight: '600' },
  fixture: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, gap: 16,
    borderBottomColor: '#292B33', borderBottomWidth: StyleSheet.hairlineWidth },
  date: { alignItems: 'center', minWidth: 56, gap: 3 },
  time: { ...numeric, fontSize: 17, fontWeight: '700', color: '#95BCFF' },
  caption: { color: '#ADB3C3', fontSize: 13 },
  names: { gap: 4, paddingLeft: 16, borderLeftWidth: 1, borderLeftColor: '#31343E' },
  arrow: { color: '#9098AB', fontSize: 25 },
  pressed: { opacity: 0.6 },
});
