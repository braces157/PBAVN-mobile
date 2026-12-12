import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { competitions, type Competition } from '../data/scoreboard';
import { common, feedback, IconButton, ui, useReducedMotion } from './ui';

export function Picker<T extends string | number | null>({ title, label, trigger, options, value, onPick }: {
  title: string; label: string; trigger: React.ReactNode;
  options: { value: T; label: string }[]; value: T; onPick: (choice: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const { bottom } = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const close = () => setOpen(false);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={label}
        accessibilityState={{ expanded: open }} accessibilityValue={{ text: options.find(o => o.value === value)?.label }}
        onPress={() => { Keyboard.dismiss(); setOpen(true); }}
        style={({ pressed }) => [styles.trigger, pressed && common.pressed]}>
        {trigger}
      </Pressable>
      <Modal transparent visible={open} onRequestClose={close} animationType={reduced ? 'none' : 'fade'}>
        <View style={styles.modal}>
          <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={close} />
          <View style={[styles.sheet, { paddingBottom: bottom + 14 }]} accessibilityViewIsModal>
            <View style={common.row}>
              <Text accessibilityRole="header" style={[common.section, common.flex]}>{title}</Text>
              <IconButton icon="close" label="Close picker" onPress={close} />
            </View>
            <ScrollView>
              {options.map(option => {
                const selected = option.value === value;
                return (
                  <Pressable key={option.value ?? 'all'} accessibilityRole="button" accessibilityLabel={option.label}
                    accessibilityState={{ selected }} style={({ pressed }) => [styles.option, pressed && common.pressed]}
                    onPress={() => { if (!selected) { feedback(); onPick(option.value); } close(); }}>
                    <Text style={[common.name, common.flex, selected && { color: ui.accent }]}>{option.label}</Text>
                    {selected && <Icon name="check" size={21} color={ui.accent} />}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const options = competitions.map(value => ({ value, label: value === 'All' ? 'All competitions' : value }));

export function CompetitionPicker({ value, onPick }: {
  value: Competition; onPick: (choice: Competition) => void;
}) {
  const tint = value === 'All' ? ui.white : ui.accent;
  return (
    <Picker title="Competition" label="Choose competition" options={options} value={value} onPick={onPick}
      trigger={
        <View style={[styles.pill, value !== 'All' && styles.active]}>
          <Text style={[styles.text, { color: tint }]}>{value === 'All' ? 'All competitions' : value}</Text>
          <Icon name="chevron-down" size={17} color={tint} />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  trigger: { minHeight: 48, minWidth: 48, flexShrink: 1, justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
    backgroundColor: ui.raised, paddingLeft: 13, paddingRight: 9, paddingVertical: 8, borderRadius: 22 },
  active: { backgroundColor: '#27301C' },
  text: { fontFamily: 'InterMedium', fontSize: 13, flexShrink: 1 },
  modal: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#0009' },
  sheet: { backgroundColor: ui.panel, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20,
    width: '100%', maxWidth: 700, alignSelf: 'center', maxHeight: '75%' },
  option: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderTopWidth: 1, borderTopColor: ui.line },
});
