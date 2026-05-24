import type { SupabaseClient, User } from "@supabase/supabase-js";

import { defaultAbcdPlan, goalTypeOptions, muscleOptions } from "@/lib/default-data";
import { calculateBmi, localDateKey } from "@/lib/format";
import {
  booleanField,
  dateField,
  enumField,
  integerField,
  numberField,
  requiredNumberField,
  requiredStringField,
  requiredUuidField,
  stringField,
  validateObject,
  ValidationError,
  uuidField,
} from "@/lib/security/validation";
import type { BodyMeasurement, Exercise, Profile, Workout, WorkoutExercise } from "@/lib/types";

const actionNames = [
  "completeOnboarding",
  "saveWorkout",
  "deleteWorkout",
  "saveExercise",
  "removeWorkoutExercise",
  "saveLoadLog",
  "markWorkout",
  "deleteWorkoutLog",
  "saveGoal",
  "deleteGoal",
  "saveDailyLog",
  "saveBodyMetric",
  "saveProfile",
] as const;

const workoutIconValues = ["dumbbell", "flame", "heart", "scale"] as const;
const goalTypeValues = goalTypeOptions.map((option) => option.value);
const periodValues = ["daily", "weekly", "monthly", "free"] as const;
const sexValues = ["masculino", "feminino", "outro"] as const;
const metricValues = ["weight", "body_fat"] as const;
const modeValues = ["create", "edit"] as const;
const safeRepsPattern = /^[A-Za-z0-9 .,+/xX-]+$/;

export type FittrackActionName = (typeof actionNames)[number];

export function parseActionName(value: unknown) {
  return enumField(actionNames)(value, "action") as FittrackActionName;
}

function maxSortOrder(workouts: Workout[]) {
  return workouts.reduce((max, workout) => Math.max(max, workout.sort_order), 0);
}

async function createDefaultAbcdPlan(supabase: SupabaseClient, userId: string) {
  for (const [workoutIndex, plan] of defaultAbcdPlan.entries()) {
    const { data: workout, error: workoutError } = await supabase
      .from("workouts")
      .insert({
        user_id: userId,
        name: plan.name,
        description: null,
        split_code: plan.code,
        sort_order: workoutIndex + 1,
      })
      .select("*")
      .single<Workout>();

    if (workoutError) {
      throw workoutError;
    }

    const { data: insertedExercises, error: exerciseError } = await supabase
      .from("exercises")
      .insert(
        plan.exercises.map((exercise) => ({
          user_id: userId,
          name: exercise.name,
          muscle: exercise.muscle,
          muscle_group: exercise.muscle,
        })),
      )
      .select("*");

    if (exerciseError) {
      throw exerciseError;
    }

    const exerciseRows = (insertedExercises ?? []) as Exercise[];
    const { error: workoutExerciseError } = await supabase.from("workout_exercises").insert(
      exerciseRows.map((exercise, exerciseIndex) => {
        const source = plan.exercises[exerciseIndex];
        return {
          workout_id: workout.id,
          exercise_id: exercise.id,
          sets: source.sets,
          reps: source.reps,
          reference_load: null,
          sort_order: exerciseIndex + 1,
          notes: null,
        };
      }),
    );

    if (workoutExerciseError) {
      throw workoutExerciseError;
    }

    const { error: routineError } = await supabase.from("weekly_routine").upsert(
      {
        user_id: userId,
        day_of_week: plan.dayOfWeek,
        workout_id: workout.id,
        active: true,
      },
      { onConflict: "user_id,day_of_week" },
    );

    if (routineError) {
      throw routineError;
    }
  }
}

export async function runFittrackAction(
  supabase: SupabaseClient,
  user: User,
  action: FittrackActionName,
  payload: unknown,
) {
  switch (action) {
    case "completeOnboarding":
      return completeOnboarding(supabase, user, payload);
    case "saveWorkout":
      return saveWorkout(supabase, user, payload);
    case "deleteWorkout":
      return deleteWorkout(supabase, payload);
    case "saveExercise":
      return saveExercise(supabase, user, payload);
    case "removeWorkoutExercise":
      return removeWorkoutExercise(supabase, payload);
    case "saveLoadLog":
      return saveLoadLog(supabase, user, payload);
    case "markWorkout":
      return markWorkout(supabase, user, payload);
    case "deleteWorkoutLog":
      return deleteWorkoutLog(supabase, user, payload);
    case "saveGoal":
      return saveGoal(supabase, user, payload);
    case "deleteGoal":
      return deleteGoal(supabase, payload);
    case "saveDailyLog":
      return saveDailyLog(supabase, user, payload);
    case "saveBodyMetric":
      return saveBodyMetric(supabase, user, payload);
    case "saveProfile":
      return saveProfile(supabase, user, payload);
  }
}

