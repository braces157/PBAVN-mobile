import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ui } from '../../components/ui';

export default function Navigation() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: ui.blue,
      tabBarInactiveTintColor: ui.sub,
      tabBarStyle: { backgroundColor: ui.bg, borderTopColor: ui.line, height: 64 + bottom,
        paddingTop: 3, paddingBottom: bottom + 6 },
      tabBarLabelStyle: { fontWeight: '600', fontSize: 12 },
      tabBarHideOnKeyboard: true,
      sceneStyle: { backgroundColor: ui.bg },
    }}>
      <Tabs.Screen name="index" options={{
        title: 'Matches',
        tabBarIcon: ({ focused }) => <Icon name={focused ? 'scoreboard' : 'scoreboard-outline'} color={focused ? ui.blue : ui.sub} size={26} />,
      }} />
      <Tabs.Screen name="players" options={{
        title: 'Players',
        tabBarIcon: ({ focused }) => <Icon name={focused ? 'account-group' : 'account-group-outline'} color={focused ? ui.blue : ui.sub} size={26} />,
      }} />
      <Tabs.Screen name="following" options={{
        title: 'Following',
        tabBarIcon: ({ focused }) => <Icon name={focused ? 'star' : 'star-outline'} color={focused ? ui.blue : ui.sub} size={25} />,
      }} />
    </Tabs>
  );
}
