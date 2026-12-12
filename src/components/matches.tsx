import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Scorecard } from '../data/scoreboard';
import { Avatar, common, ui } from './ui';
import { TableArt } from './table-art';

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export function matchTime(start: number | null) {
  return start === null ? 'TBD' : clock.format(start);
}
export function matchDate(start: number | null) {
  return start === null ? '' : day.format(start);
}

export function Summary({ match }: { match: Scorecard }) {
  return <Text style={common.caption}>{[match.label, match.detail].filter(Boolean).join('  ·  ')}</Text>;
}

function open(match: Scorecard) {
  router.push({ pathname: '/match', params: { id: match.id } });
}

export const Featured = memo(function Featured({ match }: { match: Scorecard }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={'Next match, ' + match.sides.map(p => p.name).join(' vs ')}
      onPress={() => open(match)} style={({ pressed }) => [styles.hero, pressed && common.pressed]}>
      <TableArt />
      <View style={styles.heroInfo}>
        <View style={common.row}>
          <Text style={styles.heroLabel}>UP NEXT</Text>
          <Text style={styles.heroSubtitle} numberOfLines={1}>{[match.label, match.detail].filter(Boolean).join(' · ')}</Text>
        </View>
        <View style={styles.heroNames}>
          {match.sides.map((side, i) => (
            <Text style={styles.heroName} numberOfLines={1} adjustsFontSizeToFit key={i}>{side.name}</Text>
          ))}
        </View>
        <View style={styles.heroTime}>
          <Icon name="clock-outline" size={16} color="white" />
          <Text style={styles.heroClock}>{matchTime(match.start)}</Text>
          <Text style={styles.heroSubtitle}>{matchDate(match.start)}</Text>
          <Icon name="chevron-right" size={19} color="white" />
        </View>
      </View>
    </Pressable>
  );
});

export const MatchRow = memo(function MatchRow({ match, stale, saved }: {
  match: Scorecard; stale: boolean; saved: boolean;
}) {
  const live = match.state === 'live';
  const scheduled = match.state === 'scheduled';
  return (
    <Pressable accessibilityRole="button" onPress={() => open(match)}
      style={({ pressed }) => [styles.match, live && styles.live, pressed && common.pressed]}>
      <View style={styles.top}>
        <View style={common.flex}><Summary match={match} /></View>
        {saved && <Icon name="star" size={16} color={ui.yellow} />}
        <Text style={[common.label, live && { color: ui.green }, stale && { color: ui.yellow }]}>
          {stale ? 'CACHED' : live ? (match.paused ? 'BREAK' : '● LIVE') : matchDate(match.start)}
        </Text>
      </View>
      <View style={common.row}>
        {scheduled && <Text style={styles.time}>{matchTime(match.start)}</Text>}
        <View style={[common.flex, styles.lines]}>
          {match.sides.map((side, i) => (
            <View key={i} style={common.row}>
              {side.photo ? <Avatar player={side} size={26} />
                : <View style={[styles.ball, { backgroundColor: i ? ui.yellow : ui.white }]} />}
              <Text style={[common.flex, styles.name, side.won && styles.winner]} numberOfLines={1}>
                {side.name}
              </Text>
              {scheduled && <Text style={styles.nation}>{side.nation}</Text>}
              {side.active && !stale && !match.paused && <View style={styles.turn} />}
              {match.series && <Text style={styles.wins}>{side.wins}</Text>}
              {!scheduled && <Text style={[styles.points, side.won && styles.winner]}>{side.points ?? '–'}</Text>}
            </View>
          ))}
        </View>
        <Icon name="chevron-right" size={17} color="#7F8CA6" />
      </View>
      {match.series && <Text style={styles.legend}>{match.series}   /   Points</Text>}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  hero: { borderRadius: 20, overflow: 'hidden', backgroundColor: '#1540B4', marginBottom: 8 },
  heroInfo: { paddingHorizontal: 19, paddingVertical: 19, gap: 18 },
  heroLabel: { color: '#FFF', fontSize: 11, fontWeight: '900', letterSpacing: 1.25 },
  heroSubtitle: { fontSize: 13, color: '#E1EBFF', fontWeight: '500', flexShrink: 1 },
  heroNames: { width: '66%', gap: 1 },
  heroName: { color: 'white', fontSize: 25, fontWeight: '700', letterSpacing: -0.65 },
  heroTime: { flexDirection: 'row', gap: 7, alignItems: 'center' },
  heroClock: { color: 'white', fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  match: { backgroundColor: ui.panel, borderRadius: 16, paddingHorizontal: 15, paddingVertical: 13, marginBottom: 9 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 9 },
  live: { borderWidth: 1, borderColor: '#225849' },
  time: { fontSize: 17, fontWeight: '700', color: ui.blue, fontVariant: ['tabular-nums'],
    paddingRight: 10, borderRightWidth: 1, borderRightColor: '#384253', lineHeight: 34 },
  lines: { gap: 6 },
  ball: { width: 8, height: 8, borderRadius: 4 },
  turn: { width: 7, height: 7, backgroundColor: ui.green, borderRadius: 4 },
  name: { color: '#DAE0EB', fontSize: 15, fontWeight: '500' },
  winner: { color: ui.white, fontWeight: '700' },
  points: { color: '#D2D9E6', minWidth: 27, fontSize: 18, fontWeight: '600', fontVariant: ['tabular-nums'], textAlign: 'right' },
  wins: { color: ui.blue, fontWeight: '700', fontSize: 16, minWidth: 18, textAlign: 'right' },
  legend: { color: ui.sub, fontSize: 11, textAlign: 'right', marginTop: 6, paddingRight: 19 },
  nation: { color: ui.sub, fontSize: 11, fontWeight: '600' },
});
