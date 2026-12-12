import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Player } from '../data/scoreboard';
import { Avatar } from './identity';
import { common, feedback, ui } from './ui';

export function PlayerStrip({ players, onSelect, selected }: {
  players: Player[]; onSelect: (player: Player) => void; selected?: string;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      {players.map(player => (
        <Pressable key={player.id} onPress={() => { feedback(); onSelect(player); }} accessibilityRole="button"
          accessibilityState={{ selected: selected === player.id }} accessibilityLabel={player.name}
          style={({ pressed }) => [styles.player, pressed && common.pressed]}>
          <View style={[styles.rim, player.id === selected && styles.selected]}>
            <Avatar player={player} size={55} badge />
          </View>
          <Text numberOfLines={1} style={[styles.name, player.id === selected && { color: ui.accent }]}>
            {player.name.split(' ').at(-1)}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 8 },
  player: { width: 76, alignItems: 'center', gap: 6 },
  rim: { padding: 3, borderRadius: 36, borderWidth: 2, borderColor: 'transparent' },
  selected: { borderColor: ui.accent },
  name: { fontFamily: 'InterMedium', color: ui.white, fontSize: 12, textAlign: 'center' },
});
