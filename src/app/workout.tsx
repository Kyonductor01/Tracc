

import { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  TextInput,
  ScrollView,
  Modal,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { getActiveWorkout, saveActiveWorkout, clearActiveWorkout } from '../storage/activeWorkoutStorage';
import { getRoutine } from '../storage/routineStorage';
import RestTimer from '../components/RestTimer';
import { useRestTimer } from '../hooks/useRestTimer';
import { useRestNotifications } from '../hooks/useRestNotifications';
import { DEFAULT_REST_TIMER_SETTINGS } from '../types/restTimer';
import { getRestTimerSettings, saveRestTimerSettings } from '../storage/restTimerStorage';

import { exercises as builtInExercises, type Exercise } from '../data/exercise';
import { getAllExercises } from '../storage/exerciseStorage';

import type {
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from '../types/workout';

import {
  saveWorkout,
  getPreviousSets,
} from '../storage/workoutStorage';
const muscleGroups = [
  'All',
  'Chest',
  'Back',
  'Arms',
  'Shoulders',
  'Legs',
  'Core',
  'Other',
];

let nextId = 0;

function createId() {
  nextId += 1;
  return `${Date.now()}-${nextId}`;
}

function createSet(weight = '', reps = ''): WorkoutSet {
  return {
    id: createId(),
    weight,
    reps,
    completed: false,
  };
}

function isValidSet(set: WorkoutSet) {
  return (
    set.weight.trim() !== '' &&
    Number.isFinite(Number(set.weight)) &&
    Number(set.weight) >= 0 &&
    set.reps.trim() !== '' &&
    Number.isInteger(Number(set.reps)) &&
    Number(set.reps) > 0
  );
}
function formatDuration(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const formattedMinutes = String(minutes).padStart(2, '0');
  const formattedSeconds = String(seconds).padStart(2, '0');

  if (hours > 0) {
    return `${hours}:${formattedMinutes}:${formattedSeconds}`;
  }

  return `${formattedMinutes}:${formattedSeconds}`;
}
export default function WorkoutScreen() {
  const router = useRouter();
  const restTimer = useRestTimer();
  const [restSettings, setRestSettings] = useState(DEFAULT_REST_TIMER_SETTINGS);
  useRestNotifications(restTimer, restSettings);
  const [draftSound, setDraftSound] = useState(true);
  const [draftVibration, setDraftVibration] = useState(true);
  const [restSettingsOpen, setRestSettingsOpen] = useState(false);
  const [draftDuration, setDraftDuration] = useState('90');
  const [draftAutoStart, setDraftAutoStart] = useState(true);
  const [restSettingsError, setRestSettingsError] = useState('');

  const [restSettingsLoading, setRestSettingsLoading] = useState(true);
  const [restSettingsSaving, setRestSettingsSaving] = useState(false);
  useEffect(() => {
    let active = true;
    getRestTimerSettings().then(settings => {
      if (active) setRestSettings(settings);
    }).catch(error => {
      console.warn('Unable to load rest settings:', error);
      if (active) setSaveMessage('Unable to load rest preferences. Using defaults.');
    }).finally(() => {
      if (active) setRestSettingsLoading(false);
    });
    return () => { active = false; };
  }, []);

  function openRestSettings() {
    setDraftDuration(String(restSettings.defaultDuration));
    setDraftAutoStart(restSettings.autoStart);
    setDraftSound(restSettings.soundEnabled);
    setDraftVibration(restSettings.vibrationEnabled);
    setRestSettingsError('');
    setRestSettingsOpen(true);
  }

  async function saveRestSettings() {
    if (restSettingsSaving) return;
    const seconds = Number(draftDuration);
    if (!/^\d+$/.test(draftDuration.trim()) || !Number.isInteger(seconds) || seconds < 1 || seconds > 3600) {
      setRestSettingsError('Enter a whole number from 1 to 3600 seconds.');
      return;
    }
    const settings = { defaultDuration: seconds, autoStart: draftAutoStart, soundEnabled: draftSound, vibrationEnabled: draftVibration };
    setRestSettingsSaving(true);
    setRestSettingsError('');
    try {
      await saveRestTimerSettings(settings);
      setRestSettings(settings);
      setRestSettingsOpen(false);
    } catch (error) {
      console.warn('Unable to save rest settings:', error);
      setRestSettingsError('Unable to save settings. Please try again.');
    } finally {
      setRestSettingsSaving(false);
    }
  }

const { routineId } = useLocalSearchParams<{
  routineId?: string;
}>();

const [routineLoading, setRoutineLoading] = useState(
  true
);

const [routineError, setRoutineError] = useState('');

  const [workoutId, setWorkoutId] = useState(() => createId());

const [isSaving, setIsSaving] = useState(false);

const [saveMessage, setSaveMessage] = useState('');

const [finishOpen, setFinishOpen] = useState(false);
  const [workoutName, setWorkoutName] = useState('New workout');

const [startedAt, setStartedAt] = useState(() => Date.now());

const [elapsedSeconds, setElapsedSeconds] = useState(0);

useEffect(() => {
  
  const updateTimer = () => {
    setElapsedSeconds(
      Math.max(0, Math.floor((Date.now() - startedAt) / 1000))
    );
  };

  updateTimer();

  const interval = setInterval(updateTimer, 1000);

  return () => clearInterval(interval);
}, [startedAt]);

  const [libraryOpen, setLibraryOpen] = useState(false);

const [exerciseLibrary, setExerciseLibrary] =
useState<Exercise[]>(builtInExercises);

useEffect(() => {
  if (!libraryOpen) return;

  let active = true;

  async function loadExerciseLibrary() {
    try {
      const allExercises = await getAllExercises();

      console.log('Total exercises:', allExercises.length);

      if (active) {
        setExerciseLibrary(allExercises);
      }
    } catch (error) {
      console.error(
        'Unable to load exercise library:',
        error
      );
    }
  }

  loadExerciseLibrary();

  return () => {
    active = false;
  };
}, [libraryOpen]);


  const [search, setSearch] = useState('');
  const [muscleGroup, setMuscleGroup] = useState('All');

  const [workoutExercises, setWorkoutExercises] =
    useState<WorkoutExercise[]>([]);

const closed = useRef(false);
const finishing = useRef(false);
const [draftError, setDraftError] = useState('');
useEffect(() => {
  let active = true;

  async function loadRoutine() {
    setRoutineLoading(true);
    setRoutineError('');

    try {
      const draft = await getActiveWorkout();
      if (!active) return;
      if (draft) {
        setWorkoutId(draft.id);
        setStartedAt(Date.parse(draft.startedAt));
        setWorkoutName(draft.name);
        setWorkoutExercises(draft.exercises);
        return;
      }
      if (!routineId) return;
      const routine = await getRoutine(routineId);

      if (!routine) {
        throw new Error('Routine not found');
      }

      const loadedExercises: WorkoutExercise[] =
        await Promise.all(
          routine.exercises.map(async (item) => {
            let previousSets: WorkoutSet[] = [];

            try {
              previousSets = await getPreviousSets(
                item.exercise.id
              );
            } catch (error) {
              console.error(
                'Unable to load previous sets:',
                error
              );
            }

            const sets = Array.from(
              { length: item.targetSets },
              (_, index) => {
                const previousSet = previousSets[index];

                return createSet(
                  previousSet?.weight ?? '',
                  previousSet?.reps ?? ''
                );
              }
            );

            return {
              id: item.id,
              exercise: item.exercise,
              previousSets,
              sets,
            };
          })
        );

      if (active) {
        setWorkoutName(routine.name);
        setWorkoutExercises(loadedExercises);
      }
    } catch (error) {
      console.error('Unable to load routine:', error);

      if (active) {
        setRoutineError('Unable to load workout or recovery data.');
      }
    } finally {
      if (active) {
        setRoutineLoading(false);
      }
    }
  }

  loadRoutine();

  return () => {
    active = false;
  };
}, [routineId]);

useEffect(() => {
  if (routineLoading || routineError || closed.current || finishing.current) return;
  let active = true;
  saveActiveWorkout({ id: workoutId, name: workoutName, startedAt: new Date(startedAt).toISOString(), finishedAt: null, exercises: workoutExercises })
    .then(() => { if (active) setDraftError(''); })
    .catch(() => { if (active) setDraftError('Automatic recovery save failed. Keep the app open and try changing a field.'); });
  return () => { active = false; };
}, [routineLoading, routineError, workoutId, workoutName, startedAt, workoutExercises]);


const filteredExercises = exerciseLibrary.filter(
    (exercise) => {
    const matchesSearch = exercise.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesGroup =
      muscleGroup === 'All' ||
      exercise.muscleGroup === muscleGroup;

    return matchesSearch && matchesGroup;
  });

  const allSets = workoutExercises.flatMap(
    (item) => item.sets
  );

  const completedSets = allSets.filter(
    (set) => set.completed
  );

  const totalVolume = completedSets.reduce(
    (total, set) =>
      total + Number(set.weight) * Number(set.reps),
    0
  );

  async function finishWorkout() {
    if (finishing.current || closed.current) return;
  
    const finishedExercises = workoutExercises
    .map((item) => ({
      id: item.id,
      exercise: item.exercise,
      sets: item.sets.filter(
        (set) => set.completed && isValidSet(set)
      ),
    }))
      .filter((item) => item.sets.length > 0);
  
    if (finishedExercises.length === 0) {
      setSaveMessage(
        'Complete at least one set before finishing.'
      );
      setFinishOpen(false);
      return;
    }
  
    finishing.current = true;
    setIsSaving(true);
    setSaveMessage('');
  
    const workout: Workout = {
      id: workoutId,
      name: workoutName.trim() || 'New workout',
      startedAt: new Date(startedAt).toISOString(),
      finishedAt: new Date().toISOString(),
      exercises: finishedExercises,
    };
  
    try {
      await saveWorkout(workout);
      closed.current = true;
      // A saved history entry also prevents stale draft recovery if cleanup fails.
      try { await clearActiveWorkout(); } catch (error) { console.warn('Draft cleanup:', error); }
      restTimer.reset();
  
      setFinishOpen(false);
      router.replace('/');
    } catch (error) {
      console.error('Failed to save workout:', error);
  
      setSaveMessage(
        'Unable to save workout. Please try again.'
      );
  
      setFinishOpen(false);
    } finally {
      finishing.current = false;
      setIsSaving(false);
    }
  }
  
  
async function addExercise(exercise: Exercise) {
  let previousSets: WorkoutSet[] = [];

  try {
    previousSets = await getPreviousSets(exercise.id);
  } catch (error) {
    console.error('Unable to load previous sets:', error);
  }

  const newExercise: WorkoutExercise = {
    id: exercise.id,
    exercise,
    previousSets,

    sets:
      previousSets.length > 0
        ? previousSets.map((set) =>
            createSet(set.weight, set.reps)
          )
        : [
            createSet(),
            createSet(),
            createSet(),
          ],
  };

  setWorkoutExercises((previous) => {
    if (previous.some((item) => item.exercise.id === exercise.id)) {
      return previous;
    }

    return [...previous, newExercise];
  });
}


  function removeExercise(id: string) {
    const item = workoutExercises.find((exercise) => exercise.id === id);
    item?.sets.forEach((set) => restTimer.cancelForSet(set.id));
    setWorkoutExercises((previous) =>
      previous.filter((item) => item.id !== id)
    );
  }

  function addSet(exerciseId: string) {
    const newSetId = createId();

    setWorkoutExercises((previous) =>
      previous.map((item) => {
        if (item.id !== exerciseId) return item;

        const lastSet = item.sets[item.sets.length - 1];

        return {
          ...item,
          sets: [
            ...item.sets,
            {
              id: newSetId,
              weight: lastSet?.weight ?? '',
              reps: lastSet?.reps ?? '',
              completed: false,
            },
          ],
        };
      })
    );
  }

  function removeSet(exerciseId: string, setId: string) {
    restTimer.cancelForSet(setId);
    setWorkoutExercises((previous) =>
      previous.map((item) => {
        if (item.id !== exerciseId) return item;

        return {
          ...item,
          sets: item.sets.filter(
            (set) => set.id !== setId
          ),
        };
      })
    );
  }

  function updateSet(
    exerciseId: string,
    setId: string,
    field: 'weight' | 'reps',
    value: string
  ) {
    restTimer.cancelForSet(setId);
    setWorkoutExercises((previous) =>
      previous.map((item) => {
        if (item.id !== exerciseId) return item;

        return {
          ...item,
          sets: item.sets.map((set) =>
            set.id === setId
              ? {
                  ...set,
                  [field]: value,
                  completed: false,
                }
              : set
          ),
        };
      })
    );
  }

  function toggleSet(exerciseId: string, setId: string) {
    const set = workoutExercises
      .find((item) => item.id === exerciseId)
      ?.sets.find((item) => item.id === setId);

    if (!set || (!set.completed && !isValidSet(set))) return;

    if (set.completed) {
      restTimer.cancelForSet(setId);
    } else if (restSettings.autoStart) {
      restTimer.start(restSettings.defaultDuration, setId);
    }

    setWorkoutExercises((previous) =>
      previous.map((item) => {
        if (item.id !== exerciseId) return item;

        return {
          ...item,
          sets: item.sets.map((set) => {
            if (set.id !== setId) return set;

            if (!set.completed && !isValidSet(set)) {
              return set;
            }

            return {
              ...set,
              completed: !set.completed,
            };
          }),
        };
      })
    );
  }

  if (restSettingsLoading || routineLoading || routineError !== '') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.routineStatusContainer}>
  
          <Text style={styles.routineStatusText}>
            {restSettingsLoading ? 'Loading preferences...' : routineLoading
              ? 'Loading routine...'
              : routineError}
          </Text>
  
          {routineError !== '' && (
            <Pressable
              style={styles.button}
              onPress={() => {
                if (router.canGoBack()) router.back();
                else router.replace('/');
              }}
            >
              <Text style={styles.buttonText}>
                Return to home
              </Text>
            </Pressable>
          )}
  
        </View>
      </SafeAreaView>
    );
  }
  
  return (
    <SafeAreaView style={styles.container}>


<View style={styles.workoutTopBar}>
  <Pressable onPress={() => {
                if (router.canGoBack()) router.back();
                else router.replace('/');
              }}>
    <Text style={styles.backButton}>‹ Back</Text>
  </Pressable>

  <Pressable
    style={styles.finishButton}
    disabled={isSaving}
    onPress={() => {
      setSaveMessage('');

      if (completedSets.length === 0) {
        setSaveMessage(
          'Complete at least one set before finishing.'
        );
        return;
      }

      setFinishOpen(true);
    }}
  >
    <Text style={styles.finishButtonText}>
      {isSaving ? 'Saving...' : 'Finish workout'}
    </Text>
  </Pressable>
</View>

{draftError !== '' && <Text style={styles.saveMessage}>{draftError}</Text>}
{saveMessage !== '' && (
  <Text style={styles.saveMessage}>
    {saveMessage}
  </Text>
)}


      <Text style={styles.subtitle}>ACTIVE WORKOUT</Text>
      <TextInput
  style={styles.title}
  value={workoutName}
  onChangeText={setWorkoutName}
  placeholder="Workout name"
  placeholderTextColor="#777777"
  maxLength={60}
/>
        
    
    <View style={styles.timerCard}>
  <Text style={styles.statLabel}>Duration</Text>

  <Text style={styles.timerValue}>
    {formatDuration(elapsedSeconds)}
  </Text>
</View>
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Exercises</Text>
          <Text style={styles.statValue}>
            {workoutExercises.length}
          </Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Sets</Text>
          <Text style={styles.statValue}>
            {completedSets.length}/{allSets.length}
          </Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Volume</Text>
          <Text style={styles.statValue}>
            {totalVolume.toLocaleString(undefined, {
              maximumFractionDigits: 2,
            })} kg
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.workoutList}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
      >
        {workoutExercises.length === 0 && (
          <Text style={styles.emptyText}>
            No exercises added yet.
          </Text>
        )}

        {workoutExercises.map((item) => (
          <View key={item.id} style={styles.workoutCard}>

            <View style={styles.exerciseHeader}>
              <View style={styles.exerciseInfo}>
                <Text style={styles.workoutExerciseName}>
                  {item.exercise.name}
                </Text>

                <Text style={styles.description}>
                  {item.exercise.muscleGroup} ·{' '}
                  {item.exercise.equipment}
                </Text>
              </View>

              <Pressable
                onPress={() => removeExercise(item.id)}
              >
                <Text style={styles.removeButton}>
                  Remove
                </Text>
              </Pressable>
            </View>

            <View style={styles.setRow}>
              <Text style={styles.setNumber}>Set</Text>
              <Text style={styles.columnLabel}>Previous</Text>
              <Text style={styles.columnLabel}>kg</Text>
              <Text style={styles.columnLabel}>Reps</Text>
              <Text style={styles.smallColumn}>✓</Text>
              <Text style={styles.smallColumn}> </Text>
            </View>

            {item.sets.map((set, index) => (
              <View
                key={set.id}
                style={[
                  styles.setRow,
                  set.completed && styles.completedRow,
                ]}
              >
                <Text style={styles.setNumber}>
                  {index + 1}
                </Text>


                <Text style={styles.previousValue}>
  {item.previousSets?.[index]
    ? `${item.previousSets[index].weight} × ${item.previousSets[index].reps}`
    : '—'}
</Text>

                <TextInput
                  style={styles.setInput}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor="#666666"
                  value={set.weight}
                  onChangeText={(value) =>
                    updateSet(
                      item.id,
                      set.id,
                      'weight',
                      value
                    )
                  }
                />

                <TextInput
                  style={styles.setInput}
                  keyboardType="number-pad"
                  placeholder="0"
                  placeholderTextColor="#666666"
                  value={set.reps}
                  onChangeText={(value) =>
                    updateSet(
                      item.id,
                      set.id,
                      'reps',
                      value
                    )
                  }
                />

                <Pressable
                  disabled={!set.completed && !isValidSet(set)}
                  style={[
                    styles.checkButton,
                    set.completed && styles.checkedButton,
                    !set.completed &&
                      !isValidSet(set) &&
                      styles.disabledCheckButton,
                  ]}
                  onPress={() => toggleSet(item.id, set.id)}
                >
                  <Text
                    style={[
                      styles.checkText,
                      set.completed && styles.checkedText,
                    ]}
                  >
                    ✓
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.deleteSetButton}
                  onPress={() => removeSet(item.id, set.id)}
                >
                  <Text style={styles.deleteSetText}>×</Text>
                </Pressable>
              </View>
            ))}

            <Pressable
              style={styles.addSetButton}
              onPress={() => addSet(item.id)}
            >
              <Text style={styles.addSetText}>
                + Add set
              </Text>
            </Pressable>

          </View>
        ))}
      </ScrollView>

      <Pressable
        style={styles.button}
        onPress={() => setLibraryOpen(true)}
      >
        <Text style={styles.buttonText}>
          + Add exercise
        </Text>
      </Pressable>

      <RestTimer
        status={restTimer.status}
        remainingSeconds={restTimer.remainingSeconds}
        progress={restTimer.progress}
        defaultDuration={restSettings.defaultDuration}
        onStart={() => restTimer.start(restSettings.defaultDuration)}
        onPause={restTimer.pause}
        onResume={restTimer.resume}
        onSkip={restTimer.skip}
        onAdjustTime={restTimer.adjustTime}
        onOpenSettings={openRestSettings}
      />

      <Modal visible={restSettingsOpen} transparent animationType="fade"
        onRequestClose={() => { if (!restSettingsSaving) setRestSettingsOpen(false); }}>
        <View style={styles.modalOverlay}>
          <View style={styles.confirmCard}>
            <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 500 }}>
              <Text style={styles.heading}>Rest timer settings</Text>
              <Text style={styles.description}>Default rest duration</Text>
              <View style={styles.filterRow}>
                {[30, 60, 90, 120, 180, 300].map(seconds => (
                  <Pressable key={seconds}
                    style={[styles.filterButton, Number(draftDuration) === seconds && styles.activeFilter]}
                    onPress={() => { setDraftDuration(String(seconds)); setRestSettingsError(''); }}>
                    <Text style={[styles.filterText, Number(draftDuration) === seconds && styles.activeFilterText]}>
                      {seconds < 60 ? `${seconds}s` : `${seconds / 60} min`}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.description}>Custom duration (seconds)</Text>
              <TextInput style={styles.searchInput} value={draftDuration}
                keyboardType="number-pad" accessibilityLabel="Custom duration in seconds"
                onChangeText={value => { setDraftDuration(value); setRestSettingsError(''); }} />
              <View style={styles.restSettingsRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.exerciseName}>Automatically start timer</Text>
                  <Text style={styles.description}>Start resting after completing a set.</Text>
                </View>
                <Switch value={draftAutoStart} onValueChange={setDraftAutoStart}
                  accessibilityLabel="Automatically start rest timer"
                  trackColor={{ false: '#555555', true: '#B8F36B' }} />
              </View>
              <View style={styles.restSettingsRow}>
                <Text style={[styles.exerciseName, { flex: 1 }]}>Completion sound</Text>
                <Switch value={draftSound} onValueChange={setDraftSound} accessibilityLabel="Completion sound" />
              </View>
              <View style={styles.restSettingsRow}>
                <Text style={[styles.exerciseName, { flex: 1 }]}>Completion vibration</Text>
                <Switch value={draftVibration} onValueChange={setDraftVibration} accessibilityLabel="Completion vibration" />
              </View>
              {restSettingsError !== '' && <Text style={styles.saveMessage}>{restSettingsError}</Text>}
              <Pressable style={styles.button} disabled={restSettingsSaving} onPress={saveRestSettings}>
                <Text style={styles.buttonText}>{restSettingsSaving ? 'Saving...' : 'Save settings'}</Text>
              </Pressable>
              <Pressable style={styles.cancelButton} disabled={restSettingsSaving} onPress={() => setRestSettingsOpen(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
  visible={finishOpen}
  transparent
  animationType="fade"
  onRequestClose={() => {
    if (!isSaving) setFinishOpen(false);
  }}
>
  <View style={styles.modalOverlay}>
    <View style={styles.confirmCard}>

      <Text style={styles.heading}>
        Finish workout?
      </Text>

      <Text style={styles.description}>
        {completedSets.length} completed sets will be saved.
      </Text>

      <Text style={styles.description}>
        Incomplete sets will not be recorded.
      </Text>

      <Pressable
        style={styles.button}
        disabled={isSaving}
        onPress={finishWorkout}
      >
        <Text style={styles.buttonText}>
          {isSaving ? 'Saving...' : 'Finish and save'}
        </Text>
      </Pressable>

      <Pressable
        style={styles.cancelButton}
        disabled={isSaving}
        onPress={() => setFinishOpen(false)}
      >
        <Text style={styles.cancelButtonText}>
          Continue workout
        </Text>
      </Pressable>

    </View>
  </View>
</Modal>

      <Modal
        visible={libraryOpen}
        animationType="slide"
        onRequestClose={() => setLibraryOpen(false)}
      >
        <SafeAreaView style={styles.container}>

          <View style={styles.headerRow}>
            <Text style={styles.heading}>
              Exercise library
            </Text>

            <Pressable onPress={() => setLibraryOpen(false)}>
              <Text style={styles.backButton}>Close</Text>
            </Pressable>
          </View>

          <TextInput
            style={styles.searchInput}
            placeholder="Search exercises..."
            placeholderTextColor="#777777"
            value={search}
            onChangeText={setSearch}
          />

          <View style={styles.filterRow}>
            {muscleGroups.map((group) => (
              <Pressable
                key={group}
                style={[
                  styles.filterButton,
                  muscleGroup === group &&
                    styles.activeFilter,
                ]}
                onPress={() => setMuscleGroup(group)}
              >
                <Text
                  style={[
                    styles.filterText,
                    muscleGroup === group &&
                      styles.activeFilterText,
                  ]}
                >
                  {group}
                </Text>
              </Pressable>
            ))}
          </View>

          <ScrollView
            style={styles.workoutList}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
          >
            {filteredExercises.length === 0 && (
              <Text style={styles.emptyText}>
                No matching exercises.
              </Text>
            )}

            {filteredExercises.map((exercise) => {
              const isSelected = workoutExercises.some(
                (item) => item.exercise.id === exercise.id
              );

              return (
                <Pressable
                  key={exercise.id}
                  style={styles.exerciseCard}
                  onPress={() =>
                    isSelected
                      ? removeExercise(workoutExercises.find(item => item.exercise.id === exercise.id)!.id)
                      : addExercise(exercise)
                  }
                >
                  <View style={styles.exerciseInfo}>
                    <Text style={styles.exerciseName}>
                      {exercise.name}
                    </Text>
                    {exercise.isCustom && (
  <Text style={styles.customExerciseLabel}>
    Custom
  </Text>
)}

                    <Text style={styles.description}>
                      {exercise.muscleGroup} ·{' '}
                      {exercise.equipment}
                    </Text>
                  </View>

                  <Text style={styles.selectIcon}>
                    {isSelected ? '✓' : '+'}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Pressable
            style={styles.button}
            onPress={() => setLibraryOpen(false)}
          >
            <Text style={styles.buttonText}>
              Done · {workoutExercises.length} selected
            </Text>
          </Pressable>

        </SafeAreaView>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  restSettingsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 20 },
  customExerciseLabel: {
    color: '#B8F36B',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  routineStatusContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  routineStatusText: {
    color: '#A0A0A0',
    fontSize: 16,
    marginBottom: 20,
  },
  previousValue: {
    flex: 1,
    color: '#A0A0A0',
    textAlign: 'center',
    fontSize: 12,
  },

  workoutTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  finishButton: {
    backgroundColor: '#B8F36B',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
  },
  finishButtonText: {
    color: '#121212',
    fontSize: 14,
    fontWeight: 'bold',
  },
  saveMessage: {
    color: '#FF7777',
    fontSize: 13,
    marginBottom: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  confirmCard: {
    backgroundColor: '#222222',
    padding: 24,
    borderRadius: 16,
    width: '100%',
    maxWidth: 420,
  },
  cancelButton: {
    padding: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  cancelButtonText: {
    color: '#A0A0A0',
    fontSize: 14,
    fontWeight: '600',
  },

    timerCard: {
      backgroundColor: '#222222',
      borderRadius: 12,
      padding: 16,
      marginTop: 16,
    },
    timerValue: {
      color: '#B8F36B',
      fontSize: 28,
      fontWeight: 'bold',
      marginTop: 6,
      fontVariant: ['tabular-nums'],
    },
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
  heading: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
  },
  description: {
    color: '#A0A0A0',
    fontSize: 13,
    marginTop: 6,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#222222',
    padding: 12,
    borderRadius: 12,
  },
  statLabel: {
    color: '#A0A0A0',
    fontSize: 12,
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 6,
  },
  workoutList: {
    flex: 1,
    marginTop: 20,
  },
  listContent: {
    paddingBottom: 12,
  },
  workoutCard: {
    backgroundColor: '#222222',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 16,
  },
  exerciseCard: {
    backgroundColor: '#222222',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  workoutExerciseName: {
    color: '#B8F36B',
    fontSize: 17,
    fontWeight: 'bold',
  },
  removeButton: {
    color: '#FF7777',
    fontSize: 12,
  },
  selectIcon: {
    color: '#B8F36B',
    fontSize: 26,
    fontWeight: 'bold',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 5,
    borderRadius: 6,
  },
  completedRow: {
    backgroundColor: '#263822',
  },
  setNumber: {
    width: 28,
    color: '#FFFFFF',
    textAlign: 'center',
    fontSize: 13,
  },
  columnLabel: {
    flex: 1,
    color: '#A0A0A0',
    textAlign: 'center',
    fontSize: 12,
  },
  smallColumn: {
    width: 28,
    color: '#A0A0A0',
    textAlign: 'center',
  },
  setInput: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#333333',
    color: '#FFFFFF',
    borderRadius: 6,
    paddingVertical: 9,
    paddingHorizontal: 4,
    textAlign: 'center',
    fontSize: 15,
  },
  checkButton: {
    width: 28,
    height: 32,
    backgroundColor: '#333333',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkedButton: {
    backgroundColor: '#B8F36B',
  },
  disabledCheckButton: {
    opacity: 0.4,
  },
  checkText: {
    color: '#888888',
    fontSize: 17,
    fontWeight: 'bold',
  },
  checkedText: {
    color: '#121212',
  },
  deleteSetButton: {
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteSetText: {
    color: '#888888',
    fontSize: 22,
  },
  addSetButton: {
    backgroundColor: '#333333',
    borderRadius: 8,
    padding: 10,
    marginTop: 12,
    alignItems: 'center',
  },
  addSetText: {
    color: '#B8F36B',
    fontSize: 14,
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#B8F36B',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  buttonText: {
    color: '#121212',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyText: {
    color: '#777777',
    textAlign: 'center',
    marginTop: 40,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  searchInput: {
    backgroundColor: '#222222',
    color: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    marginTop: 16,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  filterButton: {
    backgroundColor: '#292929',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
  },
  activeFilter: {
    backgroundColor: '#B8F36B',
  },
  filterText: {
    color: '#FFFFFF',
    fontSize: 13,
  },
  activeFilterText: {
    color: '#121212',
    fontWeight: 'bold',
  },
});
