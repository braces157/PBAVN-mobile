import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { IconButton, Notice, PlayerRow, Screen, common, openHub, ui } from '../components/ui';
import { matchDate, matchTime, ScorePanel } from '../components/matches';
import { Reminder } from '../components/reminder';
import { useScoreboard } from '../data/use-scoreboard';
import { scorePath } from '../data/navigation';
import { Shortcuts } from '../components/shortcuts';
import type { Scorecard } from '../data/scoreboard';

function back() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

function Comparison({ match }: { match: Scorecard }) {
  const [a,b] = match.sides;
  const stats = [
    { label: 'Average', left: a.average, right: b.average, precision: 3 },
    { label: 'High run', left: a.highRun, right: b.highRun },
    { label: 'Innings', left: a.innings, right: b.innings },
    { label: 'Current run', left: a.run, right: b.run },
  ].filter(row => row.left != null || row.right != null);
  if (!stats.length && !match.sets?.length) return null;
  return (
    <View style={styles.block}>
      <Text style={common.section}>Match stats</Text>
      <View style={[common.card, styles.stats]}>
        <View style={styles.spread}>
          {[a,b].map((p,i) => <View key={i} style={[styles.key, i === 1 && styles.reverse]}>
            <View style={[styles.dot, { backgroundColor: i ? ui.yellow : ui.accent }]} />
            <Text style={styles.keyText} numberOfLines={1}>{p.name}</Text>
          </View>)}
        </View>
        {stats.map(({ label, left, right, precision = 0 }) => {
          const sum = (left ?? 0) + (right ?? 0);
          return (
            <View key={label} style={styles.stat}>
              <View style={styles.spread}>
                <Text style={styles.value}>{left?.toFixed(precision) ?? '–'}</Text>
                <Text style={common.caption}>{label}</Text>
                <Text style={[styles.value, styles.end]}>{right?.toFixed(precision) ?? '–'}</Text>
              </View>
              {left != null && right != null && sum > 0 && (
                <View style={styles.bar}>
                  {left > 0 && <View style={[styles.fill, { flex: left, backgroundColor: ui.accent }]} />}
                  {right > 0 && <View style={[styles.fill, { flex: right, backgroundColor: ui.yellow }]} />}
                </View>
              )}
            </View>
          );
        })}
        {!!match.sets?.length && <View style={styles.sets}>
          {match.sets.map(([left, right], i) => (
            <View style={styles.spread} key={i}>
              <Text style={[styles.value, left > right && { color: ui.accent }]}>{left}</Text>
              <Text style={common.caption}>Set {i + 1}</Text>
              <Text style={[styles.value, styles.end, right > left && { color: ui.yellow }]}>{right}</Text>
            </View>
          ))}
        </View>}
      </View>
    </View>
  );
}

export default function MatchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { matches, loading, stale, errors, refresh, refreshing, updatedAt } = useScoreboard();
  const match = matches.find(item => item.id === id);
  const missing = errors.length > 0;
  const header = (
    <View style={[common.header, styles.header]}>
      <IconButton label="Back" icon="arrow-left" onPress={back} />
      <Text style={[common.name, common.flex, styles.center]}>Match centre</Text>
      <IconButton label="Refresh match" icon="refresh" onPress={refresh} disabled={refreshing} />
    </View>
  );
  if (!match) return (
    <Screen detail>
      {header}
      <View style={common.content}>
        {loading ? <ActivityIndicator color={ui.accent} /> :
          <Notice title={missing ? 'Match unavailable' : 'The match list has changed'}
            text={missing ? 'One or more feeds could not be reached.' : 'Return to Matches for the latest scores.'}
            action={missing ? 'Try again' : 'Go to matches'} onPress={missing ? refresh : () => router.replace('/')} />}
      </View>
    </Screen>
  );

  const isStale = stale(match);
  const path = scorePath(match);
  const label = path.startsWith('event?') ? 'Tournament & draw' : path.startsWith('teams') ? 'Team fixtures'
    : path.startsWith('schedule') || path.startsWith('calendar') ? 'Full schedule' : 'Full scorecard';
  const [first, second] = match.sides.map(side => side.id.startsWith('pba:') ? side.id.slice(4) : '');
  const active = !match.paused && match.sides.find(side => side.active);
  const winner = match.sides.find(side => side.won);
  const summary = match.state === 'final' && winner ? winner.name + ' won'
    : active ? active.name + ' at the table'
    : match.start ? matchDate(match.start) + ' · ' + matchTime(match.start) + ' local time'
    : match.state === 'scheduled' ? 'Time to be confirmed' : '';
  return (
    <Screen detail>
      {header}
      <ScrollView contentContainerStyle={[common.content, styles.body]} showsVerticalScrollIndicator={false}>
        <View style={styles.info}>
          {match.event && <Text style={[common.section, styles.center]}>{match.event}</Text>}
          <ScorePanel match={match} stale={isStale} now={updatedAt} detail />
          {isStale ? <Text style={[styles.note, { color: ui.yellow }]}>Updates unavailable · Last known scores</Text>
            : !!summary && <View style={styles.centerRow}>
                <Icon name={winner ? 'trophy-outline' : active ? 'billiards' : 'clock-outline'} size={16}
                  color={winner ? ui.yellow : ui.sub} />
                <Text style={styles.note}>{summary}</Text>
              </View>}
        </View>
        <Reminder key={match.id} match={match} stale={isStale} />
        <Shortcuts links={[[label, path], ['Head to head', first && second && 'compare?a=' + first + '&b=' + second],
          ['Watch live', match.watch]]} />
        <Comparison match={match} />
        <View style={styles.block}>
          <Text style={common.section}>{match.tour === 'Team League' ? 'Teams' : 'Players'}</Text>
          <View>
            {match.sides.map((side, index) => <PlayerRow key={index} player={side} subtitle={match.tour} />)}
          </View>
        </View>
        <Pressable accessibilityRole="link" style={[common.button, styles.more]} onPress={() => openHub(match.path)}>
          <Text style={[common.buttonText, { color: ui.white }]}>Open on PBA Hub</Text>
          <Icon name="open-in-new" color={ui.accent} size={18} />
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingLeft: 8 },
  body: { gap: 22 },
  info: { gap: 13 },
  block: { gap: 11 },
  center: { textAlign: 'center' },
  centerRow: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' },
  note: { ...common.caption, textAlign: 'center', flexShrink: 1 },
  spread: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  key: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  reverse: { flexDirection: 'row-reverse' },
  keyText: { fontFamily: 'InterMedium', fontSize: 12, color: ui.white, flexShrink: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  stats: { gap: 16 },
  stat: { gap: 7 },
  value: { fontFamily: 'InterBold', fontSize: 15, color: ui.white, flex: 1, fontVariant: ['tabular-nums'] },
  end: { textAlign: 'right' },
  bar: { flexDirection: 'row', gap: 4 },
  fill: { height: 5, borderRadius: 4 },
  sets: { gap: 12, paddingTop: 14, borderTopColor: ui.line, borderTopWidth: 1 },
  more: { backgroundColor: ui.raised },
});
