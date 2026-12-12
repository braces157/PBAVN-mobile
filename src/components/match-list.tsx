import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFollowing } from '../data/following';
import type { Scorecard } from '../data/scoreboard';
import { useScoreboard } from '../data/use-scoreboard';
import { Featured, MatchRow } from './matches';
import { common, Notice, openHub, ui } from './ui';

const headings = { live: 'Live now', scheduled: 'Schedule', final: 'Latest results' };

export function MatchList({ matches, filter }: { matches: Scorecard[]; filter: string }) {
  const { errors, stale, loading, refresh, refreshing, updatedAt } = useScoreboard();
  const { ids } = useFollowing();
  const feature = matches.some(m => m.state === 'live') ? null :
    matches.find(m => m.state === 'scheduled' && m.start && m.start > updatedAt && !stale(m));
  const rows = matches.filter(m => m !== feature);
  const issues = errors.filter(name => filter === 'Live' ? name.endsWith('scores')
    : filter === 'All' || filter === 'Following' || name.startsWith(filter));
  const empty = filter === 'Live' ? 'No matches in play' : filter === 'Following'
    ? 'Your players are between matches' : 'No matches published';
  const explanation = filter === 'Following'
    ? 'Their live scores, upcoming matches and recent results will appear here.'
    : 'Pull down to refresh or check the tournament calendars.';

  return (
    <FlatList
      key={filter}
      data={rows}
      keyExtractor={item => item.id}
      refreshing={refreshing}
      onRefresh={refresh}
      initialNumToRender={7}
      contentContainerStyle={common.content}
      ListHeaderComponent={
        <>
          {!!issues.length && <Pressable accessibilityRole="button" onPress={refresh} style={styles.error}>
            <Text style={styles.warning}>Couldn’t update {issues.join(', ')}. Tap to retry.</Text>
          </Pressable>}
          {feature && <Featured match={feature} />}
          {loading && <ActivityIndicator style={styles.spinner} color={ui.blue} />}
        </>
      }
      ListEmptyComponent={!loading && !feature && !issues.length
        ? <Notice title={empty} text={explanation} /> : undefined}
      renderItem={({ item, index }) => {
        const previous = rows[index - 1];
        const section = previous?.state !== item.state;
        const showEvent = item.event && (section || previous?.event !== item.event);
        return (
          <>
            {section && <View style={styles.section}>
              <Text accessibilityRole="header" style={common.section}>{headings[item.state]}</Text>
              {item.state === 'scheduled' && <Text style={common.caption}>Local time</Text>}
            </View>}
            {showEvent && <Text style={styles.event}>{item.event}</Text>}
            <MatchRow match={item} stale={stale(item)} saved={item.sides.some(p => ids.has(p.id))} />
          </>
        );
      }}
      ListFooterComponent={
        <View style={styles.links}>
          {['PBA', 'UMB'].map(tour => (
            <Pressable key={tour} accessibilityRole="link" style={styles.link}
              onPress={() => openHub(tour === 'UMB' ? '/umb/schedule' : '/schedule')}>
              <Text style={styles.linkText}>{tour} calendar ↗</Text>
            </Pressable>
          ))}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 13, marginBottom: 11 },
  event: { fontSize: 13, color: ui.sub, marginBottom: 10 },
  spinner: { marginVertical: 15 },
  links: { flexDirection: 'row', gap: 10, marginTop: 14 },
  link: { flex: 1, padding: 8, minHeight: 48, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: ui.line, borderRadius: 12 },
  linkText: { color: ui.blue, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  error: { marginBottom: 14, padding: 14, borderRadius: 12, backgroundColor: '#2A2114' },
  warning: { color: ui.yellow, lineHeight: 21 },
});
