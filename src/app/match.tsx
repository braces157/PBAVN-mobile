import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Screen, IconButton, common, Notice, openHub, PlayerRow, ui } from '../components/ui';
import { matchDate, matchTime } from '../components/matches';
import { Reminder } from '../components/reminder';
import { useScoreboard } from '../data/use-scoreboard';

function back() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function MatchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { matches, loading, stale, errors, refresh, refreshing } = useScoreboard();
  const match = matches.find(item => item.id === id);
  const missing = errors.length > 0;
  const header = (
    <View style={common.header}>
      <IconButton label="Back" icon="arrow-left" onPress={back} />
      <Text style={[common.section, common.flex]}>Match centre</Text>
      <IconButton label="Refresh match" icon="refresh" color={ui.sub} onPress={refresh} disabled={refreshing} />
    </View>
  );
  if (!match) return (
    <Screen detail>
      {header}
      <View style={common.content}>
        {loading ? <ActivityIndicator color={ui.blue} /> :
          <Notice title={missing ? 'Match unavailable' : 'The match list has changed'}
            text={missing ? 'One or more feeds could not be reached.' : 'Return to Matches for the latest scores.'}
            action={missing ? 'Try again' : 'Go to matches'} onPress={missing ? refresh : () => router.replace('/')} />}
      </View>
    </Screen>
  );

  const [a, b] = match.sides;
  const scheduled = match.state === 'scheduled';
  const isStale = stale(match);
  const status = isStale ? 'LAST UPDATE' : scheduled ? 'SCHEDULED' :
    match.state === 'final' ? 'FINAL' : match.paused ? 'ON BREAK' : 'LIVE';
  const stats = [
    { label: match.series, values: [a.wins, b.wins] },
    { label: 'Average', values: [a.average?.toFixed(3), b.average?.toFixed(3)] },
    { label: 'High run', values: [a.highRun, b.highRun] },
    ...(match.sets ?? []).map((values, i) => ({ label: 'Set ' + (i + 1), values })),
  ].filter(row => row.label && row.values.some(n => n != null));
  return (
    <Screen detail>
      {header}
      <ScrollView contentContainerStyle={[common.content, styles.body]}>
        <View style={[common.card, styles.panel]}>
          <Text style={[common.label, { color: isStale ? ui.yellow : ui.blue }]}>{status}</Text>
          <Text style={styles.competition}>{[match.label, match.detail].filter(Boolean).join(' · ')}</Text>
          {!!match.event && <Text style={styles.center}>{match.event}</Text>}
          <View style={styles.scoreline}>
            <Text style={styles.name}>{a.name}</Text>
            <Text style={styles.score}>{scheduled ? 'vs' : (a.points ?? '–') + ' : ' + (b.points ?? '–')}</Text>
            <Text style={styles.name}>{b.name}</Text>
          </View>
          {match.start !== null && <Text style={styles.center}>
            {matchDate(match.start)} · {matchTime(match.start)} local time
          </Text>}
          {scheduled && !match.start && <Text style={styles.center}>Time to be confirmed</Text>}
          {isStale && <Text style={styles.center}>Updates are unavailable. Showing the last data received.</Text>}
        </View>
        <Reminder key={match.id} match={match} stale={isStale} />
        <View>
          <Text style={common.section}>{match.series === 'Games' ? 'Teams' : 'Players'}</Text>
          {match.sides.map((side, index) => <PlayerRow key={index} player={side} subtitle={match.tour} />)}
        </View>
        {!!stats.length && <View style={common.card}>
          <View style={styles.stat}>
            <Text style={[common.caption, common.flex]} numberOfLines={1}>{a.name}</Text>
            <Text style={[common.caption, common.flex, { textAlign: 'right' }]} numberOfLines={1}>{b.name}</Text>
          </View>
          {stats.map(row => <View style={styles.stat} key={row.label}>
            <Text style={common.name}>{row.values[0] ?? '–'}</Text>
            <Text style={common.caption}>{row.label}</Text>
            <Text style={common.name}>{row.values[1] ?? '–'}</Text>
          </View>)}
        </View>}
        <Pressable accessibilityRole="link" style={[common.button, styles.more]} onPress={() => openHub(match.path)}>
          <Text style={common.buttonText}>Open on PBA Hub</Text>
          <Icon name="open-in-new" color={ui.blue} size={18} />
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { gap: 18 },
  panel: { alignItems: 'center', gap: 7, paddingVertical: 24 },
  competition: { ...common.section, textAlign: 'center' },
  center: { ...common.caption, textAlign: 'center' },
  scoreline: { flexDirection: 'row', alignItems: 'center', width: '100%', gap: 10, marginVertical: 16 },
  name: { ...common.name, flex: 1, textAlign: 'center' },
  score: { fontSize: 23, color: ui.white, fontWeight: '800', fontVariant: ['tabular-nums'] },
  stat: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 9 },
  more: { backgroundColor: ui.raised },
});
