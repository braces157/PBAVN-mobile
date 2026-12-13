import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Brand } from '../../components/identity';
import { MatchList } from '../../components/match-list';
import { matchDate } from '../../components/matches';
import { CompetitionPicker, Picker } from '../../components/picker';
import { Screen, common, Filters, IconButton, ui } from '../../components/ui';
import type { Competition } from '../../data/scoreboard';
import { openPage } from '../../data/navigation';
import { useScoreboard } from '../../data/use-scoreboard';

const options = ['All', 'Live'] as const;
const fullDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const localDay = (ts: number) => new Date(ts).toDateString();

export default function MatchCentre() {
  const [competition, setCompetition] = useState<Competition>('All');
  const [status, setStatus] = useState<typeof options[number]>('All');
  const [date, setDate] = useState<string | null>(null);
  const { width, fontScale } = useWindowDimensions();
  const { refreshing, refresh, matches, updatedAt, stale } = useScoreboard();
  const days = new Map<string, number>();
  const selected = matches.filter(m => competition === 'All' || m.tour === competition);
  const dated = selected.map(m => ({ match: m, at: m.state === 'live' ? updatedAt : m.start }));
  for (const { at } of dated) if (at) days.set(localDay(at), at);
  const stamp = date ? days.get(date) : undefined;
  const scoped = dated.filter(({ at }) => !stamp || (at && localDay(at) === date)).map(d => d.match);
  const live = scoped.filter(m => m.state === 'live');
  const dates = [{ label: 'All dates', value: null },
    ...[...days.values()].sort((a, b) => a - b).map(at => ({ label: fullDate.format(at), value: localDay(at) })),
    { label: 'Full schedule', value: 'schedule' }];
  const chooseDate = (choice: string | null) => {
    if (choice !== 'schedule') return setDate(choice);
    const league = competition === 'Team League' ? 'TLG' : competition + '1';
    openPage(competition === 'UMB' ? 'world-schedule' : competition === 'All' ? 'schedule' : 'schedule?league=' + league);
  };
  const reset = () => {
    if (status === 'Live') setStatus('All');
    else if (stamp) setDate(null);
    else setCompetition('All');
  };

  return (
    <Screen>
      <View style={common.header}>
        <View style={common.flex}><Brand /></View>
        <Picker title="Match dates" label="Choose match date" value={stamp ? date : null}
          options={dates} onPick={chooseDate} trigger={
            <View style={styles.date}>
              <Icon name="calendar-blank-outline" size={18} color={stamp ? ui.accent : ui.sub} />
              {width / fontScale > 315 && <Text style={[styles.dateText, stamp ? { color: ui.accent } : null]}>
                {stamp ? matchDate(stamp) : 'All dates'}
              </Text>}
              <Icon name="chevron-down" size={16} color={ui.sub} />
            </View>
          } />
        <IconButton icon="refresh" label="Refresh matches" color={ui.white} onPress={refresh} disabled={refreshing} />
      </View>
      <View style={styles.controls}>
        <Filters options={options} value={status} onPick={setStatus} compact
          liveCount={live.filter(m => !stale(m)).length} />
        <CompetitionPicker value={competition} onPick={choice => { setCompetition(choice); setDate(null); }} />
      </View>
      <MatchList matches={status === 'Live' ? live : scoped} filter={competition} liveOnly={status === 'Live'}
        selectedDay={stamp ? date ?? undefined : undefined}
        onReset={status === 'All' && competition === 'All' && !stamp ? undefined : reset} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  controls: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingRight: 16,
    paddingLeft: 6, gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: ui.line },
  date: { minWidth: 48, flexDirection: 'row', alignItems: 'center', gap: 5 },
  dateText: { fontFamily: 'InterMedium', fontSize: 13, color: ui.white },
});
