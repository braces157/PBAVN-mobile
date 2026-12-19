import { restored } from '../data/snapshots';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ComparedNames, Cover, GuideRow, Hero, ProgressChart } from '../components/guide-rows';
import { Picker } from '../components/picker';
import { common, feedback, IconButton, LoadingRows, Notice, Screen, ui } from '../components/ui';
import { changeFilter, matchView, type Entry, type Group, type GuideFilter } from '../data/guide';
import { ScheduleDate } from '../components/schedule-date';
import { enrichPlayer } from '../data/portraits';
import { openPage } from '../data/navigation';
import { fold, readableEvent } from '../data/players';
import { useGuide } from '../data/use-guide';

const topics: Record<string, string> = {
  calendar:'Tournaments', schedule:'Daily schedule', event:'Tournament', 'world-event':'UMB tournament', 'world-schedule':'UMB schedule',
  rankings:'Rankings', records:'Records', teams:'Team League', fixture:'Team fixture', score:'Scorecard',
  'world-score':'UMB scorecard', watch:'Watch live', athlete:'Player statistics', 'world-player':'UMB profile',
  compare:'Head to head', news:'Newsroom', article:'Article', about:'About PBA Hub',
};

function Control({ control, onPick }: { control: GuideFilter; onPick: (s: string) => void }) {
  const option = control.options.find(o => o.value === control.value);
  return <Picker label={'Choose ' + control.label.toLowerCase()} title={control.label}
    options={control.options} value={control.value} onPick={onPick}
    trigger={<View style={styles.control}>
      <Text style={styles.selection} numberOfLines={1}>{option?.label || control.label}</Text>
      <Icon name="chevron-down" color={ui.sub} size={17} />
    </View>} />;
}

type Cell = { row: Entry; group: Group; first: boolean; last: boolean; count: number };
function groupRows(groups: Group[], keyword: string) {
  const tokens = fold(keyword).split(' ').filter(Boolean);
  const cells: Cell[] = [];
  for (const group of groups) {
    const rows = !tokens.length ? group.rows : group.rows.filter(row => {
      const text = fold([group.title,row.title,row.subtitle,row.note,row.nation,row.value,row.detail,
        ...(row.sides?.flatMap(p => [p.name,p.nation,enrichPlayer({id:p.player,name:p.name}).name]) ?? [])].join(' '));
      return tokens.every(t => text.includes(t));
    });
    rows.forEach((row,i) => cells.push({row,group,first:i === 0,last:i === rows.length-1,count:rows.length}));
  }
  return cells;
}

