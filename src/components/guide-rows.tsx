import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { scoreSeries, type Entry, type Group, type Person } from '../data/guide';
import { openPage } from '../data/navigation';
import { displayName } from '../data/players';
import { enrichPlayer } from '../data/portraits';
import { site } from '../data/scoreboard';
import { Avatar, Flag } from './identity';
import { TableArt } from './table-art';
import { common, IconButton, Screen, ui, useReducedMotion } from './ui';

const time = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const local = (stamp: string, format = time) => stamp && Number.isFinite(Date.parse(stamp)) ? format.format(Date.parse(stamp)) : '';
const profile = (id: string, name: string, nation: string, photo: string) =>
  router.push({ pathname: '/player', params: { id,name,nation,photo } });
const person = (p: Person) => enrichPlayer({ id:p.player, name:p.name || 'TBD', nation:p.nation, photo:p.photo });
const external = (path: string) => path.startsWith('https://');

function Picture({ uri, logo = false }: { uri: string; logo?: boolean }) {
  const [failed, setFailed] = useState('');
  const source = uri.startsWith('/') ? site + uri : uri;
  if (source === failed || !source.startsWith('https://')) return null;
  return <Image style={logo ? styles.logo : styles.photo} source={source} cachePolicy="memory-disk"
    contentFit={logo ? 'contain' : 'cover'} recyclingKey={source} onError={() => setFailed(source)} />;
}

