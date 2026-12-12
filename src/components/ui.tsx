import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { Alert, Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { site, type Player } from '../data/scoreboard';
import { useFollowing } from '../data/following';
import { profile } from '../data/players';

export const ui = {
  bg: '#0B0E14', panel: '#151A24', raised: '#202735', line: '#272E3B', sub: '#A1ADC2',
  white: '#F7F9FE', blue: '#80ABFF', primary: '#2E68EE', yellow: '#FFC65A', green: '#5BE6AD',
};
export const common = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1 },
  title: { fontSize: 25, color: ui.white, fontWeight: '700', letterSpacing: -0.8 },
  section: { fontSize: 19, color: ui.white, fontWeight: '700', letterSpacing: -0.4 },
  name: { fontSize: 16, color: ui.white, fontWeight: '600' },
  caption: { fontSize: 13, color: ui.sub, lineHeight: 19 },
  label: { fontSize: 11, color: ui.sub, letterSpacing: 0.9, fontWeight: '800' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, minHeight: 62, gap: 10 },
  content: { paddingHorizontal: 18, paddingBottom: 24 },
  card: { backgroundColor: ui.panel, borderRadius: 18, padding: 16 },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    minHeight: 50, borderRadius: 14, backgroundColor: ui.primary, paddingHorizontal: 12 },
  buttonText: { color: 'white', fontSize: 15, fontWeight: '700', textAlign: 'center' },
  pressed: { opacity: 0.66 },
});

export function Screen({ children, detail }: { children: ReactNode; detail?: boolean }) {
  return (
    <SafeAreaView style={styles.screen} edges={detail ? undefined : ['top','left','right']}>
      <View style={styles.wrap}>{children}</View>
    </SafeAreaView>
  );
}

export function IconButton({ icon, label, onPress, color = ui.white, disabled = false }: {
  icon: ComponentProps<typeof Icon>['name']; label: string; onPress: () => void;
  color?: string; disabled?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled}
      onPress={onPress} style={({ pressed }) => [styles.tap, (pressed || disabled) && common.pressed]}>
      <Icon name={icon} size={24} color={color} />
    </Pressable>
  );
}

export function Filters<T extends string>({ options, value, onPick }: {
  options: readonly T[]; value: T; onPick: (value: T) => void;
}) {
  return (
    <View style={styles.filters}>
      {options.map(item => (
        <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: value === item }}
          onPress={() => onPick(item)} style={[styles.filter, value === item && styles.picked]}>
          <Text style={[styles.filterText, value === item && { color: ui.white }]}>{item}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Notice({ title, text, icon = 'billiards-rack', action, onPress }: {
  title: string; text: string; icon?: ComponentProps<typeof Icon>['name']; action?: string; onPress?: () => void;
}) {
  return (
    <View style={[common.card, styles.notice]}>
      <Icon name={icon} size={33} color={ui.blue} />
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

export function Avatar({ player, size = 42 }: { player: Player; size?: number }) {
  const [broken, setBroken] = useState('');
  const initials = player.name.split(/\s+/).map(word => word[0]).slice(0, 2).join('').toUpperCase();
  const photo = player.photo?.startsWith('/') ? site + player.photo : player.photo;
  const shape = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={[styles.avatar, shape]}>
      {photo?.startsWith('https://') && broken !== photo
        ? <Image style={shape} source={{ uri: photo }} onError={() => setBroken(photo)} />
        : <Text style={{ color: ui.blue, fontSize: size * 0.36, fontWeight: '700' }}>{initials}</Text>}
    </View>
  );
}

export function PlayerRow({ player, subtitle }: { player: Player; subtitle?: string }) {
  const { ids, ready, toggle } = useFollowing();
  const saved = ids.has(player.id);
  const league = player.id.startsWith('umb:') ? 'UMB' : 'PBA';
  return (
    <View style={styles.player}>
      <Pressable accessibilityRole="link" accessibilityLabel={player.name + ' profile'} disabled={!player.id}
        style={[common.row, common.flex]} onPress={() => openHub(profile(player))}>
        <Avatar player={player} />
        <View style={common.flex}>
          <Text style={common.name} numberOfLines={2}>{player.name}</Text>
          <Text style={common.caption}>{[player.nation, subtitle ?? league].filter(Boolean).join(' · ')}</Text>
        </View>
      </Pressable>
      {!!player.id && <IconButton icon={saved ? 'star' : 'star-outline'} color={saved ? ui.yellow : ui.sub}
        label={(saved ? 'Unfollow ' : 'Follow ') + player.name} onPress={() => toggle(player)} disabled={!ready} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ui.bg },
  wrap: { flex: 1, width: '100%', maxWidth: 680, alignSelf: 'center' },
  tap: { minWidth: 46, minHeight: 46, justifyContent: 'center', alignItems: 'center' },
  filters: { flexDirection: 'row', gap: 7, marginHorizontal: 18, marginBottom: 14, marginTop: 4 },
  filter: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: ui.panel },
  picked: { backgroundColor: ui.primary },
  filterText: { fontSize: 14, color: ui.sub, fontWeight: '700' },
  center: { textAlign: 'center' },
  notice: { paddingVertical: 24, alignItems: 'center', gap: 10, marginTop: 12 },
  player: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 6,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: ui.line },
  avatar: { backgroundColor: '#203050', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
