

export type Exercise = {
  id: string;
  name: string;
  muscleGroup: string;
  equipment: string;
  isCustom?: boolean;
  createdAt?: string;
};

  
  export const exercises: Exercise[] = [
    {
      id: '1',
      name: 'Barbell Bench Press',
      muscleGroup: 'Chest',
      equipment: 'Barbell',
    },
    {
      id: '2',
      name: 'Dumbbell Bench Press',
      muscleGroup: 'Chest',
      equipment: 'Dumbbell',
    },
    {
      id: '3',
      name: 'Incline Dumbbell Press',
      muscleGroup: 'Chest',
      equipment: 'Dumbbell',
    },
    {
      id: '4',
      name: 'Chest Press',
      muscleGroup: 'Chest',
      equipment: 'Machine',
    },
    {
      id: '5',
      name: 'Lat Pulldown',
      muscleGroup: 'Back',
      equipment: 'Cable',
    },
    {
      id: '6',
      name: 'Seated Cable Row',
      muscleGroup: 'Back',
      equipment: 'Cable',
    },
    {
      id: '7',
      name: 'Pull-up',
      muscleGroup: 'Back',
      equipment: 'Bodyweight',
    },
    {
      id: '8',
      name: 'Dumbbell Bicep Curl',
      muscleGroup: 'Arms',
      equipment: 'Dumbbell',
    },
    {
      id: '9',
      name: 'Hammer Curl',
      muscleGroup: 'Arms',
      equipment: 'Dumbbell',
    },
    {
      id: '10',
      name: 'Tricep Pushdown',
      muscleGroup: 'Arms',
      equipment: 'Cable',
    },
    {
      id: '11',
      name: 'Overhead Tricep Extension',
      muscleGroup: 'Arms',
      equipment: 'Cable',
    },
    {
      id: '12',
      name: 'Lateral Raise',
      muscleGroup: 'Shoulders',
      equipment: 'Dumbbell',
    },
    {
      id: '13',
      name: 'Shoulder Press',
      muscleGroup: 'Shoulders',
      equipment: 'Dumbbell',
    },
    {
      id: '14',
      name: 'Leg Press',
      muscleGroup: 'Legs',
      equipment: 'Machine',
    },
    {
      id: '15',
      name: 'Romanian Deadlift',
      muscleGroup: 'Legs',
      equipment: 'Barbell',
    },
    {
      id: '16',
      name: 'Squat',
      muscleGroup: 'Legs',
      equipment: 'Barbell',
    },
    {
      id: '17',
      name: 'Cable Crunch',
      muscleGroup: 'Core',
      equipment: 'Cable',
    },
    {
      id: '18',
      name: 'Hanging Knee Raise',
      muscleGroup: 'Core',
      equipment: 'Bodyweight',
    },
  ];
  