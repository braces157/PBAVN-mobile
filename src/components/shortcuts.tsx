import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { openPage } from '../data/navigation';
import { common, ui } from './ui';

export function Shortcuts({ links }: { links: [string, string | undefined][] }) {
  return (
    <View style={styles.actions}>
      {links.map(([name, to]) => to ? (
        <Pressable key={name} accessibilityRole="button" accessibilityLabel={name}
          style={({ pressed }) => [styles.action,pressed && common.pressed]} onPress={() => openPage(to)}>
          <Text style={styles.label}>{name}</Text>
          <Icon name={to.startsWith('https:') ? 'arrow-top-right' : 'chevron-right'} size={16} color={ui.accent} />
        </Pressable>
      ) : null)}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection:'row', flexWrap:'wrap', gap:7 },
  action: { ...common.row, gap:4, minHeight:48, paddingHorizontal:10, borderWidth:1, borderRadius:14, borderColor:ui.line },
  label: { color:ui.accent, fontFamily:'InterMedium', fontSize:13 },
});
