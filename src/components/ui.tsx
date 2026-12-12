import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { selectionAsync } from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { AccessibilityInfo, Alert, Animated, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { site, type Player } from '../data/scoreboard';
import { useFollowing } from '../data/following';
import { Avatar, Flag, nationCode } from './identity';
import { ui } from './palette';
export { ui };

export function feedback() {
  if (Platform.OS !== 'web') void selectionAsync().catch(() => {});
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

export const common = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1 },
  title: { fontSize: 26, color: ui.white, fontFamily: 'InterBold', letterSpacing: -1.05 },
  section: { fontSize: 20, color: ui.white, fontFamily: 'InterBold', letterSpacing: -0.65 },
  name: { fontSize: 15, color: ui.white, fontFamily: 'InterMedium', letterSpacing: -0.25 },
  caption: { fontSize: 13, color: ui.sub, fontFamily: 'Inter', lineHeight: 19 },
  label: { fontSize: 11, color: ui.sub, letterSpacing: 1.05, fontFamily: 'InterBold' },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 18, paddingRight: 8, minHeight: 62, gap: 6 },
  content: { paddingHorizontal: 16, paddingBottom: 28 },
  card: { backgroundColor: ui.panel, borderRadius: 18, padding: 16 },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    minHeight: 50, borderRadius: 15, backgroundColor: ui.accent, padding: 12 },
  buttonText: { color: ui.bg, fontSize: 15, fontFamily: 'InterBold', textAlign: 'center', flexShrink: 1 },
  pressed: { opacity: 0.65 },
});

export function Screen({ children, detail }: { children: ReactNode; detail?: boolean }) {
  return (
    <SafeAreaView style={styles.screen} edges={detail ? undefined : ['top','left','right']}>
      <View style={styles.wrap}>{children}</View>
    </SafeAreaView>
  );
}

export function LoadingRows({ board = false }: { board?: boolean }) {
  const [opacity] = useState(() => new Animated.Value(1));
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const pulse = Animated.loop(Animated.sequence([0.48, 1].map(toValue =>
      Animated.timing(opacity, { toValue, duration: 850, useNativeDriver: true, isInteraction: false }))));
    pulse.start();
    return () => { pulse.stop(); opacity.setValue(1); };
  }, [opacity, reduced]);
  return (
    <Animated.View accessible accessibilityLabel={board ? 'Loading scores' : 'Loading players'}
      accessibilityRole="progressbar" style={{ opacity }}>
      {board && <View style={styles.placeholder} />}
      {[1, 2, 3, 4].map(item => (
        <View key={item} style={styles.player}>
          <View style={styles.ghostFace} />
          <View style={common.flex}>
            <View style={[styles.ghostLine, { width: item % 2 ? '50%' : '67%' }]} />
            <View style={[styles.ghostLine, { width: '34%' }]} />
          </View>
        </View>
      ))}
    </Animated.View>
  );
}

export function IconButton({ icon, label, onPress, color = ui.white, disabled = false, size = 23 }: {
  icon: ComponentProps<typeof Icon>['name']; label: string; onPress: () => void;
  color?: string; disabled?: boolean; size?: number;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled}
      onPress={onPress} style={({ pressed }) => [styles.tap, (pressed || disabled) && styles.tapActive]}>
      <Icon name={icon} size={size} color={color} />
    </Pressable>
  );
}

export function Filters<T extends string>({ options, value, onPick, liveCount = 0, compact }: {
  options: readonly T[]; value: T; onPick: (value: T) => void; liveCount?: number; compact?: boolean;
}) {
  return (
    <View style={compact ? styles.compact : styles.filters}>
      {options.map(item => (
        <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: value === item }}
          accessibilityLabel={item} onPress={() => { if (item !== value) { feedback(); onPick(item); } }}
          style={({ pressed }) => [styles.filter, compact && styles.smallTab, pressed && common.pressed]}>
          {item === 'Live' && <View style={[styles.dot, { backgroundColor: liveCount ? ui.urgent : ui.dim }]} />}
          <Text style={[styles.filterText, value === item && styles.selected]}>{item}</Text>
          {item === 'Live' && liveCount > 0 && <Text style={styles.liveCount}>{liveCount}</Text>}
          {value === item && <View style={styles.indicator} />}
        </Pressable>
      ))}
    </View>
  );
}

