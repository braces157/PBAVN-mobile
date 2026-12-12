import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '../components/identity';
import { MatchList } from '../components/match-list';
import { common, feedback, IconButton, Notice, openHub, Screen, ui } from '../components/ui';
import { profile } from '../data/players';
import { useDirectory } from '../data/use-directory';
import { useFollowing } from '../data/following';
import { useScoreboard } from '../data/use-scoreboard';

export default function PlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ids, players, ready, toggle } = useFollowing();
  const board = useScoreboard();
  const directory = useDirectory();
  const history = board.matches.filter(match => match.sides.some(p => p.id === id));
  const record = directory.data?.find(p => p.id === id);
  const player = record ?? players.find(p => p.id === id) ?? history[0]?.sides.find(p => p.id === id);
  const saved = ids.has(id);
  const heading = (
    <View style={[common.header, styles.header]}>
      <IconButton label="Back" icon="arrow-left" onPress={() => router.canGoBack() ? router.back() : router.replace('/players')} />
      <Text style={[common.name, common.flex, styles.center]}>Player profile</Text>
      <View style={{ width: 48 }}>
        {player && <IconButton label="Full profile on PBA Hub" onPress={() => openHub(profile(player))} icon="open-in-new" />}
      </View>
    </View>
  );
  if (!player) return (
    <Screen detail>
      {heading}
      {directory.isPending || board.loading ? <ActivityIndicator color={ui.accent} />
        : <Notice title="Profile unavailable" text="Check your connection and try again." action="Try again"
            onPress={() => directory.refetch()} />}
    </Screen>
  );

  const subtitle = record?.subtitle.split(' · ')[0] || player.tour || (id.startsWith('pba:') ? 'PBA' : 'UMB');
  const entries = [
    { name: 'Rank', value: record?.rank ? '#' + record.rank : undefined },
    { name: 'Matches', value: record?.matches },
    { name: 'Average', value: record?.average?.toFixed(3) },
    { name: 'High run', value: record?.subtitle.match(/HR (\d+)/)?.[1] },
  ].filter(stat => stat.value != null);
  const panel = (
    <View style={styles.panel}>
      <Avatar player={player} size={94} badge />
      <Text style={[common.title, styles.center]}>{player.name}</Text>
      <Text style={[common.caption, styles.center]}>
        {[player.nation, subtitle, entries.length === 1 ? entries[0].name + ' ' + entries[0].value : '']
          .filter(Boolean).join('  ·  ')}
      </Text>
      <Pressable accessibilityRole="button" accessibilityLabel={(saved ? 'Unfollow ' : 'Follow ') + player.name}
        style={({ pressed }) => [common.button, styles.follow, saved && styles.saved, pressed && common.pressed]}
        disabled={!ready} onPress={() => { feedback(); void toggle(player); }}>
        <Icon name={saved ? 'star' : 'star-outline'} color={saved ? ui.accent : ui.bg} size={19} />
        <Text style={[common.buttonText, saved && { color: ui.white }]}>{saved ? 'Following' : 'Follow'}</Text>
      </Pressable>
      {entries.length > 1 && (
        <View style={styles.numbers}>
          {entries.map((stat, index) => (
            <View key={stat.name} style={[styles.stat, index > 0 && styles.separator]}>
              <Text style={styles.value}>{stat.value}</Text>
              <Text style={common.caption}>{stat.name}</Text>
            </View>
          ))}
        </View>
      )}
      {!history.length && !board.loading && <View style={styles.noEvents}>
        <Text style={common.caption}>No matches in the current feeds</Text>
        <Pressable style={styles.link} accessibilityRole="link" onPress={() => openHub(profile(player))}>
          <Text style={styles.linkText}>View full player record</Text>
          <Icon name="arrow-top-right" size={18} color={ui.accent} />
        </Pressable>
      </View>}
    </View>
  );
  return (
    <Screen detail>
      {heading}
      <MatchList matches={history} filter="Profile" header={panel} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingLeft: 8 },
  center: { textAlign: 'center' },
  panel: { alignItems: 'center', gap: 10 },
  follow: { minWidth: 148, marginTop: 6, borderRadius: 26 },
  saved: { backgroundColor: ui.raised },
  numbers: { width: '100%', marginTop: 12, paddingVertical: 16, backgroundColor: ui.panel,
    borderRadius: 16, flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1, alignItems: 'center', gap: 3 },
  value: { fontFamily: 'Score', fontSize: 24, color: ui.white },
  separator: { borderLeftWidth: 1, borderColor: ui.line },
  noEvents: { alignItems: 'center', marginTop: 16, paddingTop: 24, width: '100%', borderTopWidth: 1, borderTopColor: ui.line },
  link: { minHeight: 48, flexDirection: 'row', gap: 4, alignItems: 'center' },
  linkText: { color: ui.accent, fontSize: 14, fontFamily: 'InterMedium' },
});
