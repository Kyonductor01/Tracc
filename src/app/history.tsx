
import { useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';

import { getWorkouts } from '../storage/workoutStorage';
import type { Workout } from '../types/workout';

function getVolume(workout: Workout) {
  return workout.exercises.reduce(
    (total, item) =>
      total +
      item.sets.reduce(
        (sum, set) =>
          sum + (
            set.completed
              ? Number(set.weight) * Number(set.reps)
              : 0
          ),
        0
      ),
    0
  );
}

function getSetCount(workout: Workout) {
  return workout.exercises.reduce(
    (total, item) =>
      total + item.sets.filter(
        (set) => set.completed
      ).length,
    0
  );
}

function getDuration(workout: Workout) {
  if (!workout.finishedAt) return '—';

  const start = new Date(workout.startedAt).getTime();
  const finish = new Date(workout.finishedAt).getTime();

  const seconds = Math.max(
    0,
    Math.floor((finish - start) / 1000)
  );

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  if (minutes === 0) {
    return `${seconds}s`;
  }

  return `${minutes} min`;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString(
    'en-AU',
    {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }
  );
}

export default function HistoryScreen() {
  const router = useRouter();

  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(
    null
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadWorkouts() {
        setLoading(true);
        setError('');

        try {
          const savedWorkouts = await getWorkouts();

          const sortedWorkouts = [...savedWorkouts].sort(
            (a, b) =>
              new Date(b.startedAt).getTime() -
              new Date(a.startedAt).getTime()
          );

          if (active) {
            setWorkouts(sortedWorkouts);
          }
        } catch (err) {
          console.error(err);

          if (active) {
            setError('Unable to load workout history.');
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      loadWorkouts();

      return () => {
        active = false;
      };
    }, [])
  );

  const totalVolume = workouts.reduce(
    (total, workout) => total + getVolume(workout),
    0
  );

  const totalSets = workouts.reduce(
    (total, workout) => total + getSetCount(workout),
    0
  );

  return (
    <SafeAreaView style={styles.container}>

      <Pressable onPress={() => router.canGoBack() ? router.back() : router.replace('/')}>
        <Text style={styles.backButton}>‹ Back</Text>
      </Pressable>

      <Text style={styles.subtitle}>
        YOUR TRAINING JOURNEY
      </Text>

      <Text style={styles.title}>
        Workout history
      </Text>

      <Pressable style={styles.startButton} onPress={() => router.push('/edit-workout')}><Text style={styles.startButtonText}>+ Log past workout</Text></Pressable>
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>
            Workouts
          </Text>
          <Text style={styles.statValue}>
            {workouts.length}
          </Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statLabel}>
            Total sets
          </Text>
          <Text style={styles.statValue}>
            {totalSets}
          </Text>
        </View>
      </View>

      <View style={styles.volumeCard}>
        <Text style={styles.statLabel}>
          Lifetime training volume
        </Text>

        <Text style={styles.volumeValue}>
          {totalVolume.toLocaleString(undefined, {
            maximumFractionDigits: 2,
          })} kg
        </Text>
      </View>

      {loading && (
        <ActivityIndicator
          color="#B8F36B"
          size="large"
          style={styles.loader}
        />
      )}

      {!loading && error !== '' && (
        <Text style={styles.errorText}>
          {error}
        </Text>
      )}

      {!loading && error === '' && (
        <ScrollView
          style={styles.historyList}
          contentContainerStyle={styles.listContent}
        >

          {workouts.length === 0 && (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>
                No workouts yet
              </Text>

              <Text style={styles.description}>
                Complete your first workout to start
                building your training history.
              </Text>

              <Pressable
                style={styles.startButton}
                onPress={() => router.replace('/workout')}
              >
                <Text style={styles.startButtonText}>
                  Start workout
                </Text>
              </Pressable>
            </View>
          )}

          {workouts.map((workout) => {
            const expanded = expandedId === workout.id;

            return (
              <View
                key={workout.id}
                style={styles.workoutCard}
              >

                <Text style={styles.dateText}>
                  {formatDate(workout.startedAt)}
                </Text>

                <Text style={styles.workoutName}>
                  {workout.name}
                </Text>

                <View style={styles.detailsRow}>
                  <View style={styles.detailItem}>
                    <Text style={styles.statLabel}>
                      Duration
                    </Text>
                    <Text style={styles.detailValue}>
                      {getDuration(workout)}
                    </Text>
                  </View>

                  <View style={styles.detailItem}>
                    <Text style={styles.statLabel}>
                      Volume
                    </Text>
                    <Text style={styles.detailValue}>
                      {getVolume(workout).toLocaleString(
                        undefined,
                        { maximumFractionDigits: 2 }
                      )} kg
                    </Text>
                  </View>
                </View>

                <View style={styles.detailsRow}>
                  <View style={styles.detailItem}>
                    <Text style={styles.statLabel}>
                      Exercises
                    </Text>
                    <Text style={styles.detailValue}>
                      {workout.exercises.length}
                    </Text>
                  </View>

                  <View style={styles.detailItem}>
                    <Text style={styles.statLabel}>
                      Completed sets
                    </Text>
                    <Text style={styles.detailValue}>
                      {getSetCount(workout)}
                    </Text>
                  </View>
                </View>

                <Pressable style={styles.expandButton} onPress={() => router.push({pathname:'/workout-detail', params:{workoutId:workout.id}})}>
                  <Text style={styles.expandText}>Open workout ›</Text>
                </Pressable>
                <Pressable
                  style={styles.expandButton}
                  onPress={() =>
                    setExpandedId(
                      expanded ? null : workout.id
                    )
                  }
                >
                  <Text style={styles.expandText}>
                    {expanded
                      ? 'Hide workout details'
                      : 'View workout details'}
                  </Text>

                  <Text style={styles.expandText}>
                    {expanded ? '−' : '+'}
                  </Text>
                </Pressable>

                {expanded && (
                  <View style={styles.expandedContent}>
                    {workout.exercises.map((item) => (
                      <View
                        key={item.id}
                        style={styles.exerciseBlock}
                      >
                        <Text style={styles.exerciseName}>
                          {item.exercise.name}
                        </Text>

                        {item.sets.map((set, index) => (
                          <View
                            key={set.id}
                            style={styles.setRow}
                          >
                            <Text style={styles.setLabel}>
                              Set {index + 1}
                            </Text>

                            <Text style={styles.setValue}>
                              {set.weight} kg × {set.reps} reps
                            </Text>
                          </View>
                        ))}
                      </View>
                    ))}
                  </View>
                )}

              </View>
            );
          })}

        </ScrollView>
      )}

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    padding: 20,
  },
  backButton: {
    color: '#B8F36B',
    fontSize: 16,
    marginBottom: 20,
  },
  subtitle: {
    color: '#A0A0A0',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 2,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: 'bold',
    marginTop: 8,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#222222',
    padding: 16,
    borderRadius: 12,
  },
  statLabel: {
    color: '#A0A0A0',
    fontSize: 12,
  },
  statValue: {
    color: '#B8F36B',
    fontSize: 26,
    fontWeight: 'bold',
    marginTop: 6,
  },
  volumeCard: {
    backgroundColor: '#222222',
    borderRadius: 12,
    padding: 16,
    marginTop: 10,
  },
  volumeValue: {
    color: '#B8F36B',
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 6,
  },
  historyList: {
    flex: 1,
    marginTop: 20,
  },
  listContent: {
    paddingBottom: 20,
  },
  workoutCard: {
    backgroundColor: '#222222',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
  },
  dateText: {
    color: '#A0A0A0',
    fontSize: 12,
  },
  workoutName: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: 'bold',
    marginTop: 8,
  },
  detailsRow: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 10,
  },
  detailItem: {
    flex: 1,
  },
  detailValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
  },
  expandButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#383838',
    paddingTop: 14,
    marginTop: 16,
  },
  expandText: {
    color: '#B8F36B',
    fontSize: 14,
    fontWeight: '600',
  },
  expandedContent: {
    marginTop: 16,
  },
  exerciseBlock: {
    backgroundColor: '#191919',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  exerciseName: {
    color: '#B8F36B',
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  setRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  setLabel: {
    color: '#A0A0A0',
    fontSize: 13,
  },
  setValue: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  emptyCard: {
    backgroundColor: '#222222',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  description: {
    color: '#A0A0A0',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 10,
  },
  startButton: {
    backgroundColor: '#B8F36B',
    borderRadius: 10,
    padding: 14,
    marginTop: 20,
  },
  startButtonText: {
    color: '#121212',
    fontWeight: 'bold',
  },
  loader: {
    marginTop: 30,
  },
  errorText: {
    color: '#FF7777',
    marginTop: 20,
    textAlign: 'center',
  },
});
