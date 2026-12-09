
import type { Exercise } from '../data/exercise';

export type RoutineExercise = {
  id: string;
  exercise: Exercise;
  targetSets: number;
};

export type Routine = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  exercises: RoutineExercise[];
};