async function completeOnboarding(supabase: SupabaseClient, user: User, payload: unknown) {
  const input = validateObject(payload, {
    useDefaultPlan: booleanField(),
  });

  if (input.useDefaultPlan) {
    const { data: workouts, error } = await supabase.from("workouts").select("id").eq("user_id", user.id).limit(1);
    if (error) {
      throw error;
    }

    if ((workouts ?? []).length === 0) {
      await createDefaultAbcdPlan(supabase, user.id);
    }
  }

  const { error } = await supabase
    .from("profiles")
    .update({ onboarding_completed: true, updated_at: new Date().toISOString() })
    .eq("id", user.id);

  if (error) {
    throw error;
  }
}

async function saveWorkout(supabase: SupabaseClient, user: User, payload: unknown) {
  const input = validateObject(payload, {
    workoutId: uuidField(),
    dayOfWeek: integerField({ min: 0, max: 6 }),
    name: requiredStringField({ max: 80 }),
    iconKey: enumField(workoutIconValues),
    active: booleanField(),
  });

  const basePayload = {
    name: input.name,
    description: null,
    split_code: input.iconKey,
    active: input.workoutId ? input.active : true,
    updated_at: new Date().toISOString(),
  };

  const result = input.workoutId
    ? await supabase.from("workouts").update(basePayload).eq("id", input.workoutId).select("*").single<Workout>()
    : await supabase
        .from("workouts")
        .insert({
          ...basePayload,
          user_id: user.id,
          sort_order: await nextWorkoutSortOrder(supabase, user.id),
        })
        .select("*")
        .single<Workout>();

  if (result.error) {
    throw result.error;
  }

  if (input.dayOfWeek !== null) {
    const { error } = await supabase.from("weekly_routine").upsert(
      {
        user_id: user.id,
        day_of_week: input.dayOfWeek,
        workout_id: result.data.id,
        active: true,
      },
      { onConflict: "user_id,day_of_week" },
    );

    if (error) {
      throw error;
    }
  } else if (input.workoutId) {
    const { error } = await supabase.from("weekly_routine").delete().eq("user_id", user.id).eq("workout_id", input.workoutId);
    if (error) {
      throw error;
    }
  }

  return { workoutId: result.data.id };
}

async function nextWorkoutSortOrder(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase.from("workouts").select("sort_order").eq("user_id", userId);
  if (error) {
    throw error;
  }

  return maxSortOrder((data ?? []) as Workout[]) + 1;
}

async function deleteWorkout(supabase: SupabaseClient, payload: unknown) {
  const input = validateObject(payload, {
    workoutId: requiredUuidField(),
  });

  const { error } = await supabase.from("workouts").delete().eq("id", input.workoutId);
  if (error) {
    throw error;
  }
}

