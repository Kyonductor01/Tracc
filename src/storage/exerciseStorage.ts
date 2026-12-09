
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    exercises,
    type Exercise,
  } from '../data/exercise';

const STORAGE_KEY = '@gymtracker/customExercises';

export async function getCustomExercises(): Promise<Exercise[]> {
  const storedData = await AsyncStorage.getItem(
    STORAGE_KEY
  );

  if (storedData === null) {
    return [];
  }

  const exercises = JSON.parse(storedData);

  if (!Array.isArray(exercises)) {
    throw new Error('Invalid exercise storage data');
  }

  return exercises;
}

export async function saveCustomExercise(
  exercise: Exercise
): Promise<void> {
  const exercises = await getCustomExercises();

  const existingIndex = exercises.findIndex(
    (item) => item.id === exercise.id
  );

  if (existingIndex >= 0) {
    exercises[existingIndex] = exercise;
  } else {
    exercises.push(exercise);
  }

  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(exercises)
  );
}

export async function deleteCustomExercise(
  id: string
): Promise<void> {
  const exercises = await getCustomExercises();

  const updatedExercises = exercises.filter(
    (exercise) => exercise.id !== id
  );

  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedExercises)
  );
}

export async function getCustomExercise(
  id: string
): Promise<Exercise | undefined> {
  const exercises = await getCustomExercises();

  return exercises.find(
    (exercise) => exercise.id === id
  );
}

export async function getAllExercises(): Promise<Exercise[]> {
    const customExercises = await getCustomExercises();
  
    return [...exercises, ...customExercises].sort(
      (a, b) => a.name.localeCompare(b.name)
    );
  }
  