export function Notice({ title, text, icon = 'billiards-rack', action, onPress }: {
  title: string; text: string; icon?: ComponentProps<typeof Icon>['name']; action?: string; onPress?: () => void;
}) {
  return (
    <View style={styles.notice}>
      <View style={styles.noticeMark}><Icon name={icon} size={30} color={ui.accent} /></View>
      <Text style={[common.section, styles.center]}>{title}</Text>
      <Text style={[common.caption, styles.center]}>{text}</Text>
      {action && <Pressable accessibilityRole="button" onPress={onPress} style={common.button}>
        <Text style={common.buttonText}>{action}</Text>
      </Pressable>}
    </View>
  );
}

export async function openHub(path: string) {
  try {
    const url = new URL(path, site);
    if (url.origin !== new URL(site).origin) throw new Error('Unexpected destination');
    await Linking.openURL(url.href);
  } catch {
    Alert.alert('Could not open PBA Hub', 'Try again in your browser.');
  }
}

export function FollowButton({ player }: { player: Player }) {
  const { ids, ready, toggle } = useFollowing();
  if (!player.id) return null;
  const saved = ids.has(player.id);
  return <IconButton icon={saved ? 'star' : 'star-outline'} color={saved ? ui.accent : ui.sub}
    label={(saved ? 'Unfollow ' : 'Follow ') + player.name}
    onPress={() => { feedback(); void toggle(player); }} disabled={!ready} />;
}

export function PlayerRow({ player, subtitle, onPress }: { player: Player; subtitle?: string; onPress?: () => void }) {
  const league = player.tour ?? (player.id.startsWith('umb:') ? 'UMB' : 'PBA');
  const country = nationCode(player.nation);
  return (
    <View style={styles.player}>
      <Pressable accessibilityRole="button" accessibilityLabel={player.name + ' profile'}
        disabled={!player.id} style={({ pressed }) => [common.row, common.flex, pressed && common.pressed]}
        onPress={onPress ?? (() => router.push({ pathname: '/player', params: { id: player.id } }))}>
        <Avatar player={player} />
        <View style={[common.flex, styles.playerInfo]}>
          <Text style={common.name} numberOfLines={2}>{player.name}</Text>
          <View style={styles.meta}>
            <Flag nation={country} size={15} />
            <Text style={[styles.subtitle, common.flex]} numberOfLines={2}>
              {[country, subtitle ?? league].filter(Boolean).join('  ·  ')}
            </Text>
          </View>
        </View>
      </Pressable>
      <FollowButton player={player} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ui.bg },
  placeholder: { height: 218, borderRadius: 20, marginBottom: 8, backgroundColor: ui.panel },
  ghostFace: { width: 44, height: 44, backgroundColor: ui.raised, borderRadius: 22 },
  ghostLine: { height: 12, backgroundColor: ui.raised, borderRadius: 4, margin: 4 },
  wrap: { flex: 1, width: '100%', maxWidth: 700, alignSelf: 'center' },
  tap: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 24 },
  tapActive: { backgroundColor: ui.raised, opacity: .75 },
  filters: { flexDirection: 'row', borderBottomColor: ui.line, borderBottomWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12 },
  compact: { flexDirection: 'row', alignItems: 'center' },
  smallTab: { flex: 0, minWidth: 56, paddingHorizontal: 11 },
  filter: { flex: 1, minHeight: 48, flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center' },
  filterText: { fontSize: 15, color: ui.sub, fontFamily: 'InterMedium', letterSpacing: -.2, flexShrink: 1, textAlign: 'center' },
  selected: { color: ui.accent },
  indicator: { position: 'absolute', bottom: 0, height: 3, left: '16%', right: '16%', borderTopLeftRadius: 3,
    borderTopRightRadius: 3, backgroundColor: ui.accent },
  dot: { width: 6, height: 6, borderRadius: 3 },
  liveCount: { fontSize: 12, fontFamily: 'InterBold', color: ui.urgent },
  center: { textAlign: 'center', maxWidth: 300 },
  notice: { paddingHorizontal: 12, paddingVertical: 32, alignItems: 'center', gap: 10 },
  noticeMark: { borderRadius: 34, width: 66, height: 66, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#252E1D', marginBottom: 5 },
  player: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, gap: 6,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: ui.line },
  playerInfo: { gap: 4 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  subtitle: { fontFamily: 'Inter', fontSize: 12, color: ui.sub },
});
