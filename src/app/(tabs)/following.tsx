import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { MatchList } from '../../components/match-list';
import { common, Filters, IconButton, Notice, PlayerRow, Screen, ui } from '../../components/ui';
import { useFollowing } from '../../data/following';
import { useScoreboard } from '../../data/use-scoreboard';

const options = ['Matches', 'Players'] as const;
const findPlayers = () => router.navigate('/players');

export default function Following() {
  const [filter, setFilter] = useState<typeof options[number]>('Matches');
  const { players, ids, ready } = useFollowing();
  const { matches } = useScoreboard();
  const saved = matches.filter(match => match.sides.some(player => ids.has(player.id)));
  return (
    <Screen>
      <View style={common.header}>
        <Text style={[common.title, common.flex]}>Following</Text>
        <IconButton icon="account-plus-outline" label="Find players" color={ui.blue} onPress={findPlayers} />
      </View>
      {!ready ? <ActivityIndicator color={ui.blue} /> : !players.length ? (
        <View style={common.content}>
          <Notice title="Follow your first player" icon="star-outline" action="Find players" onPress={findPlayers}
            text="Tap the star next to a player to see their matches and results here." />
        </View>
      ) : (
        <>
          <Filters options={options} value={filter} onPick={setFilter} />
          {filter === 'Matches' ? <MatchList matches={saved} filter="Following" />
            : <FlatList data={players} keyExtractor={item => item.id} contentContainerStyle={common.content}
                renderItem={({ item }) => <PlayerRow player={item} />} />}
        </>
      )}
    </Screen>
  );
}