export function Hero({ sides }: { sides: Person[] }) {
  const { width } = useWindowDimensions();
  const single = sides.length === 1;
  return (
    <View style={styles.hero}>
      <TableArt />
      {sides.map((p,i) => {
        const player = person(p);
        return (
          <Pressable key={i} disabled={!p.player} accessibilityRole={p.player ? 'button' : undefined}
            accessibilityLabel={[player.name,p.score,p.note].filter(Boolean).join(', ')}
            onPress={() => profile(p.player,player.name,p.nation,p.photo)}
            style={({ pressed }) => [styles.contender, pressed && common.pressed]}>
            {(!!p.photo || !!p.player) && <Avatar player={player} size={single ? 78 : width < 360 ? 52 : 66} badge />}
            <Text style={styles.playerName}>{player.name}</Text>
            {!!p.score && <Text style={[styles.score, p.winner && styles.winning]}>{p.score}</Text>}
            {!!p.note && <Text style={styles.heroNote}>{p.note}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

function PhotoViewer({ uri, title, children }: { uri:string; title:string; children:React.ReactNode }) {
  const [open,setOpen] = useState(false);
  const reduced = useReducedMotion();
  const source = uri.startsWith('/') ? site + uri : uri;
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={'View photo' + (title ? ', ' + title : '')}
      onPress={() => setOpen(true)}>{children}</Pressable>
    {open && <Modal visible onRequestClose={() => setOpen(false)} animationType={reduced ? 'none' : 'fade'}>
      <Screen detail>
        <View style={common.header}>
          <Text style={[common.name,common.flex]} numberOfLines={3}>{title || 'Photo'}</Text>
          <IconButton icon="close" label="Close photo" onPress={() => setOpen(false)} />
        </View>
        <Image source={source} style={common.flex} contentFit="contain" cachePolicy="memory-disk" />
      </Screen>
    </Modal>}
  </>;
}

export function Cover({ uri }: { uri: string }) {
  return <PhotoViewer uri={uri} title=""><Picture uri={uri} /></PhotoViewer>;
}

export function ProgressChart({ rows }: { rows: Entry[] }) {
  const chartWidth = useRef(0);
  const [selected, setSelected] = useState<number | null>(null);
  const active = Math.min(rows.length - 1, selected ?? rows.length - 1);
  const series = scoreSeries(rows);
  const max = Math.max(1,...series.flatMap(r => [r.left, r.right]));
  const x = (index: number) => 7 + (index + 1) / rows.length * 286;
  const y = (score: number) => 107 - score / max * 99;
  const selectedRow = rows[active];
  if (!selectedRow) return null;
  return (
    <View style={styles.graph}>
      <Pressable accessibilityRole="adjustable" accessibilityLabel="Inning score"
        accessibilityValue={{min:1,max:rows.length,now:active+1,
          text:'Inning ' + selectedRow.title + ', ' + series[active].left + ' to ' + series[active].right}}
        accessibilityActions={[{name:'increment'},{name:'decrement'}]}
        onAccessibilityAction={e => setSelected(Math.min(rows.length-1,Math.max(0,
          active + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}
        onPress={e => {
          const width = chartWidth.current;
          const at = e.nativeEvent.locationX;
          setSelected(width && Number.isFinite(at) ? Math.max(0, Math.min(rows.length-1,
            Math.round((at / width * 300 - 7) / 286 * rows.length) - 1)) : (active + 1) % rows.length);
        }}
        onLayout={e => { chartWidth.current = e.nativeEvent.layout.width; }}>
        <View pointerEvents="none">
          <Svg width="100%" height={120} viewBox="0 0 300 116" preserveAspectRatio="none">
            {[8,41,74,107].map(v => <Line key={v} x1={7} x2={293} y1={v} y2={v} stroke="#364046" />)}
            <Line x1={x(active)} x2={x(active)} y1={4} y2={110} stroke={ui.sub} strokeDasharray="3 4" />
            {(['left','right'] as const).map((side,i) => {
              const colour = i ? ui.yellow : ui.accent;
              return <Polyline key={side} stroke={colour} strokeWidth={2.2} strokeLinejoin="round" fill="none"
                points={'7,107 ' + series.map((point,j) => x(j) + ',' + y(point[side])).join(' ')} />;
            })}
            {(['left','right'] as const).map((side,i) => (
              <Circle key={side} cx={x(active)} cy={y(series[active][side])} r={3.8}
                stroke={ui.panel} strokeWidth={1.5} fill={i ? ui.yellow : ui.accent} />
            ))}
          </Svg>
        </View>
      </Pressable>
      <View style={styles.spread}>
        <Text style={[styles.total, styles.winning]}>{series[active].left}</Text>
        <View style={styles.metric}>
          <Text style={common.name}>Inning {selectedRow.title}</Text>
          <Text style={styles.small}>Tap to inspect</Text>
        </View>
        <Text style={[styles.total, styles.end, { color: ui.yellow }]}>{series[active].right}</Text>
      </View>
    </View>
  );
}

export function ComparedNames({ labels }: { labels: string[] }) {
  return (
    <View style={styles.names}>
      <Text style={[styles.small,common.flex,styles.winning]}>{displayName(labels[0] ?? '')}</Text>
      <Text style={[styles.small,common.flex,styles.end,{color:ui.yellow}]}>{displayName(labels[1] ?? '')}</Text>
    </View>
  );
}

function Comparison({ item, inning }: { item: Entry; inning: boolean }) {
  const numeric = (v: string) => Number(v.replace(/[₩,%]/g,''));
  const left = numeric(item.left), right = numeric(item.right);
  const bars = !inning && left >= 0 && right >= 0 && left + right > 0 && Number.isFinite(left + right);
  return (
    <View style={styles.compare}>
      <View style={styles.spread}>
        <Text style={styles.figure}>{item.left}</Text>
        <View style={styles.metric}>
          <Text style={styles.metricName}>{item.title}</Text>
          {!!item.note && <Text style={styles.small}>{item.note}</Text>}
        </View>
        <Text style={[styles.figure,styles.end]}>{item.right}</Text>
      </View>
      {bars && <View style={styles.track}>
        {left > 0 && <View style={[styles.segment,{flex:left,backgroundColor:ui.accent}]} />}
        {right > 0 && <View style={[styles.segment,{flex:right,backgroundColor:ui.yellow}]} />}
      </View>}
    </View>
  );
}

function Match({ item, clock }: { item: Entry; clock?: Intl.DateTimeFormat }) {
  return (
    <View style={styles.match}>
      <View style={styles.spread}>
        <Text style={[styles.small,common.flex]}>{item.title}</Text>
        {!!item.at && <Text style={styles.small}>{local(item.at,clock)}</Text>}
        {!!item.to && <Icon name="chevron-right" size={17} color={ui.dim} />}
      </View>
      {!!item.subtitle && <Text style={common.caption}>{item.subtitle}</Text>}
      {item.sides?.map((side,index) => (
        <View key={index} style={common.row}>
          {side.nation ? <Flag nation={side.nation} /> : <View style={[styles.pip, { backgroundColor:index ? ui.yellow : ui.white }]} />}
          <View style={common.flex}>
            <Text style={[common.name,side.winner && styles.winning]}>{person(side).name}</Text>
            {!!side.note && <Text style={styles.small}>{side.note}</Text>}
          </View>
          {!!side.score && <Text style={[styles.total,side.winner && styles.winning]}>{side.score}</Text>}
        </View>
      ))}
      {!!item.note && <Text style={styles.small}>{item.note}</Text>}
    </View>
  );
}

function SetLine({ item }: { item: Entry }) {
  const [a,b] = item.sides ?? [];
  return (
    <View style={styles.setLine}>
      <Text style={[styles.total,a?.winner && styles.winning]}>{a?.score}</Text>
      <View style={[common.row,styles.setLabel]}>
        <Text style={common.name}>{item.title}</Text>
        {!!item.subtitle && <Text style={styles.small}>{item.subtitle}</Text>}
        <Icon name="chevron-right" size={16} color={ui.sub} />
      </View>
      <Text style={[styles.total,styles.end,b?.winner && {color:ui.yellow}]}>{b?.score}</Text>
    </View>
  );
}

function Standard({ item, kind }: { item: Entry; kind: Group['kind'] }) {
  const media = kind === 'story';
  const player = item.player && enrichPlayer({ id:item.player, name:item.title, photo:item.photo, nation:item.nation });
  if (kind === 'facts') return item.value.length > 60 ? (
    <View style={styles.longFact}>
      <Text style={common.caption}>{item.title}</Text>
      <Text style={styles.body} selectable>{item.value}</Text>
    </View>
  ) : (
    <View style={styles.fact}>
      <Text style={styles.factTitle}>{item.title}</Text>
      <Text style={[common.name,styles.factValue]} selectable>{item.value}</Text>
    </View>
  );
  if (media) return (
    <View style={styles.story}>
      {!!item.image && <Picture uri={item.image} />}
      {!!item.subtitle && <Text style={styles.small}>{item.subtitle}</Text>}
      {!!item.title && <Text selectable={!item.to} style={item.to ? styles.headline : styles.body}>{item.title}</Text>}
      {!!item.note && <Text style={common.caption}>{item.note}</Text>}
    </View>
  );
  return (
    <View style={styles.row}>
      {item.rank != null && <Text style={[styles.rank, item.rank <= 3 && { color:ui.yellow }]}>{item.rank}</Text>}
      {player ? <Avatar player={player} size={36} badge />
        : item.photo ? <Picture uri={item.photo} logo /> : item.nation ? <Flag nation={item.nation} /> : null}
      <View style={common.flex}>
        <Text style={common.name}>{player ? player.name : item.title}</Text>
        {!!item.subtitle && <Text style={common.caption}>{item.subtitle}</Text>}
        {!!item.at && <Text style={styles.small}>{local(item.at)}</Text>}
        {!!item.note && <Text style={styles.note}>{item.note}</Text>}
      </View>
      {!!item.value && <View style={styles.number}>
        <Text style={styles.amount}>{item.value}</Text>
        {!!item.detail && <Text style={[styles.small,styles.end]}>{item.detail}</Text>}
      </View>}
      {!!item.to && !item.value && <Icon name={external(item.to) ? 'arrow-top-right' : 'chevron-right'} size={17} color={ui.sub} />}
    </View>
  );
}

export const GuideRow = memo(function GuideRow({ item, kind, first, last, clock, compact }: {
  item: Entry; kind: Group['kind']; first: boolean; last: boolean; clock?: Intl.DateTimeFormat; compact?:boolean;
}) {
  const action = item.to ? () => openPage(item.to) :
    item.player ? () => profile(item.player,item.title,item.nation,item.photo) : undefined;
  const article = kind === 'story';
  const content = kind === 'compare' || kind === 'innings' ? <Comparison item={item} inning={kind === 'innings'} />
    : compact ? <SetLine item={item} /> : item.sides ? <Match item={item} clock={clock} /> : <Standard item={item} kind={kind} />;
  const shape = [!article && styles.panel, first && styles.first, last && styles.last, !first && !article && styles.rule];
  if (article && item.image && (!item.to || /\.(png|jpe?g|webp|gif)($|\?)/i.test(item.to))) {
    return <PhotoViewer uri={item.image} title={item.title}>{content}</PhotoViewer>;
  }
  if (!action) return <View style={shape}>{content}</View>;
  return (
    <Pressable accessibilityRole={external(item.to) ? 'link' : 'button'} onPress={action}
      style={({pressed}) => [...shape,pressed && common.pressed]}>{content}</Pressable>
  );
});

const styles = StyleSheet.create({
  hero: { flexDirection:'row', justifyContent:'center', gap:12, padding:16, borderRadius:19, overflow:'hidden', borderWidth:1, borderColor:'#344C3D' },
  contender: { flex:1, alignItems:'center', justifyContent:'flex-start', gap:5 },
  playerName: { ...common.name, marginTop:5, textAlign:'center', flexGrow:1, textAlignVertical:'center' },
  heroNote: { ...common.caption, color:'#CBD9CE', textAlign:'center' },
  score: { fontFamily:'Score', fontSize:34, color:ui.white },
  winning: { color:ui.accent },
  panel: { backgroundColor:ui.panel, paddingHorizontal:14 },
  first: { borderTopLeftRadius:16, borderTopRightRadius:16 },
  last: { borderBottomLeftRadius:16, borderBottomRightRadius:16 },
  rule: { borderTopColor:ui.line, borderTopWidth:StyleSheet.hairlineWidth },
  row: { ...common.row, paddingVertical:13, minHeight:55, gap:9 },
  rank: { fontFamily:'Score', fontSize:17, color:ui.sub, minWidth:22, textAlign:'center' },
  number: { maxWidth:'42%', alignItems:'flex-end' },
  amount: { fontFamily:'Score', fontSize:18, color:ui.white, textAlign:'right', fontVariant:['tabular-nums'] },
  small: { fontFamily:'Inter', color:ui.sub, fontSize:12, lineHeight:17 },
  note: { fontFamily:'Inter', color:ui.sub, fontSize:12, lineHeight:18, marginTop:4 },
  fact: { ...common.row, paddingVertical:12 },
  longFact: { paddingVertical:14, gap:5 },
  factTitle: { ...common.caption, flex:1 },
  factValue: { textAlign:'right', flex:1.5, fontSize:14 },
  logo: { width:40,height:40,borderRadius:10,backgroundColor:'#F5F6FA' },
  photo: { width:'100%', aspectRatio:1.7, borderRadius:14, backgroundColor:ui.panel },
  story: { paddingBottom:19, gap:7 },
  headline: { ...common.section, fontSize:18, lineHeight:25 },
  body: { color:'#E4E9E7', fontSize:16, fontFamily:'Inter', lineHeight:26 },
  match: { paddingVertical:12, gap:8 },
  setLine: { ...common.row, minHeight:54, paddingVertical:10 },
  setLabel: { flex:1, justifyContent:'center', gap:7, flexWrap:'wrap' },
  pip: { width:8,height:8,borderRadius:4 },
  total: { fontFamily:'Score',fontSize:20,color:ui.white,minWidth:32 },
  names: { ...common.row, paddingVertical:10, paddingHorizontal:12 },
  end: { textAlign:'right' },
  spread: { ...common.row, justifyContent:'space-between',gap:6 },
  graph: { ...common.card, gap:8, marginBottom:11 },
  compare: { paddingVertical:12, gap:7 },
  figure: { ...common.name, fontSize:14, flex:1, fontVariant:['tabular-nums'] },
  metric: { alignItems:'center', maxWidth:'37%' },
  metricName: { ...common.caption,textAlign:'center' },
  track: { flexDirection:'row', gap:4 },
  segment: { height:4,borderRadius:2 },
});
