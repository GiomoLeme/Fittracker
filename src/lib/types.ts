export type AppView = "home" | "calendar" | "workouts" | "goals" | "profile";

export type Profile = {
  id: string;
  name: string | null;
  age: number | null;
  sex: string | null;
  height_cm: number | null;
  current_weight_kg: number | null;
  body_fat_percent: number | null;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
};

export type Workout = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  split_code: string | null;
  sort_order: number;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type Exercise = {
  id: string;
  user_id: string;
  name: string;
  muscle: string;
  muscle_group: string;
  created_at: string;
};

export type WorkoutExercise = {
  id: string;
  workout_id: string;
  exercise_id: string;
  sets: number | null;
  reps: string | null;
  reference_load: number | null;
  sort_order: number;
  notes: string | null;
  exercises?: Exercise | null;
};

export type WeeklyRoutine = {
  id: string;
  user_id: string;
  day_of_week: number;
  workout_id: string;
  active: boolean;
};

export type WorkoutLog = {
  id: string;
  user_id: string;
  workout_id: string;
  date: string;
  notes: string | null;
  created_at: string;
  workouts?: Pick<Workout, "id" | "name" | "split_code"> | null;
};

export type ExerciseLoadLog = {
  id: string;
  user_id: string;
  exercise_id: string;
  workout_log_id: string | null;
  load: number;
  sets: number | null;
  reps: string | null;
  date: string;
  notes: string | null;
  created_at: string;
  exercises?: Pick<Exercise, "id" | "name" | "muscle"> | null;
};

export type GoalType =
  | "frequency"
  | "water"
  | "cardio"
  | "weight"
  | "body_fat"
  | "calories";

export type Goal = {
  id: string;
  user_id: string;
  type: GoalType;
  title: string;
  target_value: number;
  unit: string;
  period: "daily" | "weekly" | "monthly" | "free";
  active: boolean;
  created_at: string;
};

export type DailyLog = {
  id: string;
  user_id: string;
  date: string;
  water_ml: number | null;
  cardio_minutes: number | null;
  calories: number | null;
  checklist_water: boolean;
  checklist_cardio: boolean;
  checklist_calories: boolean;
  created_at: string;
  updated_at: string;
};

export type BodyMeasurement = {
  id: string;
  user_id: string;
  date: string;
  weight_kg: number | null;
  body_fat_percent: number | null;
  bmi: number | null;
  notes: string | null;
  created_at: string;
};

export type AppData = {
  profile: Profile | null;
  workouts: Workout[];
  exercises: Exercise[];
  workoutExercises: WorkoutExercise[];
  weeklyRoutine: WeeklyRoutine[];
  workoutLogs: WorkoutLog[];
  loadLogs: ExerciseLoadLog[];
  goals: Goal[];
  dailyLogs: DailyLog[];
  measurements: BodyMeasurement[];
};