async function saveExercise(supabase: SupabaseClient, user: User, payload: unknown) {
  const input = validateObject(payload, {
    mode: enumField(modeValues),
    workoutId: requiredUuidField(),
    workoutExerciseId: uuidField(),
    exerciseId: uuidField(),
    exerciseName: requiredStringField({ max: 120 }),
    muscle: enumField(muscleOptions),
    sets: integerField({ min: 1, max: 30 }),
    reps: stringField({ max: 20, pattern: safeRepsPattern }),
    referenceLoad: numberField({ min: 0, max: 1000, maxDecimals: 2 }),
  });

  if (input.mode === "edit") {
    if (!input.workoutExerciseId || !input.exerciseId) {
      throw new ValidationError("Exercicio invalido para edicao.");
    }

    const { error: exerciseError } = await supabase
      .from("exercises")
      .update({ name: input.exerciseName, muscle: input.muscle, muscle_group: input.muscle })
      .eq("id", input.exerciseId)
      .eq("user_id", user.id);

    if (exerciseError) {
      throw exerciseError;
    }

    const { error: itemError } = await supabase
      .from("workout_exercises")
      .update({
        sets: input.sets,
        reps: input.reps,
        reference_load: input.referenceLoad,
        notes: null,
      })
      .eq("id", input.workoutExerciseId);

    if (itemError) {
      throw itemError;
    }

    return;
  }

  const { data: existingExercise, error: findError } = await supabase
    .from("exercises")
    .select("*")
    .eq("user_id", user.id)
    .eq("name", input.exerciseName)
    .eq("muscle", input.muscle)
    .maybeSingle<Exercise>();

  if (findError) {
    throw findError;
  }

  let exerciseId = existingExercise?.id;
  if (!exerciseId) {
    const { data: exercise, error } = await supabase
      .from("exercises")
      .insert({
        user_id: user.id,
        name: input.exerciseName,
        muscle: input.muscle,
        muscle_group: input.muscle,
      })
      .select("*")
      .single<Exercise>();

    if (error) {
      throw error;
    }
    exerciseId = exercise.id;
  }

  const { data: existingItems, error: itemsError } = await supabase
    .from("workout_exercises")
    .select("sort_order")
    .eq("workout_id", input.workoutId);

  if (itemsError) {
    throw itemsError;
  }

  const nextSortOrder = ((existingItems ?? []) as Array<Pick<WorkoutExercise, "sort_order">>).reduce(
    (max, item) => Math.max(max, item.sort_order),
    0,
  ) + 1;

  const { error } = await supabase.from("workout_exercises").insert({
    workout_id: input.workoutId,
    exercise_id: exerciseId,
    sets: input.sets,
    reps: input.reps,
    reference_load: input.referenceLoad,
    sort_order: nextSortOrder,
    notes: null,
  });

  if (error) {
    throw error;
  }
}

async function removeWorkoutExercise(supabase: SupabaseClient, payload: unknown) {
  const input = validateObject(payload, {
    workoutExerciseId: requiredUuidField(),
  });

  const { error } = await supabase.from("workout_exercises").delete().eq("id", input.workoutExerciseId);
  if (error) {
    throw error;
  }
}

async function saveLoadLog(supabase: SupabaseClient, user: User, payload: unknown) {
  const input = validateObject(payload, {
    workoutExerciseId: requiredUuidField(),
    load: requiredNumberField({ min: 0, max: 1000, maxDecimals: 2 }),
  });

  const { data: item, error: itemError } = await supabase
    .from("workout_exercises")
    .select("*")
    .eq("id", input.workoutExerciseId)
    .single<WorkoutExercise>();

  if (itemError) {
    throw itemError;
  }

  const { error: logError } = await supabase.from("exercise_load_logs").insert({
    user_id: user.id,
    exercise_id: item.exercise_id,
    load: input.load,
    sets: item.sets,
    reps: item.reps,
    date: localDateKey(),
    notes: null,
  });

  if (logError) {
    throw logError;
  }

  const { error: updateError } = await supabase
    .from("workout_exercises")
    .update({ reference_load: input.load })
    .eq("id", input.workoutExerciseId);

  if (updateError) {
    throw updateError;
  }
}

async function markWorkout(supabase: SupabaseClient, user: User, payload: unknown) {
  const input = validateObject(payload, {
    date: dateField(),
    workoutId: requiredUuidField(),
  });

  const { error } = await supabase.from("workout_logs").upsert(
    {
      user_id: user.id,
      workout_id: input.workoutId,
      date: input.date,
    },
    { onConflict: "user_id,date" },
  );

  if (error) {
    throw error;
  }
}

async function deleteWorkoutLog(supabase: SupabaseClient, user: User, payload: unknown) {
  const input = validateObject(payload, {
    date: dateField(),
  });

  const { error } = await supabase.from("workout_logs").delete().eq("user_id", user.id).eq("date", input.date);
  if (error) {
    throw error;
  }
}

async function saveGoal(supabase: SupabaseClient, user: User, payload: unknown) {
  const input = validateObject(payload, {
    type: enumField(goalTypeValues),
    title: stringField({ max: 100 }),
    targetValue: requiredNumberField({ min: 0.1, max: 100000, maxDecimals: 2 }),
    unit: stringField({ max: 20 }),
    period: enumField(periodValues),
  });

  const option = goalTypeOptions.find((item) => item.value === input.type);
  const { error } = await supabase.from("goals").insert({
    user_id: user.id,
    type: input.type,
    title: input.title ?? option?.label ?? "Meta",
    target_value: input.targetValue,
    unit: input.unit ?? option?.unit ?? "",
    period: input.period,
    active: true,
  });

  if (error) {
    throw error;
  }
}

