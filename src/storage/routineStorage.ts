
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Routine } from '../types/routine';

const STORAGE_KEY = '@gymtracker/routines';

// Retrieve all routines
export async function getRoutines(): Promise<Routine[]> {
  const storedData = await AsyncStorage.getItem(
    STORAGE_KEY
  );

  if (storedData === null) {
    return [];
  }

  const routines = JSON.parse(storedData);

  if (!Array.isArray(routines)) {
    throw new Error('Invalid routine storage data');
  }

  return routines;
}

// Retrieve a specific routine
export async function getRoutine(
  id: string
): Promise<Routine | undefined> {
  const routines = await getRoutines();

  return routines.find(
    (routine) => routine.id === id
  );
}

// Create or update a routine
export async function saveRoutine(
  routine: Routine
): Promise<void> {
  const routines = await getRoutines();

  const existingIndex = routines.findIndex(
    (item) => item.id === routine.id
  );

  if (existingIndex >= 0) {
    routines[existingIndex] = routine;
  } else {
    routines.push(routine);
  }

  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(routines)
  );
}

// Delete a routine
export async function deleteRoutine(
  id: string
): Promise<void> {
  const routines = await getRoutines();

  const updatedRoutines = routines.filter(
    (routine) => routine.id !== id
  );

  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedRoutines)
  );
}
