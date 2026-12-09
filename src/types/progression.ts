
import type { Exercise } from '../data/exercise';

export type ProgressionMetric =
  | 'weight'
  | 'volume'
  | 'estimated1RM'
  | 'reps';

export type ProgressionPeriod =
  | '1M'
  | '3M'
  | '6M'
  | '1Y'
  | 'All';

export type PerformanceSet = {
  weight: number;
  reps: number;
};

export type ExerciseSession = {
  workoutId: string;
  workoutName: string;
  date: string;
  sets: PerformanceSet[];
  totalSets: number;
  totalReps: number;
  maxWeight: number;
  maxReps: number;
  totalVolume: number;
  estimated1RM: number;
};

export type ExercisePersonalRecords = {
  heaviestSet: PerformanceSet | null;
  bestEstimated1RM: number;
  highestSessionVolume: number;
  highestReps: number;
};

export type ExerciseProgression = {
  exercise: Exercise;
  sessions: ExerciseSession[];
  totalSessions: number;
  totalSets: number;
  totalReps: number;
  totalVolume: number;
  records: ExercisePersonalRecords;
};

export type ProgressionPoint = {
  workoutId: string;
  date: string;
  value: number;
};
