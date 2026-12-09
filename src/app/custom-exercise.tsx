
import { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  TextInput,
  ScrollView,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';

import type { Exercise } from '../data/exercise';

import {
  getAllExercises,
  getCustomExercise,
  saveCustomExercise,
} from '../storage/exerciseStorage';

import {
  getRoutines,
  saveRoutine,
} from '../storage/routineStorage';

const muscleGroups = [
  'Chest',
  'Back',
  'Arms',
  'Shoulders',
  'Legs',
  'Core',
  'Other',
];

const equipmentTypes = [
  'Barbell',
  'Dumbbell',
  'Machine',
  'Cable',
  'Bodyweight',
  'Resistance Band',
  'Other',
];

export default function CustomExerciseScreen() {
  const router = useRouter();

  const { exerciseId } =
    useLocalSearchParams<{ exerciseId?: string }>();

  const isEditing = Boolean(exerciseId);

  const [originalExercise, setOriginalExercise] =
    useState<Exercise | null>(null);

  const [isLoading, setIsLoading] = useState(isEditing);
  const [loadError, setLoadError] = useState('');

  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState('');
  const [equipment, setEquipment] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!exerciseId) return;

    let active = true;

    async function loadExercise() {
      setIsLoading(true);
      setLoadError('');

      try {
        const exercise =
          await getCustomExercise(exerciseId!);

        if (!exercise || !exercise.isCustom) {
          throw new Error('Exercise not found');
        }

        if (active) {
          setOriginalExercise(exercise);
          setName(exercise.name);
          setMuscleGroup(exercise.muscleGroup);
          setEquipment(exercise.equipment);
        }
      } catch (err) {
        console.error('Unable to load exercise:', err);

        if (active) {
          setLoadError('Unable to load exercise.');
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadExercise();

    return () => {
      active = false;
    };
  }, [exerciseId]);

  async function handleSave() {
    if (isSaving || isLoading || loadError) return;

    setError('');

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError('Enter an exercise name.');
      return;
    }

    if (!muscleGroup) {
      setError('Select a muscle group.');
      return;
    }

    if (!equipment) {
      setError('Select an equipment type.');
      return;
    }

    if (isEditing && !originalExercise) {
      setError('Unable to identify existing exercise.');
      return;
    }

    setIsSaving(true);

    try {
      const allExercises = await getAllExercises();

      const duplicate = allExercises.some(
        (exercise) =>
          exercise.id !== originalExercise?.id &&
          exercise.name.trim().toLowerCase() ===
            trimmedName.toLowerCase()
      );

      if (duplicate) {
        setError(
          'An exercise with this name already exists.'
        );
        return;
      }

      const exercise: Exercise = {
        id:
          originalExercise?.id ??
          `custom-${Date.now()}-${Math.random()
            .toString(36)
            .slice(2)}`,

        name: trimmedName,
        muscleGroup,
        equipment,
        isCustom: true,

        createdAt:
          originalExercise?.createdAt ??
          new Date().toISOString(),
      };

      await saveCustomExercise(exercise);

      if (isEditing) {
        const routines = await getRoutines();

        for (const routine of routines) {
          const containsExercise =
            routine.exercises.some(
              (item) =>
                item.exercise.id === exercise.id
            );

          if (!containsExercise) continue;

          await saveRoutine({
            ...routine,
            updatedAt: new Date().toISOString(),
            exercises: routine.exercises.map(
              (item) =>
                item.exercise.id === exercise.id
                  ? {
                      ...item,
                      exercise,
                    }
                  : item
            ),
          });
        }
      }

      router.back();
    } catch (err) {
      console.error('Unable to save exercise:', err);

      setError(
        'Unable to save all changes. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading || loadError !== '') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backText}>
              ‹ Back
            </Text>
          </Pressable>

          <Text style={styles.description}>
            {isLoading
              ? 'Loading exercise...'
              : loadError}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Pressable
        style={styles.backButton}
        disabled={isSaving}
        onPress={() => router.back()}
      >
        <Text style={styles.backText}>
          ‹ Back
        </Text>
      </Pressable>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <Text style={styles.subtitle}>
          EXERCISE LIBRARY
        </Text>

        <Text style={styles.title}>
          {isEditing
            ? 'Edit exercise'
            : 'Create exercise'}
        </Text>

        <Text style={styles.description}>
          {isEditing
            ? 'Update your custom exercise.'
            : 'Create an exercise to use in your workouts and routines.'}
        </Text>

        <Text style={styles.label}>
          Exercise name
        </Text>

        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="e.g. Single Arm Cable Fly"
          placeholderTextColor="#777777"
          maxLength={80}
          editable={!isSaving}
        />

        <Text style={styles.label}>
          Muscle group
        </Text>

        <View style={styles.options}>
          {muscleGroups.map((group) => (
            <Pressable
              key={group}
              disabled={isSaving}
              style={[
                styles.option,
                muscleGroup === group &&
                  styles.activeOption,
              ]}
              onPress={() => setMuscleGroup(group)}
            >
              <Text
                style={[
                  styles.optionText,
                  muscleGroup === group &&
                    styles.activeOptionText,
                ]}
              >
                {group}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>
          Equipment
        </Text>

        <View style={styles.options}>
          {equipmentTypes.map((item) => (
            <Pressable
              key={item}
              disabled={isSaving}
              style={[
                styles.option,
                equipment === item &&
                  styles.activeOption,
              ]}
              onPress={() => setEquipment(item)}
            >
              <Text
                style={[
                  styles.optionText,
                  equipment === item &&
                    styles.activeOptionText,
                ]}
              >
                {item}
              </Text>
            </Pressable>
          ))}
        </View>

        {error !== '' && (
          <Text style={styles.errorText}>
            {error}
          </Text>
        )}

        <Pressable
          style={[
            styles.button,
            isSaving && styles.disabledButton,
          ]}
          disabled={isSaving}
          onPress={handleSave}
        >
          <Text style={styles.buttonText}>
            {isSaving
              ? 'Saving...'
              : isEditing
                ? 'Save changes'
                : 'Create exercise'}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    padding: 24,
  },
  content: {
    paddingBottom: 30,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    marginBottom: 20,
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
    fontSize: 36,
    fontWeight: 'bold',
    marginTop: 8,
  },
  description: {
    color: '#A0A0A0',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 28,
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#222222',
    color: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#333333',
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  option: {
    backgroundColor: '#222222',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#333333',
  },
  activeOption: {
    backgroundColor: '#B8F36B',
    borderColor: '#B8F36B',
  },
  optionText: {
    color: '#CCCCCC',
    fontSize: 14,
    fontWeight: '500',
  },
  activeOptionText: {
    color: '#121212',
    fontWeight: 'bold',
  },
  button: {
    backgroundColor: '#B8F36B',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 32,
  },
  buttonText: {
    color: '#121212',
    fontSize: 16,
    fontWeight: 'bold',
  },
  disabledButton: {
    opacity: 0.5,
  },
  errorText: {
    color: '#FF7777',
    fontSize: 14,
    marginTop: 20,
  },
});
