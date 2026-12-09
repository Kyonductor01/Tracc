
import type { Exercise } from '../data/exercise';

export type WorkoutSet = {
  id: string;
  weight: string;
  reps: string;
  completed: boolean;
};

export type WorkoutExercise = {
    id: string;
    exercise: Exercise;
    sets: WorkoutSet[];
    previousSets?: WorkoutSet[];
  };

export type Workout = {
  id: string;
  name: string;
  startedAt: string;
  finishedAt: string | null;
  exercises: WorkoutExercise[];
};
