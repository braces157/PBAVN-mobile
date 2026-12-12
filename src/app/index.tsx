import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LiveMatch, openHub, ScheduleRow } from '../components/matches';
import { useScoreboard } from '../data/use-scoreboard';

const date = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

export default function MatchCentre() {
  const { tour, world, fixtures, refresh, refreshing } = useScoreboard();
  const loading = tour.isPending || world.isPending;
  const quiet = !loading && !tour.isError && !world.isError && !tour.data?.length && !world.data?.length;
  const errors = [
    tour.isError && 'PBA scores',
    world.isError && 'UMB scores',
    fixtures.isError && 'PBA schedule',
  ].filter(Boolean);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.container}>
        <View style={styles.brand}>
          <Image source={require('../../assets/icon.png')} style={styles.logo} />
          <Text style={styles.title}>PBA Hub</Text>
          <Text style={styles.date}>{date.format(new Date())}</Text>
        </View>
        <FlatList
          data={fixtures.data ?? []}
          keyExtractor={(item, index) => `${item.href}-${index}`}
          renderItem={({ item }) => <ScheduleRow fixture={item} />}
          refreshing={refreshing}
          onRefresh={refresh}
          contentContainerStyle={styles.content}
          ListHeaderComponent={
            <>
              {errors.length > 0 && (
                <Pressable accessibilityRole="button" onPress={refresh} style={styles.error}>
                  <Text style={styles.warning}>Couldn’t update {errors.join(', ')}. Tap to retry.</Text>
                </Pressable>
              )}
              <View style={styles.heading}>
                <Text accessibilityRole="header" style={styles.section}>Live now</Text>
                {loading && <ActivityIndicator color="#88B4FF" />}
              </View>
              {tour.data?.map(match => <LiveMatch key={match.id} match={match} stale={tour.isError} />)}
              {world.data?.map(match => <LiveMatch key={match.id} match={match} stale={world.isError} />)}
              {quiet && (
                <View style={styles.quiet}>
                  <View style={styles.balls}>
                    {['#FAFAFA', '#FFB128', '#F4395A'].map(color => (
                      <View key={color} style={[styles.ball, { backgroundColor: color }]} />
                    ))}
                  </View>
                  <Text style={styles.empty}>No matches in play</Text>
                  <Text style={styles.caption}>PBA · LPBA · Team League · UMB</Text>
                </View>
              )}
              <View style={styles.heading}>
                <Text accessibilityRole="header" style={styles.section}>PBA schedule</Text>
                <Text style={styles.caption}>Local time</Text>
              </View>
            </>
          }
          ListEmptyComponent={
            fixtures.isPending ? <ActivityIndicator style={styles.spinner} color="#88B4FF" />
              : fixtures.isError ? undefined : <Text style={styles.notice}>No upcoming fixtures published.</Text>
          }
          ListFooterComponent={
            <View style={styles.links}>
              <Pressable accessibilityRole="link" style={styles.link} onPress={() => openHub('/schedule')}>
                <Text style={styles.linkText}>PBA calendar ↗</Text>
              </Pressable>
              <Pressable accessibilityRole="link" style={styles.link} onPress={() => openHub('/umb/schedule')}>
                <Text style={styles.linkText}>UMB calendar ↗</Text>
              </Pressable>
            </View>
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#09090B' },
  container: { flex: 1, width: '100%', maxWidth: 700, alignSelf: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 20,
    gap: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#31343E' },
  logo: { width: 36, height: 36 },
  title: { flex: 1, fontSize: 21, fontWeight: '800', letterSpacing: -0.6, color: '#FAFAFA' },
  date: { fontSize: 14, color: '#B5BECE', fontWeight: '600' },
  content: { paddingHorizontal: 20, paddingBottom: 22 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 24, marginBottom: 5 },
  section: { flex: 1, fontSize: 23, fontWeight: '700', letterSpacing: -0.5, color: '#FAFAFA' },
  quiet: { marginTop: 12, borderRadius: 18, backgroundColor: '#111D33', borderColor: '#223656',
    borderWidth: 1, alignItems: 'center', paddingVertical: 26, paddingHorizontal: 10, gap: 6 },
  balls: { flexDirection: 'row', gap: 4, marginBottom: 7 },
  ball: { height: 15, width: 15, borderRadius: 8 },
  empty: { fontSize: 17, color: '#FAFAFA', fontWeight: '600' },
  caption: { fontSize: 13, color: '#ADBBD2' },
  notice: { color: '#B5BECE', paddingVertical: 20 },
  spinner: { marginVertical: 20 },
  links: { flexDirection: 'row', gap: 10, marginTop: 22 },
  link: { flex: 1, padding: 8, minHeight: 48, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#2E3E5B', borderRadius: 12 },
  linkText: { color: '#9EC3FF', fontSize: 14, fontWeight: '600', textAlign: 'center' },
  error: { marginTop: 16, padding: 14, borderRadius: 12, backgroundColor: '#2A2114' },
  warning: { color: '#FFCD82', lineHeight: 21 },
});
