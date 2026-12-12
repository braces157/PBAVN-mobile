import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { MatchList } from '../../components/match-list';
import { Screen, common, Filters, IconButton, ui } from '../../components/ui';
import { useScoreboard } from '../../data/use-scoreboard';

const options = ['All', 'Live', 'PBA', 'UMB'] as const;
const date = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

export default function MatchCentre() {
  const [filter, setFilter] = useState<typeof options[number]>('All');
  const { refreshing, refresh, matches } = useScoreboard();
  const items = matches.filter(m => filter === 'Live' ? m.state === 'live' : filter === 'All' || filter === m.tour);

  return (
    <Screen>
      <View style={common.header}>
        <Image source={require('../../../assets/icon.png')} style={styles.logo} />
        <Text style={[common.title, common.flex]}>PBA Hub</Text>
        <Text style={styles.date}>{date.format(new Date())}</Text>
        <IconButton icon="refresh" label="Refresh matches" color={ui.sub} onPress={refresh} disabled={refreshing} />
      </View>
      <Filters options={options} value={filter} onPick={setFilter} />
      <MatchList matches={items} filter={filter} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { width: 33, height: 33 },
  date: { color: ui.sub, fontWeight: '500', fontSize: 14 },
});
