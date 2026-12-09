import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Workout } from '../types/workout';
import { getWorkout } from './workoutStorage';
const KEY = '@gymtracker/activeWorkout';
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
}
export function getActiveWorkout(): Promise<Workout | null> {
  return serial(async () => {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw === null) return null;
    const draft: Workout = JSON.parse(raw);
    if (!draft || typeof draft.id !== 'string' || typeof draft.name !== 'string' || !Number.isFinite(Date.parse(draft.startedAt)) || draft.finishedAt !== null || !Array.isArray(draft.exercises)) throw new Error('Invalid active workout');
    if (await getWorkout(draft.id)) { await AsyncStorage.removeItem(KEY); return null; }
    return draft;
  });
}
export function saveActiveWorkout(draft: Workout): Promise<void> {
  return serial(() => AsyncStorage.setItem(KEY, JSON.stringify(draft)));
}
export function clearActiveWorkout(): Promise<void> {
  return serial(() => AsyncStorage.removeItem(KEY));
}