async function deleteGoal(supabase: SupabaseClient, payload: unknown) {
  const input = validateObject(payload, {
    goalId: requiredUuidField(),
  });

  const { error } = await supabase.from("goals").delete().eq("id", input.goalId);
  if (error) {
    throw error;
  }
}

async function saveDailyLog(supabase: SupabaseClient, user: User, payload: unknown) {
  const input = validateObject(payload, {
    waterMl: integerField({ min: 0, max: 20000 }),
    cardioMinutes: integerField({ min: 0, max: 1440 }),
    calories: integerField({ min: 0, max: 20000 }),
    checklistWater: booleanField(),
    checklistCardio: booleanField(),
    checklistCalories: booleanField(),
  });

  const { error } = await supabase.from("daily_logs").upsert(
    {
      user_id: user.id,
      date: localDateKey(),
      water_ml: input.waterMl,
      cardio_minutes: input.cardioMinutes,
      calories: input.calories,
      checklist_water: input.checklistWater,
      checklist_cardio: input.checklistCardio,
      checklist_calories: input.checklistCalories,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,date" },
  );

  if (error) {
    throw error;
  }
}

async function saveBodyMetric(supabase: SupabaseClient, user: User, payload: unknown) {
  const input = validateObject(payload, {
    metric: enumField(metricValues),
    value: requiredNumberField({ min: 0, max: 500, maxDecimals: 2 }),
  });

  if (input.metric === "body_fat" && input.value > 80) {
    throw new ValidationError("Gordura corporal precisa ser menor ou igual a 80.");
  }

  if (input.metric === "weight" && input.value < 20) {
    throw new ValidationError("Peso precisa ser maior ou igual a 20.");
  }

  const today = localDateKey();
  const [{ data: existing, error: measurementError }, { data: profile, error: profileError }] = await Promise.all([
    supabase.from("body_measurements").select("*").eq("user_id", user.id).eq("date", today).maybeSingle<BodyMeasurement>(),
    supabase.from("profiles").select("*").eq("id", user.id).single<Profile>(),
  ]);

  if (measurementError) {
    throw measurementError;
  }
  if (profileError) {
    throw profileError;
  }

  const nextWeight = input.metric === "weight" ? input.value : existing?.weight_kg ?? profile.current_weight_kg ?? null;
  const nextBodyFat = input.metric === "body_fat" ? input.value : existing?.body_fat_percent ?? profile.body_fat_percent ?? null;
  const bmi = calculateBmi(nextWeight, profile.height_cm ?? null);

  const { error: upsertError } = await supabase.from("body_measurements").upsert(
    {
      user_id: user.id,
      date: today,
      weight_kg: nextWeight,
      body_fat_percent: nextBodyFat,
      bmi,
      notes: null,
    },
    { onConflict: "user_id,date" },
  );

  if (upsertError) {
    throw upsertError;
  }

  const profileUpdate =
    input.metric === "weight"
      ? { current_weight_kg: input.value, updated_at: new Date().toISOString() }
      : { body_fat_percent: input.value, updated_at: new Date().toISOString() };

  const { error: updateError } = await supabase.from("profiles").update(profileUpdate).eq("id", user.id);
  if (updateError) {
    throw updateError;
  }
}

async function saveProfile(supabase: SupabaseClient, user: User, payload: unknown) {
  const input = validateObject(payload, {
    name: stringField({ max: 80 }),
    age: integerField({ min: 1, max: 120 }),
    sex: enumField(sexValues, { required: false }),
    heightCm: numberField({ min: 50, max: 260, maxDecimals: 2 }),
    currentWeightKg: numberField({ min: 20, max: 500, maxDecimals: 2 }),
    bodyFatPercent: numberField({ min: 0, max: 80, maxDecimals: 2 }),
  });

  const { error } = await supabase
    .from("profiles")
    .update({
      name: input.name,
      age: input.age,
      sex: input.sex,
      height_cm: input.heightCm,
      current_weight_kg: input.currentWeightKg,
      body_fat_percent: input.bodyFatPercent,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (error) {
    throw error;
  }
}
