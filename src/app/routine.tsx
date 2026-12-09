
import { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  TextInput,
  ScrollView,
  Modal,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';

import { exercises as builtInExercises, type Exercise } from '../data/exercise';
import { getAllExercises } from '../storage/exerciseStorage';
import type { Routine, RoutineExercise } from '../types/routine';
import {
  saveRoutine,
  getRoutine,
  deleteRoutine,
} from '../storage/routineStorage';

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

export default function RoutineScreen() {
  const router = useRouter();

const { routineId: existingRoutineId } =
useLocalSearchParams<{
  routineId?: string;
}>();

const isEditing = Boolean(existingRoutineId);

const [createdAt, setCreatedAt] = useState(
() => new Date().toISOString()
);

const [isLoading, setIsLoading] = useState(isEditing);
const [loadError, setLoadError] = useState('');
const [deleteOpen, setDeleteOpen] = useState(false);


  const [routineId] = useState(
    () => `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const [routineName, setRoutineName] = useState('');
  const [routineExercises, setRoutineExercises] =
    useState<RoutineExercise[]>([]);

  const [libraryOpen, setLibraryOpen] = useState(false);
  const [exerciseLibrary, setExerciseLibrary] =
  useState<Exercise[]>(builtInExercises);

  useEffect(() => {
    if (!libraryOpen) return;
  
    let active = true;
  
    async function loadExerciseLibrary() {
      try {
        const allExercises = await getAllExercises();
  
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

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

useEffect(() => {
  if (!existingRoutineId) {
    setIsLoading(false);
    return;
  }

  let active = true;

  async function loadRoutine() {
    setIsLoading(true);
    setLoadError('');

    try {
      const routine = await getRoutine(existingRoutineId!);

      if (!routine) {
        throw new Error('Routine not found');
      }

      if (active) {
        setRoutineName(routine.name);
        setRoutineExercises(routine.exercises);
        setCreatedAt(routine.createdAt);
      }
    } catch (err) {
      console.error('Unable to load routine:', err);

      if (active) {
        setLoadError('Unable to load routine.');
      }
    } finally {
      if (active) {
        setIsLoading(false);
      }
    }
  }

  loadRoutine();

  return () => {
    active = false;
  };
}, [existingRoutineId]);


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

  const totalSets = routineExercises.reduce(
    (total, item) => total + item.targetSets,
    0
  );

  function addExercise(exercise: Exercise) {
    setRoutineExercises((previous) => {
      if (previous.some((item) => item.id === exercise.id)) {
        return previous;
      }

      return [
        ...previous,
        {
          id: exercise.id,
          exercise,
          targetSets: 3,
        },
      ];
    });
  }

  function moveExercise(
    id: string,
    direction: 'up' | 'down'
  ) {
    setRoutineExercises((previous) => {
      const currentIndex = previous.findIndex(
        (item) => item.id === id
      );
  
      if (currentIndex === -1) {
        return previous;
      }
  
      const newIndex =
        direction === 'up'
          ? currentIndex - 1
          : currentIndex + 1;
  
      if (
        newIndex < 0 ||
        newIndex >= previous.length
      ) {
        return previous;
      }
  
      const updated = [...previous];
  
      const [movedExercise] = updated.splice(
        currentIndex,
        1
      );
  
      updated.splice(newIndex, 0, movedExercise);
  
      return updated;
    });
  }
  

  function removeExercise(id: string) {
    setRoutineExercises((previous) =>
      previous.filter((item) => item.id !== id)
    );
  }

  function changeTargetSets(id: string, amount: number) {
    setRoutineExercises((previous) =>
      previous.map((item) =>
        item.id === id
          ? {
              ...item,
              targetSets: Math.max(
                1,
                Math.min(20, item.targetSets + amount)
              ),
            }
          : item
      )
    );
  }

  async function handleSave() {
    if (isSaving) return;

    setError('');

    if (!routineName.trim()) {
      setError('Please enter a routine name.');
      return;
    }

    if (routineExercises.length === 0) {
      setError('Please add at least one exercise.');
      return;
    }

    setIsSaving(true);

    const now = new Date().toISOString();

    const routine: Routine = {
      id: existingRoutineId ?? routineId,
      name: routineName.trim(),
      createdAt: createdAt,
      updatedAt: now,
      exercises: routineExercises,
    };

    try {
      await saveRoutine(routine);
      router.back();
    } catch (err) {
      console.error('Unable to save routine:', err);
      setError('Unable to save routine. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }


if (isLoading || loadError !== '') {
  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.description}>
        {isLoading ? 'Loading routine...' : loadError}
      </Text>

      <Pressable
        style={styles.button}
        onPress={() => router.back()}
      >
        <Text style={styles.buttonText}>
          Go back
        </Text>
      </Pressable>
    </SafeAreaView>
  );
}

  async function handleDelete() {
    if (!existingRoutineId || isSaving) return;
  
    setIsSaving(true);
    setError('');
  
    try {
      await deleteRoutine(existingRoutineId);
  
      setDeleteOpen(false);
      router.back();
    } catch (err) {
      console.error('Unable to delete routine:', err);
  
      setError('Unable to delete routine. Please try again.');
      setDeleteOpen(false);
    } finally {
      setIsSaving(false);
    }
  }
  
  return (
    <SafeAreaView style={styles.container}>

      <View style={styles.topBar}>
        <Pressable
          disabled={isSaving}
          onPress={() => router.back()}
        >
          <Text style={styles.backButton}>‹ Back</Text>
        </Pressable>

        <Pressable
          style={styles.saveButton}
          disabled={isSaving}
          onPress={handleSave}
        >
          <Text style={styles.buttonText}>
          {isSaving
  ? 'Saving...'
  : isEditing
    ? 'Save changes'
    : 'Save routine'}
          </Text>
        </Pressable>
      </View>

      <Text style={styles.subtitle}>
        TRAINING TEMPLATE
      </Text>

      <Text style={styles.title}>
  {isEditing ? 'Edit routine' : 'Create routine'}
</Text>

      <Text style={styles.label}>Routine name</Text>

      <TextInput
        style={styles.input}
        placeholder="e.g. Upper Body"
        placeholderTextColor="#777777"
        value={routineName}
        onChangeText={setRoutineName}
        maxLength={60}
        editable={!isSaving}
      />

      {error !== '' && (
        <Text style={styles.errorText}>{error}</Text>
      )}

      <View style={styles.summaryRow}>
        <Text style={styles.description}>
          {routineExercises.length} exercises
        </Text>

        <Text style={styles.description}>
          {totalSets} planned sets
        </Text>
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
      >
        {routineExercises.length === 0 && (
          <Text style={styles.emptyText}>
            Add exercises to build your routine.
          </Text>
        )}

        {routineExercises.map((item, index) => (
          <View key={item.id} style={styles.card}>

            <View style={styles.exerciseHeader}>
              
<View style={styles.reorderControls}>
  <Pressable
    style={[
      styles.reorderButton,
      index === 0 && styles.disabledReorderButton,
    ]}
    disabled={isSaving || index === 0}
    onPress={() => moveExercise(item.id, 'up')}
  >
    <Text style={styles.reorderButtonText}>
      ▲
    </Text>
  </Pressable>

  <Pressable
    style={[
      styles.reorderButton,
      index === routineExercises.length - 1 &&
        styles.disabledReorderButton,
    ]}
    disabled={
      isSaving ||
      index === routineExercises.length - 1
    }
    onPress={() => moveExercise(item.id, 'down')}
  >
    <Text style={styles.reorderButtonText}>
      ▼
    </Text>
  </Pressable>
</View>

              <View style={styles.exerciseInfo}>
                
                <Text style={styles.exerciseName}>
                  {index + 1}. {item.exercise.name}
                </Text>

                <Text style={styles.description}>
                  {item.exercise.muscleGroup} ·{' '}
                  {item.exercise.equipment}
                </Text>
              </View>

              <Pressable
                disabled={isSaving}
                onPress={() => removeExercise(item.id)}
              >
                <Text style={styles.removeText}>
                  Remove
                </Text>
              </Pressable>
            </View>

            <View style={styles.setControls}>
              <Text style={styles.description}>
                Target sets
              </Text>

              <View style={styles.counter}>
                <Pressable
                  style={styles.counterButton}
                  disabled={isSaving || item.targetSets <= 1}
                  onPress={() => changeTargetSets(item.id, -1)}
                >
                  <Text style={styles.counterButtonText}>
                    −
                  </Text>
                </Pressable>

                <Text style={styles.counterValue}>
                  {item.targetSets}
                </Text>

                <Pressable
                  style={styles.counterButton}
                  disabled={isSaving || item.targetSets >= 20}
                  onPress={() => changeTargetSets(item.id, 1)}
                >
                  <Text style={styles.counterButtonText}>
                    +
                  </Text>
                </Pressable>
              </View>
            </View>

          </View>
        ))}
      </ScrollView>

      <Pressable
        style={styles.button}
        disabled={isSaving}
        onPress={() => setLibraryOpen(true)}
      >
        <Text style={styles.buttonText}>
          + Add exercise
        </Text>
      </Pressable>

      {isEditing && (
  <Pressable
    style={styles.deleteRoutineButton}
    disabled={isSaving}
    onPress={() => setDeleteOpen(true)}
  >
    <Text style={styles.deleteRoutineText}>
      Delete routine
    </Text>
  </Pressable>
)}

<Modal
  visible={deleteOpen}
  transparent
  animationType="fade"
  onRequestClose={() => {
    if (!isSaving) {
      setDeleteOpen(false);
    }
  }}
>
  <View style={styles.modalOverlay}>
    <View style={styles.confirmCard}>

      <Text style={styles.heading}>
        Delete routine?
      </Text>

      <Text style={styles.description}>
        Are you sure you want to delete {routineName}?
      </Text>

      <Text style={styles.description}>
        Your previous workout history will not be affected.
      </Text>

      <Pressable
        style={styles.confirmDeleteButton}
        disabled={isSaving}
        onPress={handleDelete}
      >
        <Text style={styles.confirmDeleteText}>
          {isSaving ? 'Deleting...' : 'Delete routine'}
        </Text>
      </Pressable>

      <Pressable
        style={styles.cancelButton}
        disabled={isSaving}
        onPress={() => setDeleteOpen(false)}
      >
        <Text style={styles.cancelButtonText}>
          Cancel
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

          <View style={styles.topBar}>
            <Text style={styles.heading}>
              Exercise library
            </Text>

            <Pressable onPress={() => setLibraryOpen(false)}>
              <Text style={styles.backButton}>
                Close
              </Text>
            </Pressable>
          </View>

          <TextInput
            style={styles.input}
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
            style={styles.list}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
          >
            {filteredExercises.length === 0 && (
              <Text style={styles.emptyText}>
                No matching exercises.
              </Text>
            )}

            {filteredExercises.map((exercise) => {
              const selected = routineExercises.some(
                (item) => item.id === exercise.id
              );

              return (
                <Pressable
                  key={exercise.id}
                  style={styles.libraryCard}
                  onPress={() =>
                    selected
                      ? removeExercise(exercise.id)
                      : addExercise(exercise)
                  }
                >
                  <View style={styles.exerciseInfo}>
                    <Text style={styles.libraryName}>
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
                    {selected ? '✓' : '+'}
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
              Done · {routineExercises.length} selected
            </Text>
          </Pressable>

        </SafeAreaView>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({

  customExerciseLabel: {
    color: '#B8F36B',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },

  reorderControls: {
    gap: 4,
  },
  reorderButton: {
    width: 32,
    height: 30,
    backgroundColor: '#333333',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reorderButtonText: {
    color: '#B8F36B',
    fontSize: 14,
    fontWeight: 'bold',
  },
  disabledReorderButton: {
    opacity: 0.25,
  },


  deleteRoutineButton: {
    padding: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  deleteRoutineText: {
    color: '#FF7777',
    fontSize: 14,
    fontWeight: '600',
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
  confirmDeleteButton: {
    backgroundColor: '#D64545',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
  },
  confirmDeleteText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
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

  container: {
    flex: 1,
    backgroundColor: '#121212',
    padding: 20,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  backButton: {
    color: '#B8F36B',
    fontSize: 16,
  },
  saveButton: {
    backgroundColor: '#B8F36B',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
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
  label: {
    color: '#A0A0A0',
    fontSize: 14,
    marginTop: 24,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#222222',
    color: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  description: {
    color: '#A0A0A0',
    fontSize: 13,
    marginTop: 4,
  },
  list: {
    flex: 1,
    marginTop: 16,
  },
  listContent: {
    paddingBottom: 12,
  },
  card: {
    backgroundColor: '#222222',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    color: '#B8F36B',
    fontSize: 16,
    fontWeight: 'bold',
  },
  removeText: {
    color: '#FF7777',
    fontSize: 12,
  },
  setControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  counterButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#333333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  counterButtonText: {
    color: '#B8F36B',
    fontSize: 22,
    fontWeight: 'bold',
  },
  counterValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    minWidth: 24,
    textAlign: 'center',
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
    fontSize: 15,
    fontWeight: 'bold',
  },
  emptyText: {
    color: '#777777',
    textAlign: 'center',
    marginTop: 40,
  },
  errorText: {
    color: '#FF7777',
    marginTop: 12,
    fontSize: 13,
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
  libraryCard: {
    backgroundColor: '#222222',
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  libraryName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  selectIcon: {
    color: '#B8F36B',
    fontSize: 26,
    fontWeight: 'bold',
  },
});
