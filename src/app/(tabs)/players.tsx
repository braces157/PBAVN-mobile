import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { useQuery } from '@tanstack/react-query';
import { useDeferredValue, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { common, Filters, IconButton, Notice, PlayerRow, Screen, ui } from '../../components/ui';
import { directory, searchPlayers } from '../../data/players';
import { readFeed } from '../../data/scoreboard';

const options = ['All', 'PBA', 'UMB'] as const;
export default function Players() {
  const [filter, setFilter] = useState<typeof options[number]>('All');
  const [text, setText] = useState('');
  const query = useDeferredValue(text);
  const players = useQuery({
    queryKey: ['/api/search-index'],
    queryFn: ({ signal }) => readFeed('/api/search-index', directory, signal),
    staleTime: 30 * 60_000,
    refetchOnWindowFocus: false,
  });
  const results = useMemo(() => searchPlayers(players.data ?? [], query, filter), [players.data, query, filter]);

  return (
    <Screen>
      <View style={common.header}>
        <Text style={[common.title, common.flex]}>Players</Text>
        {players.isFetching ? <ActivityIndicator color={ui.blue} />
          : <Text style={common.caption}>{results.length.toLocaleString()} {results.length === 1 ? 'player' : 'players'}</Text>}
      </View>
      <View style={styles.search}>
        <Icon name="magnify" size={23} color={ui.sub} />
        <TextInput accessibilityLabel="Search players" value={text} onChangeText={setText}
          placeholder="Name or country code" autoCapitalize="none" autoCorrect={false}
          placeholderTextColor={ui.sub} style={styles.input} returnKeyType="search" />
        {!!text && <IconButton label="Clear search" icon="close" onPress={() => setText('')} />}
      </View>
      <Filters options={options} value={filter} onPick={setFilter} />
      <FlatList key={filter + ':' + query} data={results} keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag" keyExtractor={item => item.id} contentContainerStyle={common.content}
        initialNumToRender={10} windowSize={7}
        renderItem={({ item }) => <PlayerRow player={item} subtitle={item.subtitle} />}
        ListEmptyComponent={players.isPending ? undefined : players.isError
          ? <Notice title="Directory unavailable" text="Check your connection and try again."
              action="Try again" onPress={() => players.refetch()} icon="wifi-off" />
          : <Notice title="No players found" text="Try a shorter name or another tour." icon="magnify" />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', paddingLeft: 14, gap: 10, marginHorizontal: 18,
    marginBottom: 12, backgroundColor: ui.panel, borderRadius: 15, borderColor: ui.line, borderWidth: 1 },
  input: { flex: 1, minHeight: 48, color: ui.white, fontSize: 16 },
});
