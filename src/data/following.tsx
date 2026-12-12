import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert } from 'react-native';
import { savedPlayers, togglePlayer } from './players';
import type { Player } from './scoreboard';

const key = 'pbavn.following.v1';

function useSavedPlayers() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let current = true;
    AsyncStorage.getItem(key).then(value => {
      if (!current) return;
      if (value) setPlayers(savedPlayers.parse(JSON.parse(value)));
      setReady(true);
    }).catch(() => {
      if (current) Alert.alert('Couldn’t load following', 'Restart PBA Hub to retry.');
    });
    return () => { current = false; };
  }, []);

  return useMemo(() => ({
    players, ready,
    ids: new Set(players.map(p => p.id)),
    async toggle(player: Player) {
      if (!ready) return;
      const next = togglePlayer(players, player);
      setPlayers(next);
      try {
        await AsyncStorage.setItem(key, JSON.stringify(next));
      } catch {
        setPlayers(current => current === next ? players : current);
        Alert.alert('Couldn’t save changes', 'Please try again.');
      }
    },
  }), [players, ready]);
}

const Following = createContext<ReturnType<typeof useSavedPlayers> | null>(null);

export function FollowingProvider({ children }: { children: ReactNode }) {
  const saved = useSavedPlayers();
  return <Following.Provider value={saved}>{children}</Following.Provider>;
}

export function useFollowing() {
  const value = useContext(Following);
  if (!value) throw new Error('Missing FollowingProvider');
  return value;
}