function Browser({ initial }: { initial: string }) {
  const [target, setTarget] = useState(initial);
  const [text, setText] = useState('');
  const query = useDeferredValue(text);
  const page = useGuide(target);
  const topic = target.split('?')[0];
  const data = useMemo(() => page.data && matchView(page.data,target),[page.data,target]);
  const caption = (topic === 'athlete' && target.includes('view=history') ? 'Match history' : topics[topic]) ?? 'Explore';
  const [refreshing,setRefreshing] = useState(false);
  const [showSearch,setShowSearch] = useState(false);
  const [showFacts,setShowFacts] = useState(false);
  const [zone,setZone] = useState('local');
  const venue = data?.venueTimeZone;
  const clock = useMemo(() => {
    const timeZone = zone === 'venue' ? venue : zone === 'kst' ? 'Asia/Seoul' : undefined;
    if (!timeZone) return undefined;
    try {
      return new Intl.DateTimeFormat('en-GB',{timeZone,day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    } catch { return undefined; }
  },[zone,venue]);
  const eventFacts = topic === 'event' && data?.sections[0]?.kind === 'facts' && data.sections.length > 1
    ? data.sections[0] : undefined;
  const cells = useMemo(() => groupRows(eventFacts && !showFacts && !query ? data?.sections.slice(1) ?? [] :
    data?.sections ?? [],query), [eventFacts,showFacts,data,query]);
  const names = data?.hero?.map(p => enrichPlayer({id:p.player,name:p.name}).name);
  const pending = page.isPlaceholderData ? new URLSearchParams(target.split('?')[1]) : undefined;
  const filters = data?.filters?.filter(f => f.options.length > 1)
    .map(f => pending?.has(f.key) ? {...f,value:pending.get(f.key)!} : f) ?? [];
  if (topic === 'world-schedule' || topic === 'world-event') filters.unshift({
    key:'zone',label:'Time zone',value:zone,options:[{label:'Local time',value:'local'},{label:'Korea time',value:'kst'},
      ...(venue ? [{label:'Venue time',value:'venue'}] : [])],
  });
  const day = data?.filters?.find(f => f.key === 'day' && !f.options.length);
  const setPicker = filters.find(f => f.key === 'set');
  const race = setPicker && (data?.subtitle || data?.title.split(' · ')[1]);
  const change = (control: GuideFilter, value: string) => {
    if (control.key === 'zone') return setZone(value);
    if (control.key === 'id') setZone('local');
    setText('');
    setShowSearch(false);
    setTarget(changeFilter(target,control,value));
  };
  const searchable = !['article','score','world-score','compare','fixture'].includes(topic);
  const back = () => router.canGoBack() ? router.back() : router.replace('/explore');
  async function refresh() {
    setRefreshing(true);
    try { await page.refetch(); } finally { setRefreshing(false); }
  }
  return (
    <Screen detail>
      <View style={styles.top}>
        <IconButton label="Back" icon="arrow-left" onPress={back} />
        <Text style={[common.section, common.flex]} numberOfLines={1}>{caption}</Text>
        {searchable && <IconButton label={showSearch ? 'Close search' : 'Search this page'}
          icon={showSearch ? 'close' : 'magnify'} onPress={() => {setText(''); setShowSearch(!showSearch);}} />}
        {page.isFetching && data ? <ActivityIndicator color={ui.accent} style={styles.spinner} /> :
          <IconButton label="Refresh data" icon="refresh" onPress={refresh} disabled={page.isPending} />}
      </View>
      {!!filters.length && (
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.controls}>
            {filters.map(control => <Control key={control.key} control={control} onPick={v => change(control,v)} />)}
            {!!race && <Text style={styles.race}>{race}</Text>}
          </ScrollView>
        </View>
      )}
      {day && <ScheduleDate value={pending?.get('day') || day.value} onPick={value => change(day,value)} />}
      {showSearch && <View style={styles.search}>
        <Icon name="magnify" color={ui.sub} size={20} />
        <TextInput style={styles.input} placeholder="Find on this page" accessibilityLabel="Find on this page"
          placeholderTextColor={ui.sub} autoFocus value={text} autoCorrect={false} onChangeText={setText} />
        {!!text && <IconButton label="Clear search" icon="close" onPress={() => setText('')} />}
      </View>}
      {page.isPlaceholderData || (!data && page.isPending) ? <View style={common.content}><LoadingRows board /></View> :
        !data ? <Notice title="Couldn’t load this section" text="Check your connection and try again."
          icon="wifi-off" action="Try again" onPress={refresh} /> :
          <FlatList<Cell> key={target + ':' + query} data={cells} onRefresh={refresh} refreshing={refreshing}
            contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
            initialNumToRender={10} maxToRenderPerBatch={10} windowSize={5}
            keyExtractor={(_,i) => String(i)}
            ListHeaderComponent={
              <View style={styles.heading}>
                {(data.partial || page.isError || page.dataUpdatedAt === restored) && <Pressable onPress={refresh} accessibilityRole="button" style={styles.alert}>
                  <Icon name="wifi-off" color={ui.yellow} size={18} />
                  <Text style={[common.caption, common.flex, { color: ui.yellow }]}>{page.dataUpdatedAt === restored ? 'Saved copy · Tap to refresh' : 'Some data couldn’t be updated. Tap to retry.'}</Text>
                </Pressable>}
                {!!data.image && <Cover uri={data.image} />}
                {caption !== data.title && topic !== 'compare' && !setPicker &&
                  <Text accessibilityRole="header" style={common.title}>{readableEvent(data.title)}</Text>}
                {!!data.subtitle && topic !== 'news' && !setPicker &&
                  <Text style={common.caption}>{data.subtitle}</Text>}
                {!!data.hero?.length && <Hero sides={data.hero} />}
                {eventFacts && !query && <Pressable accessibilityRole="button" accessibilityLabel="Event information"
                  accessibilityState={{expanded:showFacts}} onPress={() => setShowFacts(!showFacts)} style={styles.eventSummary}>
                  <Icon name="map-marker-outline" color={ui.accent} size={21} />
                  <View style={common.flex}>
                    <Text style={common.name}>{eventFacts.rows[0].value}</Text>
                    {eventFacts.rows.length > 1 && <Text style={common.caption}>{eventFacts.rows[1].value}</Text>}
                  </View>
                  <Icon name={showFacts ? 'chevron-up' : 'chevron-down'} color={ui.sub} size={22} />
                </Pressable>}
                {topic === 'news' ? <View style={styles.pager}>
                  <Text style={[common.caption,common.flex]}>{data.subtitle}</Text>
                  {data.actions?.map(a => <Pressable key={a.to} accessibilityRole="button" accessibilityLabel={a.title}
                    onPress={() => setTarget(a.to)} style={styles.pageButton}>
                    {a.title === 'Newer' && <Icon name="chevron-left" size={17} color={ui.accent} />}
                    <Text style={styles.actionText}>{a.title}</Text>
                    {a.title === 'Older' && <Icon name="chevron-right" size={17} color={ui.accent} />}
                  </Pressable>)}
                </View> : !!data.actions?.length && (
                  <View style={styles.actions}>
                    {data.actions.map(a => (
                      <Pressable key={a.to} accessibilityRole="button" accessibilityLabel={a.title}
                        onPress={() => {feedback(); openPage(a.to);}}
                        style={({pressed}) => [styles.action,pressed && common.pressed]}>
                        <Text style={styles.actionText}>{a.title}</Text>
                        <Icon name={a.to.startsWith('https:') ? 'arrow-top-right' : 'chevron-right'} size={16} color={ui.accent} />
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            }
            ListEmptyComponent={<Notice title={query ? 'No matches found' : 'Nothing published yet'}
              text={query ? 'Try another name or a shorter search.' : data.empty || 'Try a different day or selection.'}
              action={query ? 'Clear search' : 'Refresh'} onPress={query ? () => setText('') : refresh} />}
            renderItem={({item:{row,group,first,last,count}}) => (
              <>
                {first && topic !== 'news' && <View style={styles.group}>
                  <View style={common.row}>
                    <Text accessibilityRole="header" style={[common.section,common.flex]}>
                      {topic === 'compare' && group.title === caption ? 'Match statistics' : group.title}
                    </Text>
                    {count > 2 && !['facts','story','compare'].includes(group.kind ?? '') &&
                      <Text style={common.caption}>{count}</Text>}
                  </View>
                  {!!group.caption && <Text style={common.caption}>{group.caption}</Text>}
                  {!!group.labels && <ComparedNames labels={names?.length === 2 ? names : group.labels} />}
                  {group.kind === 'innings' && <ProgressChart rows={group.rows} />}
                </View>}
                <GuideRow item={row} kind={group.kind} first={first} last={last} clock={clock}
                  compact={topic === 'score' && !!row.sides} />
              </>
            )} />}
    </Screen>
  );
}

export default function Browse() {
  const { target } = useLocalSearchParams<{ target?:string }>();
  return <Browser key={target} initial={target || 'calendar'} />;
}

const styles = StyleSheet.create({
  top: { ...common.header,paddingLeft:6,minHeight:56 },
  spinner: { width:48,height:48 },
  list: { ...common.content,paddingBottom:42 },
  controls: { paddingHorizontal:16, gap:8, paddingBottom:3 },
  race: { ...common.caption, alignSelf:'center', marginLeft:4 },
  control: { ...common.row, gap:6, backgroundColor:ui.raised,borderRadius:22,paddingLeft:14,paddingRight:10,minHeight:38,maxWidth:235 },
  selection: { fontFamily:'InterMedium',fontSize:13,color:ui.white,flexShrink:1 },
  heading: { paddingTop:7,gap:10 },
  eventSummary: { ...common.row, minHeight:62, backgroundColor:ui.panel, padding:13, borderRadius:15 },
  alert: { ...common.row,padding:14,backgroundColor:'#2E2619',borderRadius:14 },
  search: { ...common.row,backgroundColor:ui.panel,marginHorizontal:16,marginVertical:5,paddingLeft:12,borderRadius:14 },
  input: { fontFamily:'Inter',color:ui.white,fontSize:16,flex:1,minHeight:48 },
  actions: { flexDirection:'row',flexWrap:'wrap',gap:7 },
  pager: { ...common.row,paddingBottom:5 },
  pageButton: { ...common.row,minHeight:48,gap:1,paddingHorizontal:5 },
  action: { ...common.row, gap:4, borderColor:ui.line,borderWidth:1,borderRadius:14,paddingHorizontal:12,minHeight:48 },
  actionText: { fontFamily:'InterMedium',color:ui.accent,fontSize:13,flexShrink:1 },
  group: { gap:5, marginTop:17, marginBottom:10 },
});
