import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { PlayerStrip } from '../../components/player-strip';
import { common, Filters, IconButton, LoadingRows, Notice, PlayerRow, Screen, ui } from '../../components/ui';
import { searchPlayers, type DirectoryPlayer } from '../../data/players';
import { useDirectory } from '../../data/use-directory';
import { useScoreboard } from '../../data/use-scoreboard';

const options = ['All', 'PBA', 'UMB'] as const;
export default function Players() {
  const [filter, setFilter] = useState<typeof options[number]>('All');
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
        {players.isFetching ? <ActivityIndicator color={ui.accent} />
          : <Text style={common.caption}>{results.length.toLocaleString()} {results.length === 1 ? 'player' : 'players'}</Text>}
      </View>
      <View style={styles.search}>
        <Icon name="magnify" size={22} color={ui.sub} />
        <TextInput accessibilityLabel="Search players" value={text} onChangeText={setText}
          placeholder="Name or country code" autoCapitalize="none" autoCorrect={false}
          placeholderTextColor={ui.sub} style={styles.input} returnKeyType="search" />
        {!!text && <IconButton label="Clear search" icon="close" onPress={() => setText('')} />}
      </View>
      <Filters options={options} value={filter} onPick={setFilter} />
      <FlatList ref={list} data={results} keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag" keyExtractor={item => item.id} contentContainerStyle={common.content}
        initialNumToRender={9} windowSize={3} showsVerticalScrollIndicator={false}
        ListHeaderComponent={!query && featured.length > 0 ? (
          <View style={styles.intro}>
            <Text style={common.section}>In the draw</Text>
            <PlayerStrip players={featured} onSelect={player => router.push({ pathname: '/player', params: { id: player.id } })} />
            <Text style={styles.label}>Directory</Text>
          </View>
        ) : undefined}
        renderItem={({ item }) => <PlayerRow player={item} subtitle={item.subtitle} />}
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
  label: { ...common.section, marginTop: 10, marginBottom: 6 },
});
