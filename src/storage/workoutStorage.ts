
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Workout } from '../types/workout';

const STORAGE_KEY = '@gymtracker/workouts';

// Retrieve all saved workouts
export async function getWorkouts(): Promise<Workout[]> {
  const storedData = await AsyncStorage.getItem(STORAGE_KEY);

  if (storedData === null) {
    return [];
  }

  const workouts = JSON.parse(storedData);

  if (!Array.isArray(workouts)) {
    throw new Error('Invalid workout storage data');
  }

  return workouts;
}

// Save a workout
export async function saveWorkout(
  workout: Workout
): Promise<void> {
  const existingWorkouts = await getWorkouts();

  const updatedWorkouts = [
    workout,
    ...existingWorkouts.filter(
      (item) => item.id !== workout.id
    ),
  ];

  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedWorkouts)
  );
}

// Retrieve a specific workout
export async function getWorkout(
  id: string
): Promise<Workout | undefined> {
  const workouts = await getWorkouts();

  return workouts.find(
    (workout) => workout.id === id
  );
}

// Delete a specific workout
export async function deleteWorkout(
  id: string
): Promise<void> {
  const workouts = await getWorkouts();

  const updatedWorkouts = workouts.filter(
    (workout) => workout.id !== id
  );

  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedWorkouts)
  );
}

// Retrieve the most recent completed sets for an exercise
export async function getPreviousSets(exerciseId: string) {
    const workouts = await getWorkouts();
  
    const sortedWorkouts = [...workouts].sort(
      (a, b) =>
        new Date(b.startedAt).getTime() -
        new Date(a.startedAt).getTime()
    );
  
    for (const workout of sortedWorkouts) {
      if (!workout.finishedAt) continue;
  
      const matchingExercise = workout.exercises.find(
        (item) => item.exercise.id === exerciseId
      );
  
      if (matchingExercise) {
        const completedSets = matchingExercise.sets.filter(
          (set) => set.completed
        );
  
        if (completedSets.length > 0) {
          return completedSets;
        }
      }
    }
  
    return [];
  }
  