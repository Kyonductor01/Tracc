
import type { Exercise } from '../data/exercise';
import type { Workout } from '../types/workout';

import type {
  PerformanceSet,
  ExerciseSession,
  ExerciseProgression,
  ExercisePersonalRecords,
  ProgressionMetric,
  ProgressionPeriod,
  ProgressionPoint,
} from '../types/progression';

export function calculateEstimated1RM(
  weight: number,
  reps: number
): number {
  if (
    !Number.isFinite(weight) ||
    !Number.isFinite(reps) ||
    weight <= 0 ||
    reps <= 0 ||
    reps > 12
  ) {
    return 0;
  }

  if (reps === 1) {
    return weight;
  }

  return weight * (1 + reps / 30);
}

export function getRecordedExercises(
  workouts: Workout[],
  exerciseLibrary: Exercise[]
): Exercise[] {
  const recordedExercises = new Map<string, Exercise>();

  const sortedWorkouts = [...workouts].sort(
    (a, b) =>
      new Date(a.startedAt).getTime() -
      new Date(b.startedAt).getTime()
  );

  for (const workout of sortedWorkouts) {
    if (!workout.finishedAt) continue;

    for (const item of workout.exercises) {
      const hasCompletedSets = item.sets.some(
        (set) => set.completed
      );

      if (hasCompletedSets) {
        recordedExercises.set(
          item.exercise.id,
          item.exercise
        );
      }
    }
  }

  for (const exercise of exerciseLibrary) {
    if (recordedExercises.has(exercise.id)) {
      recordedExercises.set(
        exercise.id,
        exercise
      );
    }
  }

  return Array.from(
    recordedExercises.values()
  ).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
}

export function getExerciseSessions(
  workouts: Workout[],
  exerciseId: string
): ExerciseSession[] {
  const sessions: ExerciseSession[] = [];

  for (const workout of workouts) {
    if (!workout.finishedAt) continue;

    const matchingExercises =
      workout.exercises.filter(
        (item) =>
          item.exercise.id === exerciseId
      );

    const completedSets: PerformanceSet[] =
      matchingExercises
        .flatMap((item) => item.sets)
        .filter((set) => {
          const weight = Number(set.weight);
          const reps = Number(set.reps);

          return (
            set.completed &&
            set.weight.trim() !== '' &&
            set.reps.trim() !== '' &&
            Number.isFinite(weight) &&
            weight >= 0 &&
            Number.isInteger(reps) &&
            reps > 0
          );
        })
        .map((set) => ({
          weight: Number(set.weight),
          reps: Number(set.reps),
        }));

    if (completedSets.length === 0) {
      continue;
    }

    const totalVolume = completedSets.reduce(
      (total, set) =>
        total + set.weight * set.reps,
      0
    );

    const totalReps = completedSets.reduce(
      (total, set) => total + set.reps,
      0
    );

    const maxWeight = Math.max(
      ...completedSets.map(
        (set) => set.weight
      )
    );

    const maxReps = Math.max(
      ...completedSets.map(
        (set) => set.reps
      )
    );

    const estimated1RM = Math.max(
      ...completedSets.map((set) =>
        calculateEstimated1RM(
          set.weight,
          set.reps
        )
      )
    );

    sessions.push({
      workoutId: workout.id,
      workoutName: workout.name,
      date: workout.startedAt,
      sets: completedSets,
      totalSets: completedSets.length,
      totalReps,
      maxWeight,
      maxReps,
      totalVolume,
      estimated1RM,
    });
  }

  return sessions.sort(
    (a, b) =>
      new Date(a.date).getTime() -
      new Date(b.date).getTime()
  );
}

export function getPersonalRecords(
  sessions: ExerciseSession[]
): ExercisePersonalRecords {
  let heaviestSet: PerformanceSet | null = null;
  let bestEstimated1RM = 0;
  let highestSessionVolume = 0;
  let highestReps = 0;

  for (const session of sessions) {
    for (const set of session.sets) {
      if (
        heaviestSet === null ||
        set.weight > heaviestSet.weight ||
        (
          set.weight === heaviestSet.weight &&
          set.reps > heaviestSet.reps
        )
      ) {
        heaviestSet = set;
      }
    }

    bestEstimated1RM = Math.max(
      bestEstimated1RM,
      session.estimated1RM
    );

    highestSessionVolume = Math.max(
      highestSessionVolume,
      session.totalVolume
    );

    highestReps = Math.max(
      highestReps,
      session.maxReps
    );
  }

  return {
    heaviestSet,
    bestEstimated1RM,
    highestSessionVolume,
    highestReps,
  };
}

export function getExerciseProgression(
  workouts: Workout[],
  exercise: Exercise
): ExerciseProgression {
  const sessions = getExerciseSessions(
    workouts,
    exercise.id
  );

  return {
    exercise,
    sessions,

    totalSessions: sessions.length,

    totalSets: sessions.reduce(
      (total, session) =>
        total + session.totalSets,
      0
    ),

    totalReps: sessions.reduce(
      (total, session) =>
        total + session.totalReps,
      0
    ),

    totalVolume: sessions.reduce(
      (total, session) =>
        total + session.totalVolume,
      0
    ),

    records: getPersonalRecords(sessions),
  };
}

export function filterSessionsByPeriod(
  sessions: ExerciseSession[],
  period: ProgressionPeriod
): ExerciseSession[] {
  if (period === 'All') {
    return sessions;
  }

  const now = new Date();
  const cutoff = new Date(now);

  const months =
    period === '1M' ? 1 :
    period === '3M' ? 3 :
    period === '6M' ? 6 : 12;

  const originalDay = cutoff.getDate();

  cutoff.setDate(1);
  cutoff.setMonth(
    cutoff.getMonth() - months
  );

  const lastDay = new Date(
    cutoff.getFullYear(),
    cutoff.getMonth() + 1,
    0
  ).getDate();

  cutoff.setDate(
    Math.min(originalDay, lastDay)
  );

  return sessions.filter((session) => {
    const date = new Date(session.date);

    return date >= cutoff && date <= now;
  });
}

export function getProgressionPoints(
  sessions: ExerciseSession[],
  metric: ProgressionMetric
): ProgressionPoint[] {
  return sessions
    .filter((session) =>
      metric !== 'estimated1RM' ||
      session.estimated1RM > 0
    )
    .map((session) => {
      let value = 0;

      switch (metric) {
        case 'weight':
          value = session.maxWeight;
          break;

        case 'volume':
          value = session.totalVolume;
          break;

        case 'estimated1RM':
          value = session.estimated1RM;
          break;

        case 'reps':
          value = session.maxReps;
          break;
      }

      return {
        workoutId: session.workoutId,
        date: session.date,
        value: Math.round(value * 100) / 100,
      };
    });
}

export function calculatePercentageChange(
  firstValue: number,
  latestValue: number
): number | null {
  if (
    !Number.isFinite(firstValue) ||
    !Number.isFinite(latestValue) ||
    firstValue === 0
  ) {
    return null;
  }

  return (
    (latestValue - firstValue) /
    firstValue
  ) * 100;
}
