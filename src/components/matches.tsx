import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { memo, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { Scorecard } from '../data/scoreboard';
import { Avatar, Flag } from './identity';
import { common, ui, useReducedMotion } from './ui';
import { TableArt } from './table-art';

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export function matchTime(start: number | null) {
  return start === null ? 'TBD' : clock.format(start);
}
export function matchDate(start: number | null) {
  return start === null ? '' : day.format(start);
}

function remaining(start: number, now: number) {
  const minutes = Math.ceil((start - now) / 60_000);
  if (minutes <= 0) return 'Awaiting start';
  if (minutes > 24 * 60) return matchDate(start);
  const hours = Math.floor(minutes / 60);
  return 'Starts in ' + [hours && hours + 'h', minutes % 60 && (minutes % 60) + 'm'].filter(Boolean).join(' ');
}

function open(match: Scorecard) {
  router.push({ pathname: '/match', params: { id: match.id } });
}

function announcement(match: Scorecard, stale: boolean) {
  const score = match.sides.map(s => [s.name, s.points, s.wins != null ? s.wins + ' ' + match.series : ''].join(' '));
  return [match.label, match.detail, stale ? 'Last update' : match.paused ? 'Break' : match.state,
    score.join(' vs '), matchDate(match.start), match.start && matchTime(match.start)].filter(Boolean).join(', ');
}

type MatchProps = { match: Scorecard; stale: boolean; now: number; detail?: boolean };
function Score({ value, compact }: { value: string; compact: boolean }) {
  const previous = useRef(value);
  const reduced = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!reduced && value !== previous.current) {
      opacity.setValue(0.55);
      Animated.timing(opacity, { toValue: 1, duration: 230, useNativeDriver: true }).start();
    }
    previous.current = value;
  }, [value, opacity, reduced]);
  return (
    <Animated.Text style={[styles.heroScore, { opacity }, compact && { fontSize: 32 }]}
      maxFontSizeMultiplier={1.18} adjustsFontSizeToFit numberOfLines={1}>{value}</Animated.Text>
  );
}

export function ScorePanel({ match, now, stale, detail }: MatchProps) {
  const { width, fontScale } = useWindowDimensions();
  const small = width < 355 || fontScale > 1.18;
  const scheduled = match.state === 'scheduled';
  const live = match.state === 'live';
  const time = matchTime(match.start);
  const today = match.start && new Date(match.start).toDateString() === new Date(now).toDateString();
  const status = stale ? 'CACHED' : live ? (match.paused ? 'BREAK' : 'LIVE') : scheduled ? (detail ? 'SCHEDULED' : 'UP NEXT') : 'RESULT';
  const [a, b] = match.sides;
  const size = small ? 62 : detail ? 80 : 76;
  const colour = stale || match.paused ? ui.yellow : ui.accent;
  const summary = [match.label, match.detail].filter(Boolean).join('  ·  ');
  const active = live && !match.paused && !stale && match.sides.find(side => side.active);
  const sub = match.series ? [a.wins, b.wins].join(' – ') + ' ' + match.series.toLowerCase() : matchDate(match.start);
  const portrait = (player: typeof a) => (
    <View style={styles.column}>
      <View style={[styles.halo, active === player && { borderColor: ui.accent }]}>
        <Avatar size={size} player={player} badge />
      </View>
    </View>
  );
  const content = (
    <View style={styles.hero}>
      <TableArt />
      <View style={styles.heroTop}>
        <View style={styles.inline}>
          {live && !match.paused && !stale
            ? <View style={styles.liveDot} />
            : <Icon name={scheduled ? 'clock-time-three-outline' : 'flag-checkered'} size={15} color={colour} />}
          <Text style={[common.label, { color: colour }]}>{status}</Text>
        </View>
        <Text style={styles.stage}>{summary}</Text>
      </View>
      <View style={styles.board}>
        {portrait(a)}
        <View style={[styles.centre, { minHeight: size + 8, width: small ? 86 : 106 }]}>
          <Score key={match.id} compact={small} value={scheduled ? time : [a.points ?? '–', b.points ?? '–'].join('–')} />
          {!!(scheduled || sub) && <Text style={styles.heroMeta}>{scheduled && today ? 'Today' : scheduled ? matchDate(match.start) : sub}</Text>}
        </View>
        {portrait(b)}
      </View>
      <View style={styles.heroNames}>
        <Text style={[styles.heroName, small && { fontSize: 14 }]}>{a.name}</Text>
        <Text style={[styles.heroName, small && { fontSize: 14 }]}>{b.name}</Text>
      </View>
      {!detail && (
        <View style={styles.foot}>
          <Text style={styles.footNote}>
            {scheduled && match.start ? remaining(match.start, now)
              : active ? 'At table · ' + active.name : match.paused ? 'On break' : match.event || 'Live scores'}
          </Text>
          <View style={styles.inline}>
            <Text style={styles.open}>Match centre</Text>
            <Icon name="arrow-right" size={16} color={ui.accent} />
          </View>
        </View>
      )}
    </View>
  );
  return detail ? content :
    <Pressable accessibilityRole="button" accessibilityLabel={announcement(match, stale)}
      onPress={() => open(match)} style={({ pressed }) => pressed && common.pressed}>{content}</Pressable>;
}

