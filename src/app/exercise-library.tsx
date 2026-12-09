
import { useState, useCallback } from 'react';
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
import { useRouter, useFocusEffect } from 'expo-router';

import type { Exercise } from '../data/exercise';

import {
  getAllExercises,
  deleteCustomExercise,
} from '../storage/exerciseStorage';

import { getRoutines } from '../storage/routineStorage';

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

const exerciseTypes = [
  'All',
  'Built-in',
  'Custom',
] as const;

type ExerciseFilter = typeof exerciseTypes[number];

export default function ExerciseLibraryScreen() {
  const router = useRouter();

  const [exerciseLibrary, setExerciseLibrary] =
    useState<Exercise[]>([]);

  const [search, setSearch] = useState('');
  const [muscleGroup, setMuscleGroup] = useState('All');

  const [exerciseType, setExerciseType] =
    useState<ExerciseFilter>('All');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedExercise, setSelectedExercise] =
    useState<Exercise | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadExercises() {
        setIsLoading(true);
        setError('');
        setSuccessMessage('');

        try {
          const allExercises = await getAllExercises();

          if (active) {
            setExerciseLibrary(allExercises);
          }
        } catch (err) {
          console.error('Unable to load exercises:', err);

          if (active) {
            setError('Unable to load exercise library.');
          }
        } finally {
          if (active) {
            setIsLoading(false);
          }
        }
      }

      loadExercises();

      return () => {
        active = false;
      };
    }, [])
  );

  const customCount = exerciseLibrary.filter(
    (exercise) => exercise.isCustom
  ).length;

  const builtInCount =
    exerciseLibrary.length - customCount;

  const filteredExercises = exerciseLibrary.filter(
    (exercise) => {
      const matchesSearch = exercise.name
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const matchesMuscleGroup =
        muscleGroup === 'All' ||
        exercise.muscleGroup === muscleGroup;

      const matchesType =
        exerciseType === 'All' ||
        (exerciseType === 'Custom' &&
          exercise.isCustom === true) ||
        (exerciseType === 'Built-in' &&
          !exercise.isCustom);

      return (
        matchesSearch &&
        matchesMuscleGroup &&
        matchesType
      );
    }
  );

  function openDeleteModal(exercise: Exercise) {
    if (!exercise.isCustom || isDeleting) return;

    setSelectedExercise(exercise);
    setDeleteError('');
    setSuccessMessage('');
    setDeleteOpen(true);
  }

  function closeDeleteModal() {
    if (isDeleting) return;

    setDeleteOpen(false);
    setSelectedExercise(null);
    setDeleteError('');
  }

  async function handleDelete() {
    if (
      !selectedExercise ||
      !selectedExercise.isCustom ||
      isDeleting
    ) {
      return;
    }

    setIsDeleting(true);
    setDeleteError('');

    try {
      const routines = await getRoutines();

      const affectedRoutines = routines.filter(
        (routine) =>
          routine.exercises.some(
            (item) =>
              item.exercise.id === selectedExercise.id
          )
      );

      if (affectedRoutines.length > 0) {
        const routineNames = affectedRoutines
          .map((routine) => routine.name)
          .join(', ');

        setDeleteError(
          `This exercise is used in the following routines: ${routineNames}. Remove it from these routines before deleting it.`
        );

        return;
      }

      await deleteCustomExercise(selectedExercise.id);

      setExerciseLibrary((previous) =>
        previous.filter(
          (exercise) =>
            exercise.id !== selectedExercise.id
        )
      );

      setSuccessMessage(
        `${selectedExercise.name} deleted successfully.`
      );

      setDeleteOpen(false);
      setSelectedExercise(null);

    } catch (err) {
      console.error('Unable to delete exercise:', err);

      setDeleteError(
        'Unable to delete exercise. Please try again.'
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <Pressable
        style={styles.backButton}
        onPress={() => router.back()}
      >
        <Text style={styles.backText}>
          ‹ Back
        </Text>
      </Pressable>

      <Text style={styles.subtitle}>
        TRAINING DATABASE
      </Text>

      <Text style={styles.title}>
        Exercise library
      </Text>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {exerciseLibrary.length}
          </Text>
          <Text style={styles.statLabel}>
            Total
          </Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {builtInCount}
          </Text>
          <Text style={styles.statLabel}>
            Built-in
          </Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {customCount}
          </Text>
          <Text style={styles.statLabel}>
            Custom
          </Text>
        </View>
      </View>

      <TextInput
        style={styles.searchInput}
        value={search}
        onChangeText={setSearch}
        placeholder="Search exercises..."
        placeholderTextColor="#777777"
      />

      <View style={styles.typeRow}>
        {exerciseTypes.map((type) => (
          <Pressable
            key={type}
            style={[
              styles.typeButton,
              exerciseType === type &&
                styles.activeFilter,
            ]}
            onPress={() => setExerciseType(type)}
          >
            <Text
              style={[
                styles.filterText,
                exerciseType === type &&
                  styles.activeFilterText,
              ]}
            >
              {type}
            </Text>
          </Pressable>
        ))}
      </View>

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

      {successMessage !== '' && (
        <Text style={styles.successText}>
          {successMessage}
        </Text>
      )}

      {isLoading && (
        <Text style={styles.description}>
          Loading exercises...
        </Text>
      )}

      {!isLoading && error !== '' && (
        <Text style={styles.errorText}>
          {error}
        </Text>
      )}

      {!isLoading && error === '' && (
        <Text style={styles.description}>
          {filteredExercises.length} exercises found
        </Text>
      )}

      <ScrollView
        style={styles.exerciseList}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {!isLoading &&
          error === '' &&
          filteredExercises.length === 0 && (
            <Text style={styles.emptyText}>
              No matching exercises.
            </Text>
          )}

        {!isLoading &&
          error === '' &&
          filteredExercises.map((exercise) => (
            <View
              key={exercise.id}
              style={styles.exerciseCard}
            >
              <View style={styles.exerciseInfo}>
                <Text style={styles.exerciseName}>
                  {exercise.name}
                </Text>

                <Text style={styles.exerciseDetails}>
                  {exercise.muscleGroup}
                  {' · '}
                  {exercise.equipment}
                </Text>

                {exercise.isCustom && (
                  <Text style={styles.customLabel}>
                    Custom exercise
                  </Text>
                )}
              </View>

              <Pressable
                style={styles.progressionButton}
                onPress={() =>
                  router.push({
                    pathname: '/progression',
                    params: {
                      exerciseId: exercise.id,
                    },
                  })
                }
              >
                <Text style={styles.progressionButtonText}>
                  View progression
                </Text>
              </Pressable>

              {exercise.isCustom && (
                <View style={styles.actionRow}>
                  <Pressable
                    style={styles.editButton}
                    onPress={() =>
                      router.push({
                        pathname: '/custom-exercise',
                        params: {
                          exerciseId: exercise.id,
                        },
                      })
                    }
                  >
                    <Text style={styles.editButtonText}>
                      Edit
                    </Text>
                  </Pressable>

                  <Pressable
                    style={styles.deleteButton}
                    onPress={() =>
                      openDeleteModal(exercise)
                    }
                  >
                    <Text style={styles.deleteButtonText}>
                      Delete
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          ))}
      </ScrollView>

      <Pressable
        style={styles.button}
        onPress={() =>
          router.push('/custom-exercise')
        }
      >
        <Text style={styles.buttonText}>
          + Create custom exercise
        </Text>
      </Pressable>

      <Modal
        visible={deleteOpen}
        transparent
        animationType="fade"
        onRequestClose={closeDeleteModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>
              Delete exercise?
            </Text>

            <Text style={styles.confirmDescription}>
              Are you sure you want to delete{' '}
              {selectedExercise?.name}?
            </Text>

            <Text style={styles.confirmDescription}>
              Previously recorded workouts will not
              be affected.
            </Text>

            {deleteError !== '' && (
              <Text style={styles.errorText}>
                {deleteError}
              </Text>
            )}

            <Pressable
              style={[
                styles.confirmDeleteButton,
                isDeleting && styles.disabledButton,
              ]}
              disabled={isDeleting}
              onPress={handleDelete}
            >
              <Text style={styles.confirmDeleteText}>
                {isDeleting
                  ? 'Deleting...'
                  : 'Delete exercise'}
              </Text>
            </Pressable>

            <Pressable
              style={styles.cancelButton}
              disabled={isDeleting}
              onPress={closeDeleteModal}
            >
              <Text style={styles.cancelButtonText}>
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({

    progressionButton: {
        backgroundColor: '#30392A',
        borderRadius: 8,
        paddingVertical: 12,
        paddingHorizontal: 12,
        alignItems: 'center',
        marginTop: 12,
      },
      progressionButtonText: {
        color: '#B8F36B',
        fontSize: 13,
        fontWeight: '600',
      },

  container: {
    flex: 1,
    backgroundColor: '#121212',
    padding: 24,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    marginBottom: 12,
  },
  backText: {
    color: '#B8F36B',
    fontSize: 16,
    fontWeight: '600',
  },
  subtitle: {
    color: '#A0A0A0',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 2,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: 'bold',
    marginTop: 8,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#222222',
    padding: 14,
    borderRadius: 12,
  },
  statValue: {
    color: '#B8F36B',
    fontSize: 26,
    fontWeight: 'bold',
  },
  statLabel: {
    color: '#A0A0A0',
    fontSize: 12,
    marginTop: 4,
  },
  searchInput: {
    backgroundColor: '#222222',
    color: '#FFFFFF',
    fontSize: 15,
    padding: 14,
    borderRadius: 12,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#333333',
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  typeButton: {
    flex: 1,
    backgroundColor: '#222222',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  filterButton: {
    backgroundColor: '#222222',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  activeFilter: {
    backgroundColor: '#B8F36B',
  },
  filterText: {
    color: '#CCCCCC',
    fontSize: 12,
    fontWeight: '600',
  },
  activeFilterText: {
    color: '#121212',
  },
  description: {
    color: '#A0A0A0',
    fontSize: 13,
    marginTop: 16,
    marginBottom: 8,
  },
  exerciseList: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 16,
  },
  exerciseCard: {
    backgroundColor: '#222222',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  exerciseDetails: {
    color: '#A0A0A0',
    fontSize: 13,
    marginTop: 5,
  },
  customLabel: {
    color: '#B8F36B',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 6,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 12,
  },
  editButton: {
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  editButtonText: {
    color: '#B8F36B',
    fontSize: 13,
    fontWeight: '600',
  },
  deleteButton: {
    borderWidth: 1,
    borderColor: '#663333',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  deleteButtonText: {
    color: '#FF7777',
    fontSize: 13,
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#B8F36B',
    borderRadius: 12,
    padding: 16,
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
    marginTop: 30,
  },
  errorText: {
    color: '#FF7777',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 16,
  },
  successText: {
    color: '#B8F36B',
    fontSize: 13,
    marginTop: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    padding: 24,
  },
  confirmCard: {
    backgroundColor: '#222222',
    borderRadius: 18,
    padding: 24,
  },
  confirmTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
  },
  confirmDescription: {
    color: '#CCCCCC',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 12,
  },
  confirmDeleteButton: {
    backgroundColor: '#C03939',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginTop: 24,
  },
  confirmDeleteText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  cancelButton: {
    backgroundColor: '#333333',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginTop: 10,
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.5,
  },
});
