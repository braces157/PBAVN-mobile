import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFollowing } from '../data/following';
import type { Scorecard } from '../data/scoreboard';
import { useScoreboard } from '../data/use-scoreboard';
import { MatchRow, ScorePanel } from './matches';
import { TourCalendar } from './tour-calendar';
import { common, LoadingRows, Notice, openHub, ui } from './ui';

const headings = { live: 'Live now', scheduled: 'Schedule', final: 'Latest results' };
const group = (m: Scorecard) => [m.state, m.event ?? m.label].join(':');

export function MatchList({ matches, filter, header, onReset, selectedDay, liveOnly = false }: {
  matches: Scorecard[]; filter: string; header?: React.ReactElement; onReset?: () => void; selectedDay?: string;
  liveOnly?: boolean;
}) {
  const { errors, stale, loading, refresh, refreshing, updatedAt } = useScoreboard();
  const { ids } = useFollowing();
  const [closed, setClosed] = useState<string[]>([]);
  const followed = (m: Scorecard) => m.sides.some(p => ids.has(p.id));
  const live = matches.filter(m => m.state === 'live' && !stale(m));
  const topMatch = live.find(followed) ?? live[0] ??
    matches.find(m => m.state === 'scheduled' && m.start && m.start > updatedAt && !stale(m));
  const feature = filter === 'Profile' ? undefined : topMatch;
  const circuits = Array.from(new Set(matches.filter(m => m.state === 'scheduled').map(m => m.label)));
  const rows = matches.filter(m => m !== feature);
  const sharedFeed = filter === 'LPBA' || filter === 'Team League';
  const feed = sharedFeed ? 'PBA' : filter;
  const issues = errors.filter(name => (!liveOnly || name.endsWith('scores')) &&
    (filter === 'All' || filter === 'Following' || filter === 'Profile' || name.startsWith(feed)))
    .map(name => sharedFeed ? name.replace(/^PBA/, filter) : name);
  const empty = liveOnly ? 'No matches in play' : filter === 'Following'
    ? 'Between matches' : 'No matches published';
  const explanation = filter === 'Following'
    ? 'Scores and fixtures for the players you follow will appear here.'
    : liveOnly ? 'Live tables will appear here as soon as play begins.'
      : 'The tour has no fixtures for this selection.';
  const calendarLinks = filter === 'Team League' ? [['Team fixtures', '/teams/matches'], ['Standings', '/teams']]
    : filter === 'LPBA' ? [['LPBA calendar', '/schedule?league=LPBA1']]
    : filter === 'PBA' ? [['PBA calendar', '/schedule?league=PBA1']]
    : filter === 'UMB' ? [['UMB calendar', '/umb/schedule']]
    : [['PBA calendar', '/schedule'], ['UMB calendar', '/umb/schedule']];

  return (
    <FlatList
      key={filter + (selectedDay ?? '') + liveOnly}
      data={rows}
      keyExtractor={item => item.id}
      refreshing={refreshing}
      onRefresh={refresh}
      initialNumToRender={8}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={common.content}
      ListHeaderComponent={
        <View style={styles.intro}>
          {header}
          {!!issues.length && <Pressable accessibilityRole="button" onPress={refresh} style={styles.error}>
            <Icon name="wifi-off" color={ui.yellow} size={18} />
            <Text style={styles.warning}>Couldn’t update {issues.join(', ')}. Tap to retry.</Text>
          </Pressable>}
          {feature && <ScorePanel match={feature} stale={false} now={updatedAt} />}
          {loading && !matches.length && <LoadingRows board={filter !== 'Profile'} />}
        </View>
      }
      ListEmptyComponent={filter !== 'Profile' && !loading && !feature && !issues.length
        ? sharedFeed && !selectedDay && !liveOnly ? <TourCalendar now={updatedAt} tour={filter} />
          : <Notice title={empty} text={explanation} action={onReset ? 'See all matches' : undefined} onPress={onReset}
              icon={liveOnly ? 'access-point' : 'calendar-blank-outline'} /> : undefined}
      renderItem={({ item, index }) => {
        const previous = rows[index - 1];
        const next = rows[index + 1];
        const section = previous?.state !== item.state;
        const key = group(item);
        const first = !previous || group(previous) !== key;
        const showCircuit = !item.event && (item.state === 'live' || circuits.length > 1);
        const last = !next || group(next) !== key;
        const collapsed = item.event && closed.includes(key);
        return (
          <>
            {section && <View style={styles.section}>
              <Text accessibilityRole="header" style={common.section}>
                {item.state === 'live' && !live.length ? 'Last known scores' : headings[item.state]}
              </Text>
              {item.state === 'scheduled' && <Text style={styles.small}>{circuits.length === 1 ? circuits[0] + ' · ' : ''}Local time</Text>}
            </View>}
            {first && item.event && (
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: !collapsed }}
                style={[styles.event, collapsed ? styles.collapsed : null]}
                onPress={() => setClosed(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key])}>
                <Icon name="trophy-outline" color={ui.yellow} size={17} />
                <Text style={styles.eventText}>{item.event}</Text>
                <Text style={styles.small}>{item.tour}</Text>
                <Icon name={collapsed ? 'chevron-down' : 'chevron-up'} color={ui.sub} size={18} />
              </Pressable>
            )}
            {first && showCircuit && <Text style={styles.circuit}>{item.label}</Text>}
            {!collapsed && <MatchRow match={item} first={first && !item.event} last={last} stale={stale(item)}
              saved={filter !== 'Following' && filter !== 'Profile' && followed(item)} />}
          </>
        );
      }}
      ListFooterComponent={filter === 'Profile' ? undefined :
        <View style={styles.links}>
          {calendarLinks.map(([title, path]) => (
            <Pressable key={path} accessibilityRole="link" style={styles.link} onPress={() => openHub(path)}>
              <Text style={styles.linkText}>{title}</Text>
              <Icon name="arrow-top-right" size={16} color={ui.sub} />
            </Pressable>
          ))}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  intro: { paddingTop: 16, gap: 12 },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, marginBottom: 11 },
  event: { minHeight: 48, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#22282B', borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  collapsed: { borderRadius: 16 },
  eventText: { fontSize: 13, fontFamily: 'InterMedium', color: ui.white, flex: 1 },
  small: { color: ui.sub, fontSize: 12, fontFamily: 'Inter' },
  circuit: { ...common.label, paddingVertical: 9, paddingLeft: 3 },
  links: { flexDirection: 'row', gap: 10, marginTop: 13 },
  link: { flexDirection: 'row', flex: 1, gap: 4, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  linkText: { color: ui.sub, fontSize: 13, fontFamily: 'InterMedium', textAlign: 'center' },
  error: { padding: 14, borderRadius: 12, backgroundColor: '#2A2114', flexDirection: 'row', alignItems: 'center', gap: 10 },
  warning: { color: ui.yellow, fontFamily: 'Inter', lineHeight: 21, flex: 1 },
});
