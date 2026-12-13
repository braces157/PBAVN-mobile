import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Screen, common, ui } from '../../components/ui';
import { openPage } from '../../data/navigation';
import { TableArt } from '../../components/table-art';

type Destination = [ComponentProps<typeof Icon>['name'], string, string, string];
const groups: { title: string; rows: Destination[] }[] = [
  { title: 'Competition', rows: [
    ['calendar-range', 'Daily schedule', 'Draws, fixtures and results by day', 'schedule'],
    ['account-group-outline', 'Team League', 'Standings, clubs and round fixtures', 'teams'],
    ['earth', 'UMB World Tour', 'World Cups and international championships', 'calendar?league=UMB'],
    ['television-play', 'Watch live', 'Official streams and broadcast channels', 'watch'],
  ] },
  { title: 'Statistics', rows: [
    ['podium', 'Rankings', 'Prize money, ranking points and UMB standings', 'rankings'],
    ['compare-horizontal', 'Head to head', 'Compare two PBA or LPBA players', 'duel'],
    ['chart-box-outline', 'Records', 'Leaders, champions and awards', 'records'],
  ] },
  { title: 'Around the tours', rows: [
    ['newspaper-variant-outline', 'Newsroom', 'Press releases, videos and galleries', 'news'],
    ['book-open-page-variant-outline', 'Rules & glossary', 'Formats, scoring and statistics', 'about'],
    ['information-outline', 'About PBA Hub', 'Circuits and data sources', 'about?view=sources'],
  ] },
];

export default function Explore() {
  return (
    <Screen>
      <View style={common.header}><Text style={common.title}>Explore</Text></View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={common.content}>
        <Pressable accessibilityRole="button" accessibilityLabel="Tournaments" onPress={() => openPage('calendar')}
          style={({ pressed }) => [styles.hero, pressed && common.pressed]}>
          <TableArt />
          <View style={common.row}>
            <Icon name="trophy-outline" color={ui.accent} size={25} />
            <Text style={[common.label, { color: ui.accent }]}>TOUR CALENDAR</Text>
          </View>
          <View style={common.row}>
            <Text style={[common.title, common.flex]}>Tournaments</Text>
            <Icon name="arrow-right" color={ui.white} size={23} />
          </View>
        </Pressable>
        {groups.map(group => (
          <View key={group.title}>
            <Text accessibilityRole="header" style={styles.section}>{group.title}</Text>
            {group.rows.map(([icon, title, description, path]) => (
              <Pressable key={path} accessibilityRole="button" accessibilityLabel={title} onPress={() => openPage(path)}
                style={({ pressed }) => [styles.row, pressed && common.pressed]}>
                <View style={styles.icon}><Icon name={icon} size={22} color={ui.white} /></View>
                <View style={common.flex}>
                  <Text style={common.name}>{title}</Text>
                  <Text style={styles.note}>{description}</Text>
                </View>
                <Icon name="chevron-right" color={ui.dim} size={20} />
              </Pressable>
            ))}
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 20, overflow: 'hidden', padding: 19, gap: 19, borderWidth: 1, borderColor: '#344C3D' },
  section: { ...common.section, marginTop: 24, marginBottom: 6 },
  row: { ...common.row, gap: 13, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: ui.line },
  icon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: ui.raised },
  note: { ...common.caption, marginTop: 2, fontSize: 12 },
});
