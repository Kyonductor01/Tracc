import {
    useState,
    useCallback,
    useMemo,
  } from 'react';
  
  import {
    StyleSheet,
    Text,
    View,
    Pressable,
    ScrollView,
    TextInput,
    Modal,
  } from 'react-native';
  
  import { SafeAreaView } from 'react-native-safe-area-context';
  import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
  
  import type { Exercise } from '../data/exercise';
  import type { Workout } from '../types/workout';

  import type {
    ProgressionMetric,
    ProgressionPeriod,
  } from '../types/progression';
  
  import ProgressionChart from '../components/ProgressionChart';
  
  import { getWorkouts } from '../storage/workoutStorage';
  import { getAllExercises } from '../storage/exerciseStorage';
  
  import {
    getRecordedExercises,
    getExerciseProgression,
    getProgressionPoints,
    filterSessionsByPeriod,
  } from '../utils/progression';
  
  const progressionMetrics: {
    key: ProgressionMetric;
    label: string;
    title: string;
    unit: string;
  }[] = [
    {
      key: 'weight',
      label: 'Weight',
      title: 'Maximum weight',
      unit: 'kg',
    },
    {
      key: 'volume',
      label: 'Volume',
      title: 'Session volume',
      unit: 'kg',
    },
    {
      key: 'estimated1RM',
      label: 'Est. 1RM',
      title: 'Estimated 1RM',
      unit: 'kg',
    },
    {
      key: 'reps',
      label: 'Reps',
      title: 'Maximum repetitions',
      unit: 'reps',
    },
  ];

  const progressionPeriods: {
    key: ProgressionPeriod;
    label: string;
  }[] = [
    { key: '1M', label: '1M' },
    { key: '3M', label: '3M' },
    { key: '6M', label: '6M' },
    { key: '1Y', label: '1Y' },
    { key: 'All', label: 'All' },
  ];

  function formatNumber(value: number): string {
    return value.toLocaleString('en-AU', {
      maximumFractionDigits: 2,
    });
  }
  
  function formatDate(value: string): string {
    return new Date(value).toLocaleDateString('en-AU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  
  function StatCard({
    label,
    value,
  }: {
    label: string;
    value: string;
  }) {
    return (
      <View style={styles.statCard}>
        <Text style={styles.statLabel}>
          {label}
        </Text>
  
        <Text style={styles.statValue}>
          {value}
        </Text>
      </View>
    );
  }
  
  export default function ProgressionScreen() {
    const router = useRouter();
    const { exerciseId } = useLocalSearchParams<{ exerciseId?: string }>();
  
    const [workouts, setWorkouts] =
      useState<Workout[]>([]);
  
    const [recordedExercises, setRecordedExercises] =
      useState<Exercise[]>([]);
  
    const [selectedExerciseId, setSelectedExerciseId] =
      useState('');
  
    const [isLoading, setIsLoading] =
      useState(true);
  
    const [error, setError] =
      useState('');
  
    const [selectorOpen, setSelectorOpen] =
      useState(false);
  
    const [search, setSearch] =
      useState('');
  
      const [selectedMetric, setSelectedMetric] =
      useState<ProgressionMetric>('weight');

      const [selectedPeriod, setSelectedPeriod] =
  useState<ProgressionPeriod>('All');

    useFocusEffect(
      useCallback(() => {
        let active = true;
  
        async function loadProgression() {
          setIsLoading(true);
          setError('');
  
          try {
            const [
              savedWorkouts,
              exerciseLibrary,
            ] = await Promise.all([
              getWorkouts(),
              getAllExercises(),
            ]);
  
            const historicalExercises =
              getRecordedExercises(
                savedWorkouts,
                exerciseLibrary
              );
  
            const availableExercises = Array.from(
              new Map([...historicalExercises, ...exerciseLibrary].map(
                (exercise) => [exercise.id, exercise] as const
              )).values()
            ).sort((a, b) => a.name.localeCompare(b.name));

            if (active) {
              setWorkouts(savedWorkouts);
  
              setRecordedExercises(
                availableExercises
              );
  
              setSelectedExerciseId(
                (previousId) => {
                  if (exerciseId && availableExercises.some(exercise => exercise.id === exerciseId)) {
                    return exerciseId;
                  }
                  const stillExists =
                    availableExercises.some(
                      (exercise) =>
                        exercise.id === previousId
                    );
  
                  if (stillExists) {
                    return previousId;
                  }
  
                  return (
                    availableExercises[0]?.id ?? ''
                  );
                }
              );
            }
          } catch (err) {
            console.error(
              'Unable to load progression:',
              err
            );
  
            if (active) {
              setError(
                'Unable to load progression data.'
              );
            }
          } finally {
            if (active) {
              setIsLoading(false);
            }
          }
        }
  
        loadProgression();
  
        return () => {
          active = false;
        };
      }, [exerciseId])
    );
  
    const selectedExercise =
      recordedExercises.find(
        (exercise) =>
          exercise.id === selectedExerciseId
      );
  
    const progression = useMemo(() => {
      if (!selectedExercise) {
        return null;
      }
  
      return getExerciseProgression(
        workouts,
        selectedExercise
      );
    }, [workouts, selectedExercise]);

    const activeMetric =
  progressionMetrics.find(
    (metric) => metric.key === selectedMetric
  ) ?? progressionMetrics[0];

  const filteredSessions = useMemo(() => {
    if (!progression) {
      return [];
    }
  
    return filterSessionsByPeriod(
      progression.sessions,
      selectedPeriod
    );
  }, [progression, selectedPeriod]);
  
  const graphPoints = useMemo(() => {
    return getProgressionPoints(
      filteredSessions,
      selectedMetric
    );
  }, [filteredSessions, selectedMetric]);
  
    const personalRecords = useMemo(() => {
      if (!progression) return [];

      const sets = progression.sessions.flatMap((session) =>
        session.sets.map((set) => ({ ...set, date: session.date }))
      );
      const heaviest = [...sets]
        .filter((set) => set.weight > 0)
        .sort((a, b) => b.weight - a.weight || b.reps - a.reps)[0];
      const mostReps = [...sets].sort((a, b) => b.reps - a.reps)[0];
      const highestVolume = [...progression.sessions]
        .filter((session) => session.totalVolume > 0)
        .sort((a, b) => b.totalVolume - a.totalVolume)[0];
      const bestEstimate = [...getProgressionPoints(
        progression.sessions, 'estimated1RM'
      )].filter((point) => point.value > 0)
        .sort((a, b) => b.value - a.value)[0];
      const estimateSession = progression.sessions.find(
        (session) => session.workoutId === bestEstimate?.workoutId
      );

      return [
        { label: 'Heaviest set',
          value: heaviest ? `${formatNumber(heaviest.weight)} kg × ${heaviest.reps}` : '—',
          date: heaviest?.date },
        { label: 'Best estimated 1RM',
          value: bestEstimate ? `${formatNumber(bestEstimate.value)} kg` : '—',
          date: estimateSession?.date },
        { label: 'Highest session volume',
          value: highestVolume ? `${formatNumber(highestVolume.totalVolume)} kg` : '—',
          date: highestVolume?.date },
        { label: 'Most repetitions in a set',
          value: mostReps ? `${mostReps.reps} reps` : '—',
          date: mostReps?.date },
      ];
    }, [progression]);

    const filteredExercises =
      recordedExercises.filter((exercise) =>
        exercise.name
          .toLowerCase()
          .includes(
            search.trim().toLowerCase()
          )
      );
  
    function openSelector() {
      setSearch('');
      setSelectorOpen(true);
    }
  
    function selectExercise(exercise: Exercise) {
      setSelectedExerciseId(exercise.id);
      setSelectorOpen(false);
      setSearch('');
    }
  
    return (
      <SafeAreaView style={styles.container}>
        <Pressable
          style={styles.backButton}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/');
            }
          }}        >
          <Text style={styles.backText}>
            ‹ Back
          </Text>
        </Pressable>
  
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <Text style={styles.subtitle}>
            TRAINING ANALYTICS
          </Text>
  
          <Text style={styles.title}>
            Progression
          </Text>
  
          <Text style={styles.description}>
            Track your performance over time.
          </Text>
  
          {isLoading && (
            <Text style={styles.statusText}>
              Loading progression...
            </Text>
          )}
  
          {!isLoading && error !== '' && (
            <Text style={styles.errorText}>
              {error}
            </Text>
          )}
  
          {!isLoading &&
            error === '' &&
            recordedExercises.length === 0 && (
              <View style={styles.emptyCard}>
                <Text style={styles.heading}>
                  No progression data yet
                </Text>
  
                <Text style={styles.description}>
                  Complete a workout to start
                  tracking your exercise performance.
                </Text>
  
                <Pressable
                  style={styles.button}
                  onPress={() =>
                    router.push('/workout')
                  }
                >
                  <Text style={styles.buttonText}>
                    Start workout
                  </Text>
                </Pressable>
              </View>
            )}
  
          {!isLoading && error === '' && selectedExercise &&
            (!progression || progression.sessions.length === 0) && (
              <View style={styles.emptyCard}>
                <Text style={styles.heading}>{selectedExercise.name}</Text>
                <Text style={styles.description}>No recorded sessions yet. Complete a workout with this exercise to see its progression.</Text>
                <Pressable style={styles.button} onPress={openSelector}>
                  <Text style={styles.buttonText}>Select another exercise</Text>
                </Pressable>
              </View>
            )}

          {!isLoading &&
            error === '' &&
            selectedExercise &&
            progression && progression.sessions.length > 0 && (
              <>
                <Pressable
                  style={styles.selector}
                  onPress={openSelector}
                >
                  <View style={styles.selectorInfo}>
                    <Text style={styles.statLabel}>
                      Selected exercise
                    </Text>
  
                    <Text style={styles.selectedName}>
                      {selectedExercise.name}
                    </Text>
  
                    <Text style={styles.description}>
                      {selectedExercise.muscleGroup}
                      {' · '}
                      {selectedExercise.equipment}
                    </Text>
                  </View>
  
                  <Text style={styles.selectorArrow}>
                    ▼
                  </Text>
                </Pressable>
  
                <Text style={styles.sectionTitle}>
                  All-time statistics
                </Text>
  
                <View style={styles.statsRow}>
                  <StatCard
                    label="Heaviest weight"
                    value={
                      progression.records.heaviestSet
                        ? formatNumber(
                            progression.records
                              .heaviestSet.weight
                          ) + ' kg'
                        : '—'
                    }
                  />
  
                  <StatCard
                    label="Estimated 1RM"
                    value={
                      progression.records
                        .bestEstimated1RM > 0
                        ? formatNumber(
                            progression.records
                              .bestEstimated1RM
                          ) + ' kg'
                        : '—'
                    }
                  />
                </View>
  
                <View style={styles.statsRow}>
                  <StatCard
                    label="Total sessions"
                    value={formatNumber(
                      progression.totalSessions
                    )}
                  />
  
                  <StatCard
                    label="Total volume"
                    value={
                      formatNumber(
                        progression.totalVolume
                      ) + ' kg'
                    }
                  />
                </View>
  
                <View style={styles.statsRow}>
                  <StatCard
                    label="Completed sets"
                    value={formatNumber(
                      progression.totalSets
                    )}
                  />
  
                  <StatCard
                    label="Total repetitions"
                    value={formatNumber(
                      progression.totalReps
                    )}
                  />
                </View>
  

                <Text style={styles.sectionTitle}>
                  Performance graph
                </Text>
                  
                <View style={styles.periodRow}>
                  {progressionPeriods.map((period) => (
                    <Pressable
                      key={period.key}
                      style={[
                        styles.periodButton,
                        selectedPeriod === period.key &&
                          styles.activePeriodButton,
                      ]}
                      onPress={() =>
                        setSelectedPeriod(period.key)
                      }
                    >
                      <Text
                        style={[
                          styles.periodButtonText,
                          selectedPeriod === period.key &&
                            styles.activePeriodButtonText,
                        ]}
                      >
                        {period.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.periodDescription}>
                  {filteredSessions.length}
                  {filteredSessions.length === 1
                    ? ' session'
                    : ' sessions'}
                  {' in selected period'}
                </Text>

<View style={styles.metricRow}>
  {progressionMetrics.map((metric) => (
    <Pressable
      key={metric.key}
      style={[
        styles.metricButton,
        selectedMetric === metric.key &&
          styles.activeMetricButton,
      ]}
      onPress={() =>
        setSelectedMetric(metric.key)
      }
    >
      <Text
        style={[
          styles.metricButtonText,
          selectedMetric === metric.key &&
            styles.activeMetricButtonText,
        ]}
      >
        {metric.label}
      </Text>
    </Pressable>
  ))}
</View>

<ProgressionChart
  key={`${selectedExerciseId}-${selectedMetric}-${selectedPeriod}`}
  points={graphPoints}
  label={activeMetric.title}
  unit={activeMetric.unit}
/>


                <Text style={styles.sectionTitle}>
                  Personal records
                </Text>
                <Text style={styles.description}>
                  All-time achievements
                </Text>
                {personalRecords.map((record) => (
                  <View key={record.label} style={styles.recordCard}>
                    <Text style={styles.statLabel}>{record.label}</Text>
                    <Text style={styles.statValue}>{record.value}</Text>
                    <Text style={styles.description}>
                      {record.date ? formatDate(record.date) : 'No record yet'}
                    </Text>
                  </View>
                ))}

                <Text style={styles.sectionTitle}>
                  Session history
                </Text>

                {filteredSessions.length === 0 && (
  <View style={styles.emptyCard}>
    <Text style={styles.description}>
      No sessions recorded during
      the selected period.
    </Text>
  </View>
)}
  
                {[...filteredSessions]
  .reverse()
  .map((session) => (

                    <View
                      key={session.workoutId}
                      style={styles.sessionCard}
                    >
                      <Text style={styles.sessionDate}>
                        {formatDate(session.date)}
                      </Text>
  
                      <Text style={styles.description}>
                        {session.workoutName}
                      </Text>
  
                      <View style={styles.sessionStats}>
                        <View style={styles.sessionStat}>
                          <Text style={styles.statLabel}>
                            Max weight
                          </Text>
  
                          <Text style={styles.sessionValue}>
                            {formatNumber(
                              session.maxWeight
                            )} kg
                          </Text>
                        </View>
  
                        <View style={styles.sessionStat}>
                          <Text style={styles.statLabel}>
                            Volume
                          </Text>
  
                          <Text style={styles.sessionValue}>
                            {formatNumber(
                              session.totalVolume
                            )} kg
                          </Text>
                        </View>
                      </View>
  
                      <View style={styles.sessionStats}>
                        <View style={styles.sessionStat}>
                          <Text style={styles.statLabel}>
                            Completed sets
                          </Text>
  
                          <Text style={styles.sessionValue}>
                            {session.totalSets}
                          </Text>
                        </View>
  
                        <View style={styles.sessionStat}>
                          <Text style={styles.statLabel}>
                            Total repetitions
                          </Text>
  
                          <Text style={styles.sessionValue}>
                            {session.totalReps}
                          </Text>
                        </View>
                      </View>
  
                      <View style={styles.setList}>
                        {session.sets.map(
                          (set, index) => (
                            <View
                              key={index}
                              style={styles.setRow}
                            >
                              <Text style={styles.setLabel}>
                                Set {index + 1}
                              </Text>
  
                              <Text style={styles.setValue}>
                                {formatNumber(set.weight)}
                                {' kg × '}
                                {set.reps}
                              </Text>
                            </View>
                          )
                        )}
                      </View>
                    </View>
                  ))}
              </>
            )}
        </ScrollView>
  
        <Modal
          visible={selectorOpen}
          animationType="slide"
          onRequestClose={() =>
            setSelectorOpen(false)
          }
        >
          <SafeAreaView style={styles.container}>
            <View style={styles.modalHeader}>
              <Text style={styles.heading}>
                Select exercise
              </Text>
  
              <Pressable
                onPress={() =>
                  setSelectorOpen(false)
                }
              >
                <Text style={styles.backText}>
                  Done
                </Text>
              </Pressable>
            </View>
  
            <Text style={styles.description}>
              Choose any exercise to view its performance
            </Text>
  
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search exercises..."
              placeholderTextColor="#777777"
            />
  
            <Text style={styles.description}>
              {filteredExercises.length} exercises found
            </Text>
  
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.content}
            >
              {filteredExercises.length === 0 && (
                <Text style={styles.statusText}>
                  No matching exercises.
                </Text>
              )}
  
              {filteredExercises.map((exercise) => {
                const isSelected =
                  exercise.id === selectedExerciseId;
  
                return (
                  <Pressable
                    key={exercise.id}
                    style={[
                      styles.exerciseCard,
                      isSelected &&
                        styles.selectedExerciseCard,
                    ]}
                    onPress={() =>
                      selectExercise(exercise)
                    }
                  >
                    <View style={styles.selectorInfo}>
                      <Text style={styles.exerciseName}>
                        {exercise.name}
                      </Text>
  
                      <Text style={styles.description}>
                        {exercise.muscleGroup}
                        {' · '}
                        {exercise.equipment}
                      </Text>
                    </View>
  
                    {isSelected && (
                      <Text style={styles.checkIcon}>
                        ✓
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    );
  }
  
  const styles = StyleSheet.create({
    recordCard: {
      backgroundColor: '#222222',
      borderRadius: 12,
      padding: 16,
      marginTop: 10,
    },

    periodRow: {
        flexDirection: 'row',
        width: '100%',
        gap: 4,
        marginTop: 8,
      },

      periodButton: {
        flex: 1,
        flexBasis: 0,
        flexShrink: 1,
        minWidth: 0,
        backgroundColor: '#222222',
        borderRadius: 8,
        paddingVertical: 12,
        paddingHorizontal: 0,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#333333',
      },
      
      activePeriodButton: {
        backgroundColor: '#333D29',
        borderColor: '#B8F36B',
      },

      periodButtonText: {
        color: '#A0A0A0',
        fontSize: 11,
        fontWeight: '600',
      },
      
      activePeriodButtonText: {
        color: '#B8F36B',
      },
      periodDescription: {
        color: '#A0A0A0',
        fontSize: 12,
        marginTop: 10,
        marginBottom: 4,
      },

    metricRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        marginTop: 8,
      },
      metricButton: {
        flex: 1,
        minWidth: 60,
        backgroundColor: '#222222',
        borderRadius: 8,
        paddingVertical: 12,
        paddingHorizontal: 6,
        alignItems: 'center',
      },
      activeMetricButton: {
        backgroundColor: '#B8F36B',
      },
      metricButtonText: {
        color: '#CCCCCC',
        fontSize: 11,
        fontWeight: '600',
      },
      activeMetricButtonText: {
        color: '#121212',
      },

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
      fontSize: 36,
      fontWeight: 'bold',
      marginTop: 8,
    },
    heading: {
      color: '#FFFFFF',
      fontSize: 22,
      fontWeight: 'bold',
    },
    description: {
      color: '#A0A0A0',
      fontSize: 13,
      lineHeight: 20,
      marginTop: 6,
    },
    selector: {
      backgroundColor: '#222222',
      borderWidth: 1,
      borderColor: '#444444',
      borderRadius: 14,
      padding: 18,
      marginTop: 24,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    selectorInfo: {
      flex: 1,
    },
    selectedName: {
      color: '#FFFFFF',
      fontSize: 20,
      fontWeight: 'bold',
      marginTop: 6,
    },
    selectorArrow: {
      color: '#B8F36B',
      fontSize: 16,
    },
    sectionTitle: {
      color: '#FFFFFF',
      fontSize: 21,
      fontWeight: 'bold',
      marginTop: 28,
      marginBottom: 8,
    },
    statsRow: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 10,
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
      fontSize: 23,
      fontWeight: 'bold',
      marginTop: 8,
    },
    sessionCard: {
      backgroundColor: '#222222',
      padding: 18,
      borderRadius: 14,
      marginTop: 12,
    },
    sessionDate: {
      color: '#FFFFFF',
      fontSize: 18,
      fontWeight: 'bold',
    },
    sessionStats: {
      flexDirection: 'row',
      gap: 12,
      marginTop: 16,
    },
    sessionStat: {
      flex: 1,
    },
    sessionValue: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
      marginTop: 5,
    },
    setList: {
      borderTopWidth: 1,
      borderTopColor: '#383838',
      marginTop: 18,
      paddingTop: 8,
    },
    setRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 7,
    },
    setLabel: {
      color: '#A0A0A0',
      fontSize: 13,
    },
    setValue: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '500',
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 10,
    },
    searchInput: {
      backgroundColor: '#222222',
      color: '#FFFFFF',
      borderRadius: 12,
      padding: 15,
      fontSize: 15,
      marginTop: 20,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: '#333333',
    },
    exerciseCard: {
      backgroundColor: '#222222',
      borderRadius: 12,
      padding: 16,
      marginTop: 10,
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: '#222222',
    },
    selectedExerciseCard: {
      borderColor: '#B8F36B',
    },
    exerciseName: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
    },
    checkIcon: {
      color: '#B8F36B',
      fontSize: 20,
      fontWeight: 'bold',
    },
    emptyCard: {
      backgroundColor: '#222222',
      padding: 24,
      borderRadius: 16,
      marginTop: 24,
    },
    button: {
      backgroundColor: '#B8F36B',
      padding: 16,
      borderRadius: 12,
      alignItems: 'center',
      marginTop: 20,
    },
    buttonText: {
      color: '#121212',
      fontSize: 16,
      fontWeight: 'bold',
    },
    statusText: {
      color: '#A0A0A0',
      textAlign: 'center',
      marginTop: 30,
    },
    errorText: {
      color: '#FF7777',
      fontSize: 14,
      marginTop: 20,
    },
  });
  