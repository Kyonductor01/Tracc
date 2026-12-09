import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_REST_TIMER_SETTINGS, type RestTimerSettings } from '../types/restTimer';

const STORAGE_KEY = '@gymtracker/restTimerSettings';

export async function getRestTimerSettings(): Promise<RestTimerSettings> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  const defaults = DEFAULT_REST_TIMER_SETTINGS;
  if (raw === null) return { ...defaults };
  const data = JSON.parse(raw);
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ...defaults };
  return {
    defaultDuration: Number.isInteger(data.defaultDuration) && data.defaultDuration >= 1 && data.defaultDuration <= 3600 ? data.defaultDuration : defaults.defaultDuration,
    autoStart: typeof data.autoStart === 'boolean' ? data.autoStart : defaults.autoStart,
    soundEnabled: typeof data.soundEnabled === 'boolean' ? data.soundEnabled : defaults.soundEnabled,
    vibrationEnabled: typeof data.vibrationEnabled === 'boolean' ? data.vibrationEnabled : defaults.vibrationEnabled,
  };
}

export async function saveRestTimerSettings(settings: RestTimerSettings): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}
