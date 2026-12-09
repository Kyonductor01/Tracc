import { useEffect, useRef } from 'react';
import { AppState, Platform, Vibration } from 'react-native';
import { useAudioPlayer } from 'expo-audio';
import type { RestTimerState, RestTimerSettings } from '../types/restTimer';

let queue = Promise.resolve();
function enqueue(task: () => Promise<void>) {
  queue = queue.then(task).catch(error => console.warn('Rest notification:', error));
}

export function useRestNotifications(timer: RestTimerState, settings: RestTimerSettings) {
  const player = useAudioPlayer(require('../../assets/rest-complete.wav'));
  const previousStatus = useRef(timer.status);
  const wasBackground = useRef(false);
  const deadline = useRef<number | null>(null);
  const { status, endTime } = timer;
  const { soundEnabled, vibrationEnabled } = settings;
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') wasBackground.current = true;
      else if (deadline.current !== null && Date.now() < deadline.current) wasBackground.current = false;
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (status === 'running' && endTime !== deadline.current) {
      deadline.current = endTime;
      wasBackground.current = AppState.currentState !== 'active';
    }
    if (status === 'completed' && previousStatus.current !== 'completed' && AppState.currentState === 'active' && !wasBackground.current) {
      if (vibrationEnabled) Vibration.vibrate(350);
      if (soundEnabled) void player.seekTo(0).then(() => player.play()).catch(error => console.warn('Rest sound:', error));
    }
    previousStatus.current = status;
  }, [status, endTime, soundEnabled, vibrationEnabled, player]);
  useEffect(() => {
    if (status !== 'running' || endTime === null || (!soundEnabled && !vibrationEnabled)) return;
    let cancelled = false;
    let identifier: string | undefined;
    enqueue(async () => {
      const N = await import('expo-notifications');
      if (cancelled) return;
      N.setNotificationHandler({ handleNotification: async () => ({
        shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false,
      }) });
      const channelId = `rest-v3-${soundEnabled ? 'sound' : 'silent'}-${vibrationEnabled ? 'vibrate' : 'still'}`;
      if (Platform.OS === 'android') await N.setNotificationChannelAsync(channelId, {
        name: `Rest timer (${soundEnabled ? 'sound' : 'silent'}, ${vibrationEnabled ? 'vibration' : 'no vibration'})`,
        importance: N.AndroidImportance.HIGH,
        ...(soundEnabled ? { sound: 'default' } : {}),
        enableVibrate: vibrationEnabled,
        ...(vibrationEnabled ? { vibrationPattern: [0, 250, 150, 250] } : {}),
      });
      if (cancelled) return;
      let permission = await N.getPermissionsAsync();
      if (!permission.granted && permission.canAskAgain) permission = await N.requestPermissionsAsync();
      console.log('Rest notification permission:', permission.status);
      if (!permission.granted || cancelled || endTime <= Date.now()) return;
      identifier = await N.scheduleNotificationAsync({
        content: { title: 'Rest complete', body: 'Ready for your next set.', sound: soundEnabled ? 'default' : false },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: new Date(endTime), ...(Platform.OS === 'android' ? { channelId } : {}) },
      });
      console.log('Rest notification scheduled:', identifier);
    });
    return () => {
      cancelled = true;
      // Do not cancel a notification whose deadline has already arrived.
      const expired = Date.now() >= endTime;
      enqueue(async () => {
        if (identifier && !expired) {
          const N = await import('expo-notifications');
          await N.cancelScheduledNotificationAsync(identifier);
        }
      });
    };
  }, [status, endTime, soundEnabled, vibrationEnabled]);
}
