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
import { playerStats } from '../data/navigation';
import { Shortcuts } from '../components/shortcuts';
import { useGuide } from '../data/use-guide';
import { GuideRow } from '../components/guide-rows';

function PlayerSnapshot({ id, recent }: { id: string; recent:boolean }) {
  const { data, isPending } = useGuide(playerStats(id));
  if (isPending) return <ActivityIndicator accessibilityLabel="Loading player statistics" color={ui.accent} />;
  if (!data) return null;
  const career = data.sections.find(s => s.title === 'Career');
  const season = data.sections.find(s => s.title.endsWith(' season'));
  const results = data.sections.find(s => s.title === 'Tour results' || s.title === 'Recent matches')?.rows.slice(0,3);
  const stats = (season ?? career)?.rows;
  const matches = stats?.find(r => r.title === 'Matches')?.value;
  const numbers = ['Record','Average','High run'].map(key => stats?.find(r => r.title === key)).filter(Boolean);
  return (
    <View style={styles.snapshot}>
      {!!numbers.length && <>
        <View style={common.row}>
          <Text style={[common.section,common.flex]}>{season?.title ?? 'Career'}</Text>
          {!!matches && <Text style={common.caption}>{matches}{matches === '1' ? ' match' : ' matches'}</Text>}
        </View>
        <View style={styles.numbers}>
          {numbers.map((stat,i) => stat && (
            <View key={stat.title} style={[styles.stat,stat.title === 'Record' && styles.wide,i > 0 && styles.separator]}>
              <Text style={styles.compact}>{stat.value}</Text>
              <Text style={common.caption}>{stat.title}</Text>
            </View>
          ))}
        </View>
      </>}
      {recent && !!results?.length && <>
        <Text style={common.section}>{id.startsWith('umb:') ? 'Recent matches' : 'Recent tournaments'}</Text>
        <View>{results.map((row,i) => <GuideRow key={i} item={row} kind={undefined}
          first={!i} last={i === results.length-1} />)}</View>
      </>}
    </View>
  );
}

export default function PlayerScreen() {
  const { id, name, nation, photo } = useLocalSearchParams<{ id:string; name?:string; nation?:string; photo?:string }>();
  const { ids, players, ready, toggle } = useFollowing();
  const board = useScoreboard();
  const directory = useDirectory();
  const history = board.matches.filter(match => match.sides.some(p => p.id === id));
  const record = directory.data?.find(p => p.id === id);
  const player = record ?? players.find(p => p.id === id) ?? history[0]?.sides.find(p => p.id === id)
    ?? (name ? {id,name,nation,photo,tour:undefined} : undefined);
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
      {entries.length > 1 && !!history.length && (
        <View style={styles.numbers}>
          {entries.map((stat, index) => (
            <View key={stat.name} style={[styles.stat, index > 0 && styles.separator]}>
              <Text style={styles.value}>{stat.value}</Text>
              <Text style={common.caption}>{stat.name}</Text>
            </View>
          ))}
        </View>
      )}
      {record?.club && <Text style={common.caption}>{record.club}</Text>}
      <Shortcuts links={[
        ['Full statistics', playerStats(id)],
        ['History', id.startsWith('pba:') ? playerStats(id) + '&view=history' : undefined],
        ['Compare', id.startsWith('pba:') ? 'duel?a=' + id.slice(4) : undefined],
      ]} />
      {(!history.length || id.startsWith('pba:')) && <PlayerSnapshot id={id} recent={!history.length} />}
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
  snapshot: { width:'100%', marginTop:12, gap:12 },
  wide: { flex:1.6 },
  compact: { fontFamily:'Score', fontSize:21, color:ui.white, textAlign:'center' },
  follow: { minWidth: 148, marginTop: 6, borderRadius: 26 },
  saved: { backgroundColor: ui.raised },
  numbers: { width: '100%', paddingVertical: 16, backgroundColor: ui.panel,
    borderRadius: 16, flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1, alignItems: 'center', gap: 3 },
  value: { fontFamily: 'Score', fontSize: 24, color: ui.white },
  separator: { borderLeftWidth: 1, borderColor: ui.line },
});
