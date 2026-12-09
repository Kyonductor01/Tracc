import { useState, useCallback, useRef } from 'react';
import { useFocusEffect } from 'expo-router';

import { getActiveWorkout, clearActiveWorkout } from '../storage/activeWorkoutStorage';
import { getWorkouts } from '../storage/workoutStorage';
import type { Workout } from '../types/workout';
import { getRoutines } from '../storage/routineStorage';
import type { Routine } from '../types/routine';
import { StyleSheet, Text, View, Pressable,ScrollView,Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
export default function HomeScreen() {
  const router = useRouter();
  const [history, setHistory] = useState<Workout[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  useFocusEffect(useCallback(() => {
    let active = true;
    setHistoryLoading(true);
    setHistoryError('');
    getWorkouts().then(items => {
      if (active) setHistory(items.filter(item => item.finishedAt !== null)
        .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt)));
    }).catch(() => { if (active) setHistoryError('Unable to load workout statistics. Reopen this screen to retry.'); })
      .finally(() => { if (active) setHistoryLoading(false); });
    return () => { active = false; };
  }, []));
  const completed = history.flatMap(item => item.exercises.flatMap(exercise => exercise.sets.filter(set => set.completed)));
  const volume = completed.reduce((sum, set) => {
    const weight = Number(set.weight), reps = Number(set.reps);
    return sum + (Number.isFinite(weight) && weight >= 0 && Number.isInteger(reps) && reps > 0 ? weight * reps : 0);
  }, 0);
  const formatNumber = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 2 });

  const [draft, setDraft] = useState<Workout | null>(null);
  const [draftLoading, setDraftLoading] = useState(true);
  const [draftError, setDraftError] = useState('');
  const [discardOpen, setDiscardOpen] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const lock = useRef(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    setDraftLoading(true);
    setDraftError('');
    getActiveWorkout().then(value => { if (active) setDraft(value); })
      .catch(() => { if (active) setDraftError('Unable to check unfinished workout. Reopen this screen to retry.'); })
      .finally(() => { if (active) setDraftLoading(false); });
    return () => { active = false; };
  }, []));
  async function discardDraft() {
    if (lock.current) return;
    lock.current = true;
    setDiscarding(true);
    try { await clearActiveWorkout(); setDraft(null); setDiscardOpen(false); }
    catch { setDraftError('Unable to discard workout. Try again.'); setDiscardOpen(false); }
    finally { lock.current = false; setDiscarding(false); }
  }
  const startBlocked = draftLoading || !!draftError || !!draft || discarding;

const [routines, setRoutines] = useState<Routine[]>([]);
const [routinesLoading, setRoutinesLoading] = useState(true);
const [routinesError, setRoutinesError] = useState('');

