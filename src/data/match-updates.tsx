import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, Platform } from 'react-native';
import { agenda } from './agenda';
import { requestPermission, serialize, syncAlerts } from './alerts';
import { useFollowing } from './following';
import { useScoreboard } from './use-scoreboard';

const widget = Platform.OS === 'android'
  ? requireOptionalNativeModule<{save:(json:string)=>Promise<void>}>('NextMatch') : null;
const key = 'pbavn.daily.enabled';
const Settings = createContext({ enabled:false, busy:true, toggle:async () => {}, failed:false });
export const useMatchUpdates = () => useContext(Settings);

export function MatchUpdates({children}:{children:ReactNode}) {
  const { matches, scheduleReady, updatedAt } = useScoreboard();
  const { ids, ready } = useFollowing();
  const [enabled,setEnabled] = useState<boolean | null>(null);
  const [busy,setBusy] = useState(false);
  const [failed,setFailed] = useState(false);
  const lock = useRef(false);
  const fixtures = JSON.stringify(agenda(matches,ids,updatedAt));
  useEffect(() => {
    AsyncStorage.getItem(key).then(value => setEnabled(value === '1'))
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    if (!ready || !scheduleReady || !widget) return;
    void widget.save(JSON.stringify(JSON.parse(fixtures).slice(0,32))).catch(() => {});
  }, [ready,scheduleReady,fixtures]);

  useEffect(() => {
    if (busy || !enabled || !ready || (!scheduleReady && ids.size)) return;
    let current = true;
    void serialize(async () => {
      if (current) await syncAlerts(JSON.parse(fixtures),true);
    }).then(() => { if (current) setFailed(false); })
      .catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [busy,enabled,ready,scheduleReady,fixtures,ids.size]);

  async function toggle() {
    if (lock.current || enabled === null) return;
    lock.current = true;
    setBusy(true);
    try {
      if (!enabled && !await requestPermission()) {
        Alert.alert('Notifications are off','Allow notifications in system settings to get match alerts.');
        return;
      }
      await serialize(async () => {
        if (enabled) await syncAlerts([],false);
        await AsyncStorage.setItem(key,enabled ? '0' : '1');
      });
      setEnabled(!enabled);
      setFailed(false);
    } catch {
      Alert.alert('Couldn’t update match alerts','Please try again.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return <Settings.Provider value={{enabled:!!enabled,busy:busy || enabled === null,toggle,failed}}>
    {children}
  </Settings.Provider>;
}
