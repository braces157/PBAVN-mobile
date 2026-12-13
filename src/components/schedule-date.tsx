import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addDay, kstToday, monthGrid } from '../data/guide';
import { common, feedback, IconButton, ui, useReducedMotion } from './ui';

const dateLabel = new Intl.DateTimeFormat('en-GB', {
  weekday:'short', month:'short', day:'numeric', year:'numeric', timeZone:'UTC',
});
const monthLabel = new Intl.DateTimeFormat('en-GB', { month:'long', year:'numeric', timeZone:'UTC' });

export function ScheduleDate({ value, onPick }: { value: string; onPick: (s: string) => void }) {
  const today = kstToday();
  const [open,setOpen] = useState(false);
  const [offset,setOffset] = useState(0);
  const {bottom} = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { first,days } = monthGrid(value,offset);
  function select(day: string) {
    setOpen(false);
    if (day !== value) { feedback(); onPick(day); }
  }
  return (
    <View style={styles.strip}>
      <IconButton icon="chevron-left" label="Previous day" onPress={() => select(addDay(value,-1))} />
      <Pressable accessibilityRole="button" accessibilityLabel="Choose schedule day"
        accessibilityValue={{text:dateLabel.format(Date.parse(value))}} accessibilityState={{expanded:open}}
        onPress={() => {setOffset(0);setOpen(true);}} style={styles.day}>
        <Icon name="calendar-blank-outline" size={19} color={ui.accent} />
        <Text style={styles.dateText}>{today === value ? 'Today · ' : ''}{dateLabel.format(Date.parse(value))}</Text>
        <Icon name="chevron-down" color={ui.sub} size={16} />
      </Pressable>
      <IconButton icon="chevron-right" label="Next day" onPress={() => select(addDay(value,1))} />
      <Modal transparent visible={open} onRequestClose={() => setOpen(false)} animationType={reduced ? 'none' : 'fade'}>
        <View style={styles.modal}>
          <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
          <View style={[styles.sheet,{paddingBottom:bottom+14}]} accessibilityViewIsModal>
            <View style={styles.head}>
              <Text style={[common.section,common.flex]}>Schedule date</Text>
              <IconButton icon="close" label="Close calendar" onPress={() => setOpen(false)} />
            </View>
            <ScrollView>
              <View style={common.row}>
                <IconButton icon="chevron-left" label="Previous month" onPress={() => setOffset(offset-1)} />
                <Text accessibilityRole="header" style={[common.name,common.flex,styles.center]}>
                  {monthLabel.format(Date.parse(first))}
                </Text>
                <IconButton icon="chevron-right" label="Next month" onPress={() => setOffset(offset+1)} />
              </View>
              <View style={styles.grid}>
                {['Mo','Tu','We','Th','Fr','Sa','Su'].map(day => <View key={day} style={styles.cell}>
                  <Text style={common.caption}>{day}</Text>
                </View>)}
                {days.map((day,i) => day ? (
                  <Pressable key={day} accessibilityRole="button" accessibilityLabel={dateLabel.format(Date.parse(day))}
                    accessibilityState={{selected:day === value}} onPress={() => select(day)} style={styles.cell}>
                    <View style={[styles.mark,day === today && styles.today,day === value && styles.selected]}>
                      <Text style={[common.name,day === value && styles.dark]}>{Number(day.slice(-2))}</Text>
                    </View>
                  </Pressable>
                ) : <View style={styles.cell} key={i} />)}
              </View>
              <Pressable accessibilityRole="button" onPress={() => select(today)} style={styles.jump}>
                <Text style={styles.jumpText}>Go to today</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { ...common.row, gap:2, marginHorizontal:16, borderRadius:15, backgroundColor:ui.panel },
  day: { ...common.row, flex:1, justifyContent:'center', minHeight:53, gap:6 },
  dateText: { ...common.name, flexShrink:1, textAlign:'center', fontSize:14 },
  modal: { flex:1, justifyContent:'flex-end', backgroundColor:'#0009' },
  sheet: { alignSelf:'center', width:'100%', maxWidth:540, maxHeight:'88%', backgroundColor:ui.panel,
    borderTopLeftRadius:24, borderTopRightRadius:24, paddingHorizontal:12, paddingTop:10 },
  head: { ...common.row, paddingLeft:8, borderBottomWidth:StyleSheet.hairlineWidth, borderBottomColor:ui.line },
  grid: { flexDirection:'row', flexWrap:'wrap' },
  cell: { width:'14.2857%', minHeight:47, alignItems:'center', justifyContent:'center' },
  center: { textAlign:'center' },
  mark: { minHeight:38, minWidth:38, alignItems:'center', justifyContent:'center', borderRadius:19 },
  today: { borderWidth:1, borderColor:ui.accent },
  selected: { backgroundColor:ui.accent },
  dark: { color:ui.bg },
  jump: { ...common.button, backgroundColor:ui.raised, marginTop:10 },
  jumpText: { ...common.buttonText, color:ui.accent },
});