export const MatchRow = memo(function MatchRow({ match, stale, saved, first, last }: {
  match: Scorecard; stale: boolean; saved: boolean; first: boolean; last: boolean;
}) {
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 360 || fontScale > 1.16;
  const live = match.state === 'live';
  const scheduled = match.state === 'scheduled';
  const label = match.detail === 'Quarter-final' ? 'QF' : match.detail === 'Semi-final' ? 'SF' : match.detail;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={announcement(match, stale)}
      onPress={() => open(match)} style={({ pressed }) => [
        styles.match, first && styles.first, last && styles.last, pressed && { backgroundColor: ui.raised },
      ]}>
      {!first && <View style={styles.rule} />}
      <View style={[styles.when, compact && { width: 54 }]}>
        <Text style={[styles.state, scheduled && styles.time, live && { color: ui.green }, stale && { color: ui.yellow }]}>
          {stale && !scheduled ? 'Cached' : live ? (match.paused ? 'Break' : 'Live') : scheduled ? matchTime(match.start) : label || 'FT'}
        </Text>
        <Text style={styles.day} numberOfLines={2}>{live ? match.detail : matchDate(match.start)}</Text>
      </View>
      <View style={styles.lines}>
        {match.sides.map((side, i) => (
          <View key={i} style={styles.side}>
            {side.nation ? <Flag nation={side.nation} /> : <View style={[styles.ball, { backgroundColor: i ? ui.yellow : ui.white }]} />}
            <Text style={[styles.name, !side.won && match.state === 'final' && styles.loser]}
              numberOfLines={2}>{side.name}</Text>
            {side.active && !stale && !match.paused && <View style={styles.liveDot} />}
            {side.wins != null && <Text style={styles.wins}>{side.wins}</Text>}
            {!scheduled && <Text style={[styles.points, side.won && styles.winner]}>{side.points ?? '–'}</Text>}
          </View>
        ))}
        {match.series && <Text style={styles.legend}>{match.series}   /   Pts</Text>}
      </View>
      <View style={styles.tail}>
        {scheduled && !!match.detail && !compact && <Text style={styles.round} numberOfLines={2}>{match.detail}</Text>}
        <Icon name={saved ? 'star' : 'chevron-right'} size={17} color={saved ? ui.accent : '#81888F'} />
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  hero: { overflow: 'hidden', borderRadius: 20, backgroundColor: '#20382F', borderColor: '#3D5344', borderWidth: 1 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8,
    paddingHorizontal: 16, paddingTop: 15 },
  stage: { color: '#D6E2D9', fontFamily: 'InterMedium', fontSize: 12, textAlign: 'right', flexShrink: 1 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  board: { flexDirection: 'row', paddingHorizontal: 9, paddingTop: 18, alignItems: 'flex-start' },
  column: { flex: 1, alignItems: 'center' },
  halo: { borderRadius: 60, padding: 3, borderColor: '#89A09680', borderWidth: 1.5, backgroundColor: '#192F29' },
  heroNames: { flexDirection: 'row', gap: '16%', paddingHorizontal: 9, paddingTop: 10, paddingBottom: 18 },
  heroName: { color: ui.white, fontFamily: 'InterMedium', fontSize: 15, textAlign: 'center', letterSpacing: -0.38, flex: 1 },
  centre: { justifyContent: 'center', alignItems: 'center', gap: 1 },
  heroScore: { fontFamily: 'Score', color: ui.white, fontSize: 38, letterSpacing: -.7, fontVariant: ['tabular-nums'] },
  heroMeta: { color: '#C0D1C7', textAlign: 'center', fontFamily: 'InterMedium', fontSize: 12 },
  foot: { marginHorizontal: 16, minHeight: 46, flexDirection: 'row', gap: 10, alignItems: 'center',
    justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#FFFFFF28' },
  footNote: { color: '#CDDAD3', fontSize: 12, fontFamily: 'Inter', flexShrink: 1, paddingVertical: 8 },
  open: { color: ui.accent, fontSize: 12, fontFamily: 'InterMedium' },
  match: { flexDirection: 'row', alignItems: 'center', backgroundColor: ui.panel,
    paddingVertical: 13, paddingRight: 11, minHeight: 77 },
  first: { borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  last: { borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  rule: { position: 'absolute', top: 0, left: 15, right: 15, height: StyleSheet.hairlineWidth, backgroundColor: ui.line },
  when: { width: 73, alignItems: 'center', justifyContent: 'center', gap: 3 },
  state: { fontFamily: 'InterMedium', fontSize: 13, color: '#E1E6E9', textAlign: 'center' },
  time: { fontFamily: 'Score', fontSize: 19, color: ui.white },
  day: { color: ui.sub, fontFamily: 'Inter', fontSize: 11, textAlign: 'center' },
  lines: { flex: 1, borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: '#343A3E', paddingLeft: 12, gap: 7 },
  side: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ball: { width: 8, height: 8, borderRadius: 4 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: ui.accent },
  name: { color: ui.white, fontSize: 14, flex: 1, fontFamily: 'InterMedium', letterSpacing: -.2 },
  loser: { color: '#B6BEC5', fontFamily: 'Inter' },
  points: { color: ui.sub, minWidth: 23, fontSize: 17, fontFamily: 'InterMedium', fontVariant: ['tabular-nums'], textAlign: 'right' },
  winner: { color: ui.white, fontFamily: 'InterBold' },
  wins: { color: ui.accent, fontFamily: 'InterBold', fontSize: 16, minWidth: 16, textAlign: 'right' },
  legend: { color: ui.sub, fontSize: 11, textAlign: 'right' },
  tail: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 9 },
  round: { color: ui.sub, fontFamily: 'Inter', fontSize: 12, maxWidth: 74, textAlign: 'right' },
});
