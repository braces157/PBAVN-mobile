import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Switch, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MatchList } from '../../components/match-list';
import { PlayerStrip } from '../../components/player-strip';
import { common, Filters, IconButton, Notice, PlayerRow, Screen, ui } from '../../components/ui';
import { useFollowing } from '../../data/following';
import { useMatchUpdates } from '../../data/match-updates';
import { enrichPlayer } from '../../data/portraits';
import { useScoreboard } from '../../data/use-scoreboard';

const options = ['Matches', 'Players'] as const;
const findPlayers = () => router.navigate('/players');

export default function Following() {
  const [filter, setFilter] = useState<typeof options[number]>('Matches');
  const [selected, setSelected] = useState('');
  const { players, ids, ready } = useFollowing();
  const alerts = useMatchUpdates();
  const { matches } = useScoreboard();
  const current = ids.has(selected) ? selected : '';
  const saved = matches.filter(m => m.sides.some(p => current ? p.id === current : ids.has(p.id)));
  const suggestions = [...new Map(matches.flatMap(m => m.sides).filter(p => p.id).map(p => [p.id, p])).values()].slice(0, 5);
  const list = players.map(enrichPlayer);
  return (
    <Screen>
      <View style={common.header}>
        <Text style={[common.title, common.flex]}>Following</Text>
        {!!players.length && <IconButton icon="account-plus-outline" label="Find players" color={ui.accent} onPress={findPlayers} />}
      </View>
      {Platform.OS !== 'web' && (!!players.length || alerts.enabled) && (
        <View style={styles.alerts}>
          <View style={common.flex}>
            <Text style={common.section}>Daily match alert</Text>
            <Text style={common.caption}>{alerts.failed ? 'Couldn’t sync alerts. Reopen the app to retry.'
              : 'Once a day at the first scheduled start. Open the app to update fixtures.'}</Text>
          </View>
          <Switch accessibilityLabel="Daily match alert" disabled={alerts.busy} value={alerts.enabled}
            trackColor={{true:ui.accent}} onValueChange={alerts.toggle} />
        </View>
      )}
      {!ready ? <ActivityIndicator color={ui.accent} /> : !players.length ? (
        <ScrollView contentContainerStyle={common.content}>
          <Notice title="Follow your first player" icon="star-outline" action="Find players" onPress={findPlayers}
            text="Tap a star to bring that player’s fixtures and results here." />
          {!!suggestions.length && <Text style={styles.suggested}>From the match centre</Text>}
          {suggestions.map(player => <PlayerRow key={player.id} player={player} />)}
        </ScrollView>
      ) : (
        <>
          <Filters options={options} value={filter} onPick={setFilter} />
          {filter === 'Matches'
            ? <MatchList matches={saved} filter="Following" header={
                list.length > 1 ? <PlayerStrip players={list} selected={current}
                  onSelect={p => setSelected(current === p.id ? '' : p.id)} /> :
                  <PlayerRow player={list[0]} />
              } />
            : <FlatList data={list} keyExtractor={item => item.id} contentContainerStyle={common.content}
                renderItem={({ item }) => <PlayerRow player={item} />} />}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  alerts: { flexDirection:'row', alignItems:'center', gap:12, marginHorizontal:16, marginBottom:12 },
  suggested: { ...common.section, marginVertical: 10 },
});
