import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { PlayerStrip } from '../../components/player-strip';
import { common, IconButton, LoadingRows, Notice, PlayerRow, Screen, ui } from '../../components/ui';
import { CompetitionPicker } from '../../components/picker';
import { competitions } from '../../data/scoreboard';
import calendar from '../../data/competitions.json';
import { searchPlayers, type DirectoryPlayer } from '../../data/players';
import { restored } from '../../data/snapshots';
import { useDirectory } from '../../data/use-directory';
import { useScoreboard } from '../../data/use-scoreboard';

export default function Players() {
  const { tour } = useLocalSearchParams<{ tour?: string }>();
  const filter = competitions.find(option => option === tour) ?? 'All';
  const [text, setText] = useState('');
  const query = useDeferredValue(text);
  const players = useDirectory();
  const list = useRef<FlatList<DirectoryPlayer>>(null);
  const { matches } = useScoreboard();
  const featured = useMemo(() => {
    const sides = matches.filter(m => filter === 'All' || m.tour === filter).flatMap(m => m.sides);
    return [...new Map(sides.filter(p => p.id).map(p => [p.id, p])).values()].slice(0, 10);
  }, [matches, filter]);
  const results = useMemo(() => searchPlayers(players.data ?? [], query, filter), [players.data, query, filter]);
  useEffect(() => { list.current?.scrollToOffset({ offset: 0, animated: false }); }, [query, filter]);

  return (
    <Screen>
      <View style={[common.header, { paddingRight: 18 }]}>
        <Text style={[common.title, common.flex]}>Players</Text>
        <CompetitionPicker value={filter} onPick={value => router.setParams({ tour: value })} />
      </View>
      <View style={styles.search}>
        <Icon name="magnify" size={22} color={ui.sub} />
        <TextInput accessibilityLabel="Search players" value={text} onChangeText={setText}
          placeholder="Name or country code" autoCapitalize="none" autoCorrect={false}
          placeholderTextColor={ui.sub} style={styles.input} returnKeyType="search" />
        {!!text && <IconButton label="Clear search" icon="close" onPress={() => setText('')} />}
      </View>
      <FlatList ref={list} data={results} keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag" keyExtractor={item => item.id} contentContainerStyle={common.content}
        initialNumToRender={9} windowSize={3} showsVerticalScrollIndicator={false}
        ListHeaderComponent={<>
          {players.dataUpdatedAt === restored && <Text style={common.caption}>Saved player directory</Text>}
          {!query && featured.length > 0 && (
            <View style={styles.intro}>
              <Text style={common.section}>In the draw</Text>
              <PlayerStrip players={featured} onSelect={player => router.push({ pathname: '/player', params: { id: player.id } })} />
            </View>
          )}
          <View style={[common.row, styles.directory]}>
            <Text style={[common.section, common.flex]}>{query ? 'Results' : filter === 'Team League' ? calendar.season : 'Directory'}</Text>
            {players.isFetching ? <ActivityIndicator color={ui.accent} />
              : <Text style={common.caption}>{results.length.toLocaleString()} {results.length === 1 ? 'player' : 'players'}</Text>}
          </View>
        </>}
        renderItem={({ item }) => <PlayerRow player={item} subtitle={filter === 'Team League' ? item.club : item.subtitle} />}
        ListEmptyComponent={players.isPending ? <LoadingRows /> : players.isError
          ? <Notice title="Directory unavailable" text="Check your connection and try again."
              action="Try again" onPress={() => players.refetch()} icon="wifi-off" />
          : <Notice title="No players found" text="Try a shorter name or another tour." icon="magnify" />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', paddingLeft: 14, gap: 10, marginHorizontal: 16,
    marginBottom: 6, backgroundColor: ui.panel, borderRadius: 14, borderColor: ui.line, borderWidth: 1 },
  input: { flex: 1, minHeight: 48, color: ui.white, fontFamily: 'Inter', fontSize: 16 },
  intro: { gap: 12, paddingTop: 20 },
  directory: { marginTop: 18, marginBottom: 6 },
});
