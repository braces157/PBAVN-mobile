import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand } from '../../components/identity';
import { MatchList } from '../../components/match-list';
import { matchDate } from '../../components/matches';
import { Screen, common, Filters, IconButton, ui } from '../../components/ui';
import { useScoreboard } from '../../data/use-scoreboard';

const options = ['All', 'Live', 'PBA', 'UMB'] as const;
const fullDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const localDay = (ts: number) => new Date(ts).toDateString();

export default function MatchCentre() {
  const [filter, setFilter] = useState<typeof options[number]>('All');
  const [date, setDate] = useState<number | null>(null);
  const [showDates, setShowDates] = useState(false);
  const { bottom } = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const { refreshing, refresh, matches, updatedAt, stale } = useScoreboard();
  const today = updatedAt;
  const days = new Map<string, number>();
  const dated = matches.map(m => ({ match: m, at: m.state === 'live' ? today : m.start }));
  for (const { at } of dated) if (at) days.set(localDay(at), at);
  const scoped = dated.filter(({ at }) => !date || (at && localDay(at) === localDay(date))).map(d => d.match);
  const items = scoped.filter(m => filter === 'Live' ? m.state === 'live' : filter === 'All' || filter === m.tour);
  const reset = () => { setFilter('All'); setDate(null); };
  return (
    <Screen>
      <View style={common.header}>
        <View style={common.flex}><Brand /></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Choose match date"
          style={styles.date} onPress={() => setShowDates(true)}>
          <Icon name="calendar-blank-outline" size={18} color={date ? ui.accent : ui.sub} />
          {width / fontScale > 315 && <Text style={[styles.dateText, date ? { color: ui.accent } : null]}>
            {date ? matchDate(date) : 'All dates'}
          </Text>}
          <Icon name="chevron-down" size={16} color={ui.sub} />
        </Pressable>
        <IconButton icon="refresh" label="Refresh matches" color={ui.white} onPress={refresh} disabled={refreshing} />
      </View>
      <Filters options={options} value={filter} onPick={setFilter}
        liveCount={scoped.filter(m => m.state === 'live' && !stale(m)).length} />
      <MatchList matches={items} filter={filter} selectedDay={date ? localDay(date) : undefined}
        onReset={filter === 'All' && !date ? undefined : reset} />
      <Modal transparent visible={showDates} onRequestClose={() => setShowDates(false)} animationType="fade">
        <View style={styles.modal}>
          <Pressable accessibilityLabel="Dismiss calendar" style={StyleSheet.absoluteFill} onPress={() => setShowDates(false)} />
          <View style={[styles.sheet, { paddingBottom: bottom + 14 }]} accessibilityViewIsModal>
            <View style={common.row}>
              <Text style={[common.section, common.flex]}>Match dates</Text>
              <IconButton icon="close" label="Close calendar" onPress={() => setShowDates(false)} />
            </View>
            <ScrollView>
              {[null, ...[...days.values()].sort((a, b) => a - b)].map(at => {
                const selected = at && date ? localDay(at) === localDay(date) : at === date;
                return <Pressable accessibilityRole="button" key={at ?? 'all'} accessibilityState={{ selected }}
                  style={styles.option} onPress={() => { setDate(at); setShowDates(false); }}>
                  <Text style={[common.name, common.flex, selected && { color: ui.accent }]}>{at ? fullDate.format(at) : 'All dates'}</Text>
                  {selected && <Icon name="check" size={21} color={ui.accent} />}
                </Pressable>;
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  date: { minHeight: 48, minWidth: 48, flexDirection: 'row', alignItems: 'center', gap: 5 },
  dateText: { fontFamily: 'InterMedium', fontSize: 13, color: ui.white },
  modal: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#0009' },
  sheet: { backgroundColor: ui.panel, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20,
    width: '100%', maxWidth: 700, alignSelf: 'center', maxHeight: '75%' },
  option: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderTopWidth: 1, borderTopColor: ui.line },
});