useFocusEffect(
  useCallback(() => {
    let active = true;

    async function loadRoutines() {
      setRoutinesLoading(true);
      setRoutinesError('');

      try {
        const savedRoutines = await getRoutines();

        if (active) {
          setRoutines(savedRoutines);
        }
      } catch (error) {
        console.error('Unable to load routines:', error);

        if (active) {
          setRoutinesError('Unable to load routines.');
        }
      } finally {
        if (active) {
          setRoutinesLoading(false);
        }
      }
    }

    loadRoutines();

    return () => {
      active = false;
    };
  }, [])
);

  return (
    <SafeAreaView style={styles.container}>
   <ScrollView
  showsVerticalScrollIndicator={false}
  contentContainerStyle={styles.homeContent}
>

      <Text style={styles.subtitle}>YOUR TRAINING JOURNEY</Text>
      <Text style={styles.title}>GymTracker</Text>
      <Text style={styles.description}>Every rep counts.</Text>

      <View style={styles.card}>
        <Text style={styles.subtitle}>WORKOUT</Text>
        <Text style={styles.heading}>Ready to train?</Text>
        <Text style={styles.description}>
          Start recording your workout.
        </Text>

        {draftLoading && <Text style={styles.description}>Checking unfinished workout...</Text>}
        {!!draftError && <Text style={styles.routineError}>{draftError}</Text>}
        {!draftLoading && draft && <View style={styles.routineCard}>
          <Text style={styles.routineName}>Unfinished workout</Text>
          <Text style={styles.description}>{draft.name || 'New workout'} · {draft.exercises.length} exercises</Text>
          <Text style={styles.description}>{new Date(draft.startedAt).toLocaleString()}</Text>
          <Pressable style={styles.button} disabled={discarding} onPress={() => router.push('/workout')}><Text style={styles.buttonText}>Resume workout</Text></Pressable>
          <Pressable style={styles.routineActionButton} disabled={discarding} onPress={() => setDiscardOpen(true)}><Text style={styles.routineError}>Discard workout</Text></Pressable>
        </View>}
        <Pressable
          disabled={startBlocked}
          style={[styles.button, startBlocked && { opacity: 0.4 }]}
          onPress={() => router.push('/workout')}        >
          <Text style={styles.buttonText}>+ Start empty workout</Text>
        </Pressable>

<Pressable
  style={styles.historyButton}
  onPress={() => router.push('/history')}
>
  <Text style={styles.historyButtonText}>
    Workout history
  </Text>
</Pressable>


<Pressable
  style={styles.historyButton}
  onPress={() => router.push('/exercise-library')}
>
  <Text style={styles.historyButtonText}>
    Exercise library
  </Text>
</Pressable>

<Pressable
  style={styles.historyButton}
  onPress={() => router.push('/progression')}
>
  <Text style={styles.historyButtonText}>
    Progression
  </Text>
</Pressable>

<View style={styles.routinesSection}>

  <View style={styles.routinesHeader}>
    <Text style={styles.routinesTitle}>
      My routines
    </Text>

    <Pressable
      onPress={() => router.push('/routine')}
    >
      <Text style={styles.newRoutineText}>
        + New routine
      </Text>
    </Pressable>
  </View>

  {routinesLoading && (
    <Text style={styles.routineDescription}>
      Loading routines...
    </Text>
  )}

  {!routinesLoading && routinesError !== '' && (
    <Text style={styles.routineError}>
      {routinesError}
    </Text>
  )}

  {!routinesLoading && routinesError === '' && (
    <>
      <Text style={styles.routineDescription}>
        {routines.length} saved routines
      </Text>

      {routines.length === 0 && (
        <View style={styles.emptyRoutineCard}>
          <Text style={styles.routineName}>
            No routines yet
          </Text>

          <Text style={styles.routineDescription}>
            Create a reusable workout routine
            to make your training easier.
          </Text>

          <Pressable
            style={styles.routineActionButton}
            onPress={() => router.push('/routine')}
          >
            <Text style={styles.routineActionText}>
              + Create your first routine
            </Text>
          </Pressable>
        </View>
      )}

      {routines.map((routine) => {
        const totalSets = routine.exercises.reduce(
          (total, item) => total + item.targetSets,
          0
        );

        return (
          <View
            key={routine.id}
            style={styles.routineCard}
          >
            
<View style={styles.routineCardHeader}>
  <Text style={styles.routineName}>
    {routine.name}
  </Text>

  <Pressable
    onPress={() =>
      router.push({
        pathname: '/routine',
        params: {
          routineId: routine.id,
        },
      })
    }
  >
    <Text style={styles.editRoutineText}>
      Edit
    </Text>
  </Pressable>
</View>


            <Text style={styles.routineDescription}>
              {routine.exercises.length} exercises
              {' · '}
              {totalSets} sets
            </Text>

            <View style={styles.routineExerciseList}>
              {routine.exercises.map((item) => (
                <View
                  key={item.id}
                  style={styles.routineExerciseRow}
                >
                  <Text style={styles.routineExerciseName}>
                    {item.exercise.name}
                  </Text>

                  <Text style={styles.routineSetCount}>
                    {item.targetSets} sets
                  </Text>
                </View>
              ))}
            </View>

            
<Pressable
  disabled={startBlocked}
  style={[styles.routineActionButton, startBlocked && { opacity: 0.4 }]}
  onPress={() =>
    router.push({
      pathname: '/workout',
      params: {
        routineId: routine.id,
      },
    })
  }
>
  <Text style={styles.routineActionText}>
    Start routine
  </Text>
</Pressable>


          </View>
        );
      })}
    </>
  )}

</View>



      </View>

      <Text style={styles.sectionTitle}>All-time statistics</Text>
      {historyLoading ? <Text style={styles.description}>Loading workout statistics...</Text> : historyError ? <Text style={styles.routineError}>{historyError}</Text> : <>
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{formatNumber(history.length)}</Text>
            <Text style={styles.description}>Workouts</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{formatNumber(completed.length)}</Text>
            <Text style={styles.description}>Sets completed</Text>
          </View>
        </View>
        <View style={[styles.statCard, { marginTop: 12 }]}>
          <Text style={styles.statNumber}>{formatNumber(volume)} kg</Text>
          <Text style={styles.description}>Total training volume</Text>
        </View>
        <Text style={styles.sectionTitle}>Recent workouts</Text>
        {history.length === 0 ? <Text style={styles.emptyText}>No workouts recorded yet.</Text> : history.slice(0, 5).map(workout => {
          const sets = workout.exercises.reduce((sum, exercise) => sum + exercise.sets.filter(set => set.completed).length, 0);
          const minutes = Math.max(0, Math.floor((Date.parse(workout.finishedAt!) - Date.parse(workout.startedAt)) / 60000));
          return <Pressable key={workout.id} style={styles.routineCard} onPress={() => router.push({ pathname: '/workout-detail', params: { workoutId: workout.id } })}>
            <View style={styles.routineCardHeader}>
              <Text style={[styles.routineName, { flex: 1 }]}>{workout.name}</Text>
              <Text style={styles.editRoutineText}>›</Text>
            </View>
            <Text style={styles.description}>{new Date(workout.startedAt).toLocaleString()}</Text>
            <Text style={styles.description}>{workout.exercises.length} exercises · {sets} sets · {minutes} min</Text>
          </Pressable>;
        })}
        {history.length > 0 && <Pressable style={styles.historyButton} onPress={() => router.push('/history')}><Text style={styles.historyButtonText}>View all workouts</Text></Pressable>}
      </>}
      </ScrollView>
      <Modal visible={discardOpen} transparent animationType="fade" onRequestClose={() => { if (!discarding) setDiscardOpen(false); }}>
        <View style={{flex: 1, backgroundColor: '#000B', justifyContent: 'center', padding: 24}}>
          <View style={styles.card}>
            <Text style={styles.heading}>Discard unfinished workout?</Text>
            <Text style={styles.description}>All unsaved workout sets will be lost. Completed workout history is unaffected.</Text>
            <Pressable style={styles.routineActionButton} disabled={discarding} onPress={discardDraft}><Text style={styles.routineError}>{discarding ? 'Discarding...' : 'Discard workout'}</Text></Pressable>
            <Pressable style={styles.button} disabled={discarding} onPress={() => setDiscardOpen(false)}><Text style={styles.buttonText}>Keep workout</Text></Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  routineCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  editRoutineText: {
    color: '#B8F36B',
    fontSize: 14,
    fontWeight: '600',
    padding: 8,
  },

homeContent: {
  paddingBottom: 30,
},
routinesSection: {
  marginTop: 30,
},
routinesHeader: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: 8,
},
routinesTitle: {
  color: '#FFFFFF',
  fontSize: 24,
  fontWeight: 'bold',
},
newRoutineText: {
  color: '#B8F36B',
  fontSize: 14,
  fontWeight: '600',
},
routineDescription: {
  color: '#A0A0A0',
  fontSize: 13,
  marginTop: 6,
},
routineCard: {
  backgroundColor: '#222222',
  padding: 16,
  borderRadius: 14,
  marginTop: 14,
},
routineName: {
  color: '#FFFFFF',
  fontSize: 20,
  fontWeight: 'bold',
},
routineExerciseList: {
  borderTopWidth: 1,
  borderTopColor: '#383838',
  marginTop: 14,
  paddingTop: 8,
},
routineExerciseRow: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  paddingVertical: 7,
  gap: 10,
},
routineExerciseName: {
  color: '#CCCCCC',
  fontSize: 14,
  flex: 1,
},
routineSetCount: {
  color: '#A0A0A0',
  fontSize: 12,
},
routineActionButton: {
  backgroundColor: '#333333',
  padding: 14,
  borderRadius: 10,
  alignItems: 'center',
  marginTop: 16,
},
routineActionText: {
  color: '#B8F36B',
  fontSize: 14,
  fontWeight: 'bold',
},
emptyRoutineCard: {
  backgroundColor: '#222222',
  borderRadius: 14,
  padding: 20,
  marginTop: 14,
},
routineError: {
  color: '#FF7777',
  fontSize: 13,
  marginTop: 10,
},

  historyButton: {
    backgroundColor: '#222222',
    borderWidth: 1,
    borderColor: '#B8F36B',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  historyButtonText: {
    color: '#B8F36B',
    fontSize: 16,
    fontWeight: 'bold',
  },
  container: {
    flex: 1,
    backgroundColor: '#121212',
    padding: 24,
  },
  title: {
    fontSize: 50,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 8,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#A0A0A0',
    letterSpacing: 2,
  },
  description: {
    fontSize: 14,
    color: '#A0A0A0',
    marginTop: 6,
  },
  card: {
    backgroundColor: '#222222',
    padding: 20,
    borderRadius: 16,
    marginTop: 28,
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 10,
  },
  button: {
    backgroundColor: '#B8F36B',
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
    alignItems: 'center',
  },
  buttonText: {
    color: '#121212',
    fontSize: 16,
    fontWeight: 'bold',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#222222',
    padding: 20,
    borderRadius: 16,
  },
  statNumber: {
    color: '#B8F36B',
    fontSize: 32,
    fontWeight: 'bold',
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 32,
  },
  emptyText: {
    color: '#777777',
    textAlign: 'center',
    marginTop: 40,
  },
});
