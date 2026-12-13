import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { FlatList, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Avatar } from '../components/identity';
import { Screen, IconButton, common, LoadingRows, Notice, ui } from '../components/ui';
import { useDirectory } from '../data/use-directory';
import { searchPlayers } from '../data/players';
import { openPage } from '../data/navigation';

export default function DuelScreen() {
  const { a, b } = useLocalSearchParams<{a?: string; b?: string}>();
  const directory = useDirectory();
  const [pair, setPair] = useState([a ? 'pba:' + a : '',b ? 'pba:' + b : '']);
  const [slot, setSlot] = useState(a ? 1 : 0);
  const [search, setSearch] = useState('');
  const query = useDeferredValue(search);
  const choices = pair.map(id => directory.data?.find(p => p.id === id));
  const results = useMemo(() => {
    const opponent = directory.data?.find(p => p.id === pair[1-slot]);
    const available = searchPlayers(directory.data ?? [],query,'All')
      .filter(p => p.id.startsWith('pba:') && p.id !== opponent?.id);
    if (!opponent) return available;
    return available.sort((a,b) => Number(b.tour === opponent.tour) - Number(a.tour === opponent.tour));
  }, [directory.data,query,pair,slot]);
  const canCompare = choices.every(Boolean) && pair[0] !== pair[1];
  const choose = (id: string) => {
    if (choices[1-slot]) Keyboard.dismiss();
    setPair(prev => prev.map((value,i) => slot === i ? id : value));
    if (!choices[1-slot]) setSlot(1-slot);
    setSearch('');
  };
  return (
    <Screen detail>
      <View style={[common.header, { paddingLeft: 8 }]}>
        <IconButton icon="arrow-left" label="Back" onPress={() => router.canGoBack() ? router.back() : router.replace('/explore')} />
        <Text style={common.section}>Head to head</Text>
      </View>
      <View style={styles.body}>
        <View style={common.row}>
          {choices.map((p,i) => (
            <Pressable key={i} accessibilityRole="button" accessibilityState={{ selected: slot === i }} onPress={() => setSlot(i)}
              style={[styles.slot, slot === i && styles.selected]}>
              {p ? <Avatar player={p} size={52} badge /> : <Icon name="account-plus-outline" color={ui.sub} size={38} />}
              <Text style={styles.name} numberOfLines={2}>{p?.name || 'Player ' + (i+1)}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable accessibilityRole="button" disabled={!canCompare} style={[common.button, !canCompare && styles.disabled]}
          onPress={() => openPage('compare?a=' + pair[0].slice(4) + '&b=' + pair[1].slice(4))}>
          <Text style={common.buttonText}>Compare players</Text>
        </Pressable>
        <View style={styles.search}>
          <Icon name="magnify" size={22} color={ui.sub} />
          <TextInput accessibilityLabel="Find a competitor" placeholderTextColor={ui.sub} autoCorrect={false} value={search}
            onChangeText={setSearch} placeholder="Search PBA and LPBA" style={styles.input} />
          {!!search && <IconButton label="Clear" icon="close" onPress={() => setSearch('')} />}
        </View>
        <FlatList data={results} keyExtractor={p => p.id} keyboardShouldPersistTaps="handled" windowSize={4}
          ListEmptyComponent={directory.isPending ? <LoadingRows /> : <Notice title="No players found"
            text={directory.isError ? 'Couldn’t load players.' : 'Try a different name.'}
            action={directory.isError ? 'Retry' : undefined} onPress={() => directory.refetch()} />}
          renderItem={({item}) => (
            <Pressable accessibilityRole="button" accessibilityLabel={'Select ' + item.name} onPress={() => choose(item.id)}
              style={({pressed}) => [styles.row,pressed && common.pressed]}>
              <Avatar player={item} badge size={39} />
              <View style={common.flex}>
                <Text style={common.name}>{item.name}</Text>
                <Text style={common.caption}>{item.subtitle}</Text>
              </View>
              <Icon name={pair[slot] === item.id ? 'check' : 'plus'} color={ui.accent} size={21} />
            </Pressable>
          )} />
      </View>
    </Screen>
  );
}
const styles = StyleSheet.create({
  body: { flex: 1, gap: 12, paddingHorizontal: 16 },
  slot: { ...common.card, flex: 1, gap: 10, borderWidth: 1, borderColor: ui.line, minHeight: 120,
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 7 },
  selected: { borderColor: ui.accent, backgroundColor: '#1B251A' },
  name: { ...common.name, textAlign: 'center', fontSize: 14 },
  disabled: { opacity: .45 },
  search: { ...common.row, paddingLeft: 14, backgroundColor: ui.panel, borderRadius: 13 },
  input: { ...common.flex, fontFamily: 'Inter', color: ui.white, minHeight: 48, fontSize: 15 },
  row: { ...common.row, paddingVertical: 11, borderBottomColor: ui.line, borderBottomWidth: StyleSheet.hairlineWidth },
});
