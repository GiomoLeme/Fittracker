import type { SupabaseClient, User } from "@supabase/supabase-js";

import type {
  AppData,
  BodyMeasurement,
  DailyLog,
  Exercise,
  ExerciseLoadLog,
  Goal,
  Profile,
  WeeklyRoutine,
  Workout,
  WorkoutExercise,
  WorkoutLog,
} from "@/lib/types";

export async function ensureProfile(supabase: SupabaseClient, currentUser: User) {
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", currentUser.id)
    .maybeSingle<Profile>();

  if (profileError) {
    throw profileError;
  }

  if (profile) {
    return profile;
  }

  const fallbackName = currentUser.email?.split("@")[0]?.slice(0, 80) ?? "Usuario";
  const { data: inserted, error } = await supabase
    .from("profiles")
    .insert({
      id: currentUser.id,
      name: fallbackName,
      onboarding_completed: false,
    })
    .select("*")
    .single<Profile>();

  if (error) {
    throw error;
  }

  return inserted;
}

export async function loadAppData(supabase: SupabaseClient, currentUser: User): Promise<AppData> {
  const profile = await ensureProfile(supabase, currentUser);
  const [
    workoutsResult,
    exercisesResult,
    routineResult,
    logsResult,
    loadLogsResult,
    goalsResult,
    dailyLogsResult,
    measurementsResult,
  ] = await Promise.all([
    supabase.from("workouts").select("*").eq("user_id", currentUser.id).order("sort_order"),
    supabase.from("exercises").select("*").eq("user_id", currentUser.id).order("name"),
    supabase.from("weekly_routine").select("*").eq("user_id", currentUser.id).order("day_of_week"),
    supabase
      .from("workout_logs")
      .select("*, workouts(id, name, split_code)")
      .eq("user_id", currentUser.id)
      .order("date", { ascending: false }),
    supabase
      .from("exercise_load_logs")
      .select("*, exercises(id, name, muscle)")
      .eq("user_id", currentUser.id)
      .order("date", { ascending: false }),
    supabase.from("goals").select("*").eq("user_id", currentUser.id).order("created_at", { ascending: false }),
    supabase.from("daily_logs").select("*").eq("user_id", currentUser.id).order("date", { ascending: false }),
    supabase.from("body_measurements").select("*").eq("user_id", currentUser.id).order("date", { ascending: true }),
  ]);

  const results = [
    workoutsResult,
    exercisesResult,
    routineResult,
    logsResult,
    loadLogsResult,
    goalsResult,
    dailyLogsResult,
    measurementsResult,
  ];
  const failed = results.find((result) => result.error);
  if (failed?.error) {
    throw failed.error;
  }

  const workouts = (workoutsResult.data ?? []) as Workout[];
  let workoutExercises: WorkoutExercise[] = [];

  if (workouts.length > 0) {
    const { data: rows, error } = await supabase
      .from("workout_exercises")
      .select("*, exercises(id, user_id, name, muscle, muscle_group, created_at)")
      .in(
        "workout_id",
        workouts.map((workout) => workout.id),
      )
      .order("sort_order");

    if (error) {
      throw error;
    }

    workoutExercises = (rows ?? []) as WorkoutExercise[];
  }

  return {
    profile,
    workouts,
    exercises: (exercisesResult.data ?? []) as Exercise[],
    workoutExercises,
    weeklyRoutine: (routineResult.data ?? []) as WeeklyRoutine[],
    workoutLogs: (logsResult.data ?? []) as WorkoutLog[],
    loadLogs: (loadLogsResult.data ?? []) as ExerciseLoadLog[],
    goals: (goalsResult.data ?? []) as Goal[],
    dailyLogs: (dailyLogsResult.data ?? []) as DailyLog[],
    measurements: (measurementsResult.data ?? []) as BodyMeasurement[],
  };
}
