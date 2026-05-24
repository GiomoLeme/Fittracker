"use client";

import {
  Activity,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  Dumbbell,
  Flame,
  Gauge,
  HeartPulse,
  LineChart as LineChartIcon,
  LogOut,
  Moon,
  Pencil,
  Percent,
  Plus,
  Save,
  Scale,
  Sun,
  Target,
  Timer,
  Trash2,
  UserRound,
  Utensils,
  Weight,
  X,
  type LucideIcon,
} from "lucide-react";
import { clsx } from "clsx";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  fetchAppData,
  getAuthSession,
  requestAppAction,
  resendConfirmation,
  signIn,
  signOutRequest,
  signUp,
  type AuthUser,
} from "@/lib/api-client";
import { dayNames, goalTypeOptions, muscleOptions, shortDayNames } from "@/lib/default-data";
import { exportCsv, exportJson } from "@/lib/export-data";
import {
  calculateBmi,
  formatDatePtBr,
  formatMonthPtBr,
  getWeekRange,
  integerOrNull,
  localDateKey,
  numberOrNull,
  textOrNull,
} from "@/lib/format";
import type {
  AppData,
  AppView,
  BodyMeasurement,
  DailyLog,
  Exercise,
  ExerciseLoadLog,
  Goal,
  GoalType,
  Profile,
  WeeklyRoutine,
  Workout,
  WorkoutExercise,
  WorkoutLog,
} from "@/lib/types";

type NoticeState = { type: "success" | "error" | "info"; message: string } | null;
type WorkoutModalState = { mode: "create" } | { mode: "edit"; workout: Workout } | null;
type ExerciseModalState =
  | { mode: "create" }
  | { mode: "edit"; item: WorkoutExercise }
  | null;
type LoadModalState = { item: WorkoutExercise } | null;
type MetricModalState = "weight" | "body_fat" | null;

const emptyData: AppData = {
  profile: null,
  workouts: [],
  exercises: [],
  workoutExercises: [],
  weeklyRoutine: [],
  workoutLogs: [],
  loadLogs: [],
  goals: [],
  dailyLogs: [],
  measurements: [],
};

const navItems: Array<{ view: AppView; label: string; shortLabel: string; icon: LucideIcon }> = [
  { view: "home", label: "Inicio", shortLabel: "Inicio", icon: Activity },
  { view: "calendar", label: "Calendario", shortLabel: "Agenda", icon: CalendarDays },
  { view: "workouts", label: "Treinos", shortLabel: "Treino", icon: Dumbbell },
  { view: "goals", label: "Metas", shortLabel: "Metas", icon: Target },
  { view: "profile", label: "Perfil", shortLabel: "Perfil", icon: UserRound },
];

const workoutIconOptions = [
  { value: "dumbbell", label: "Geral", icon: Dumbbell },
  { value: "flame", label: "Forca", icon: Flame },
  { value: "heart", label: "Cardio", icon: HeartPulse },
  { value: "scale", label: "Fisico", icon: Scale },
] as const;

export function FitTrackApp() {
  const [serverConfigured, setServerConfigured] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [data, setData] = useState<AppData>(emptyData);
  const [view, setView] = useState<AppView>("home");
  const [notice, setNotice] = useState<NoticeState>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [selectedWorkoutForDetail, setSelectedWorkoutForDetail] = useState("");
  const [calendarDate, setCalendarDate] = useState(() => new Date());
  const [calendarEditDate, setCalendarEditDate] = useState<string | null>(null);
  const [markModalOpen, setMarkModalOpen] = useState(false);
  const [selectedWorkoutId, setSelectedWorkoutId] = useState("");
  const [workoutModal, setWorkoutModal] = useState<WorkoutModalState>(null);
  const [exerciseModal, setExerciseModal] = useState<ExerciseModalState>(null);
  const [loadModal, setLoadModal] = useState<LoadModalState>(null);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [metricModal, setMetricModal] = useState<MetricModalState>(null);

  const today = localDateKey();

  const loadData = useCallback(async () => {
    setDataLoading(true);
    try {
      const appData = await fetchAppData();
      const firstWorkout = appData.workouts[0]?.id ?? "";
        setSelectedWorkoutForDetail((current) =>
          appData.workouts.some((workout) => workout.id === current) ? current : firstWorkout,
        );
      setSelectedWorkoutId((current) => (appData.workouts.some((workout) => workout.id === current) ? current : firstWorkout));

      setData(appData);
    } catch (error) {
      setNotice({
        type: "error",
        message: error instanceof Error ? translateSupabaseError(error.message) : "Nao foi possivel carregar seus dados.",
      });
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    getAuthSession()
      .then((session) => {
        if (!mounted) {
          return;
        }
        setServerConfigured(session.configured);
        setUser(session.user);
      })
      .catch((error) => {
        if (!mounted) {
          return;
        }
        setNotice({
          type: "error",
          message: error instanceof Error ? translateSupabaseError(error.message) : "Nao foi possivel validar sua sessao.",
        });
      })
      .finally(() => {
        if (mounted) {
          setAuthLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (user) {
      void loadData();
    } else {
      setData(emptyData);
    }
  }, [loadData, user]);

  useEffect(() => {
    const saved = window.localStorage.getItem("fittracker-theme");
    setDarkMode(saved === "dark");
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    window.localStorage.setItem("fittracker-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  const weekRange = useMemo(() => getWeekRange(), []);
  const weeklyCount = data.workoutLogs.filter((log) => log.date >= weekRange.start && log.date <= weekRange.end).length;
  const todayLog = data.workoutLogs.find((log) => log.date === today);
  const todayRoutine = data.weeklyRoutine.find((routine) => routine.day_of_week === new Date().getDay() && routine.active);
  const plannedWorkout = data.workouts.find((workout) => workout.id === todayRoutine?.workout_id) ?? data.workouts[0] ?? null;
  const nextWorkout = getNextWorkout(data.workouts, data.weeklyRoutine);
  const selectedWorkout = data.workouts.find((workout) => workout.id === selectedWorkoutForDetail) ?? data.workouts[0] ?? null;
  const selectedWorkoutExercises = selectedWorkout
    ? data.workoutExercises.filter((item) => item.workout_id === selectedWorkout.id)
    : [];
  const todayDailyLog = data.dailyLogs.find((log) => log.date === today);
  const onboardingOpen = Boolean(user && data.profile && !data.profile.onboarding_completed);

  async function refresh() {
    if (user) {
      await loadData();
    }
  }

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    const form = new FormData(event.currentTarget);
    const email = textOrNull(form.get("email"));
    const password = textOrNull(form.get("password"));

    if (!email || !password) {
      setNotice({ type: "error", message: "Informe e-mail e senha." });
      return;
    }

    setSubmitting("auth");
    try {
      if (authMode === "login") {
        const result = await signIn(email, password);
        setPendingConfirmationEmail(null);
        setUser(result.user);
        setNotice({ type: "success", message: "Login realizado." });
      } else {
        const result = await signUp(email, password);
        setUser(result.user);

        if (result.user) {
          setPendingConfirmationEmail(null);
          setNotice({ type: "success", message: "Conta criada e login realizado." });
        } else {
          setPendingConfirmationEmail(email);
          setAuthMode("login");
          setNotice({
            type: "info",
            message:
              "Cadastro recebido. Confirme o e-mail antes de entrar, ou desative a confirmacao no Supabase para login imediato.",
          });
        }
      }
    } catch (error) {
      setNotice({
        type: "error",
        message: error instanceof Error ? translateSupabaseError(error.message) : "Nao foi possivel autenticar.",
      });
    } finally {
      setSubmitting(null);
    }
  }

  async function handleResendConfirmation() {
    if (!pendingConfirmationEmail || submitting) {
      return;
    }

    setSubmitting("resend-confirmation");
    try {
      await resendConfirmation(pendingConfirmationEmail);
      setNotice({ type: "success", message: "E-mail de confirmacao reenviado." });
    } catch (error) {
      setNotice({
        type: "error",
        message: error instanceof Error ? translateSupabaseError(error.message) : "Nao foi possivel reenviar a confirmacao.",
      });
    } finally {
      setSubmitting(null);
    }
  }

  async function signOut() {
    await signOutRequest();
    setUser(null);
    setView("home");
  }

  async function completeOnboarding(useDefaultPlan: boolean) {
    if (!user || submitting) {
      return;
    }

    setSubmitting("onboarding");
    try {
      await requestAppAction("completeOnboarding", { useDefaultPlan });
      setNotice({ type: "success", message: "Configuracao inicial salva." });
      await refresh();
    } catch (error) {
      setNotice({
        type: "error",
        message: error instanceof Error ? translateSupabaseError(error.message) : "Nao foi possivel concluir o primeiro acesso.",
      });
    } finally {
      setSubmitting(null);
    }
  }

  async function saveWorkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || submitting) {
      return;
    }

    const form = new FormData(event.currentTarget);
    const workoutId = textOrNull(form.get("workout_id"));
    const dayValue = textOrNull(form.get("day_of_week"));
    const name = textOrNull(form.get("name"));
    const iconKey = textOrNull(form.get("icon_key")) ?? "dumbbell";

    if (!name) {
      setNotice({ type: "error", message: "Informe o nome do treino." });
      return;
    }

    setSubmitting("workout");
    try {
      const result = await requestAppAction("saveWorkout", {
        workoutId,
        dayOfWeek: dayValue === null ? null : Number(dayValue),
        name,
        iconKey,
        active: workoutId ? form.getAll("active").includes("on") : true,
      });
      const savedWorkoutId =
        typeof result.result === "object" && result.result !== null && "workoutId" in result.result
          ? String(result.result.workoutId)
          : workoutId ?? "";

      setWorkoutModal(null);
      setSelectedWorkoutForDetail(savedWorkoutId);
      setNotice({ type: "success", message: workoutId ? "Treino atualizado." : "Treino criado." });
      await refresh();
    } catch (error) {
      setNotice({
        type: "error",
        message: error instanceof Error ? translateSupabaseError(error.message) : "Erro ao salvar treino.",
      });
    } finally {
      setSubmitting(null);
    }
  }

  async function deleteWorkout(workoutId: string) {
    if (submitting) {
      return;
    }

    setSubmitting("delete-workout");
    try {
      await requestAppAction("deleteWorkout", { workoutId });
      setSelectedWorkoutForDetail("");
      setNotice({ type: "success", message: "Treino removido." });
      await refresh();
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? translateSupabaseError(error.message) : "Erro ao remover treino." });
    } finally {
      setSubmitting(null);
    }
  }

  async function saveExercise(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !selectedWorkout || !exerciseModal || submitting) {
      return;
    }

    const form = new FormData(event.currentTarget);
    const name = textOrNull(form.get("exercise_name"));
    const muscle = textOrNull(form.get("muscle"));
    const sets = integerOrNull(form.get("sets"));
    const reps = textOrNull(form.get("reps"));
    const referenceLoad = numberOrNull(form.get("reference_load"));

    if (!name || !muscle) {
      setNotice({ type: "error", message: "Informe nome e musculo." });
      return;
    }

    setSubmitting("exercise");
    try {
      await requestAppAction("saveExercise", {
        mode: exerciseModal.mode,
        workoutId: selectedWorkout.id,
        workoutExerciseId: exerciseModal.mode === "edit" ? exerciseModal.item.id : null,
        exerciseId: exerciseModal.mode === "edit" ? exerciseModal.item.exercise_id : null,
        exerciseName: name,
        muscle,
        sets,
        reps,
        referenceLoad,
      });

      setExerciseModal(null);
      setNotice({ type: "success", message: exerciseModal.mode === "edit" ? "Exercicio atualizado." : "Exercicio adicionado." });
      await refresh();
    } catch (error) {
      setNotice({
        type: "error",
        message: error instanceof Error ? translateSupabaseError(error.message) : "Erro ao salvar exercicio.",
      });
    } finally {
      setSubmitting(null);
    }
  }

  async function removeWorkoutExercise(itemId: string) {
    if (submitting) {
      return;
    }

    setSubmitting("remove-exercise");
    try {
      await requestAppAction("removeWorkoutExercise", { workoutExerciseId: itemId });
      setNotice({ type: "success", message: "Exercicio removido." });
      await refresh();
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? translateSupabaseError(error.message) : "Erro ao remover exercicio." });
    } finally {
      setSubmitting(null);
    }
  }

  async function saveLoadLog(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !loadModal || submitting) {
      return;
    }

    const form = new FormData(event.currentTarget);
    const load = numberOrNull(form.get("load"));

    if (load === null) {
      setNotice({ type: "error", message: "Informe a carga usada." });
      return;
    }

    setSubmitting("load");
    try {
      await requestAppAction("saveLoadLog", {
        workoutExerciseId: loadModal.item.id,
        load,
      });

      setLoadModal(null);
      setNotice({ type: "success", message: "Carga atualizada." });
      await refresh();
    } catch (error) {
      setNotice({
        type: "error",
        message: error instanceof Error ? translateSupabaseError(error.message) : "Erro ao registrar carga.",
      });
    } finally {
      setSubmitting(null);
    }
  }

  async function markWorkout(date: string, workoutId: string, closeModal = true) {
    if (!user || !workoutId || submitting) {
      return;
    }

    setSubmitting("mark-workout");
    try {
      await requestAppAction("markWorkout", { date, workoutId });
      if (closeModal) {
        setMarkModalOpen(false);
        setCalendarEditDate(null);
      }
      setNotice({ type: "success", message: "Treino registrado." });
      await refresh();
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? translateSupabaseError(error.message) : "Erro ao registrar treino." });
    } finally {
      setSubmitting(null);
    }
  }

  async function deleteWorkoutLog(date: string) {
    if (!user || submitting) {
      return;
    }

    setSubmitting("delete-log");
    try {
      await requestAppAction("deleteWorkoutLog", { date });
      setCalendarEditDate(null);
      setNotice({ type: "success", message: "Registro removido." });
      await refresh();
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? translateSupabaseError(error.message) : "Erro ao remover registro." });
    } finally {
      setSubmitting(null);
    }
  }

  async function saveGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || submitting) {
      return;
    }

    const form = new FormData(event.currentTarget);
    const type = (textOrNull(form.get("type")) ?? "frequency") as GoalType;
    const option = goalTypeOptions.find((item) => item.value === type);
    const targetValue = numberOrNull(form.get("target_value"));

    if (targetValue === null) {
      setNotice({ type: "error", message: "Informe o valor alvo da meta." });
      return;
    }

    setSubmitting("goal");
    try {
      await requestAppAction("saveGoal", {
        type,
        title: textOrNull(form.get("title")) ?? option?.label ?? null,
        targetValue,
        unit: textOrNull(form.get("unit")) ?? option?.unit ?? null,
        period: textOrNull(form.get("period")) ?? "weekly",
      });

      setGoalModalOpen(false);
      setNotice({ type: "success", message: "Meta criada." });
      await refresh();
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? translateSupabaseError(error.message) : "Erro ao criar meta." });
    } finally {
      setSubmitting(null);
    }
  }

  async function deleteGoal(goalId: string) {
    if (submitting) {
      return;
    }

    setSubmitting("delete-goal");
    try {
      await requestAppAction("deleteGoal", { goalId });
      setNotice({ type: "success", message: "Meta removida." });
      await refresh();
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? translateSupabaseError(error.message) : "Erro ao remover meta." });
    } finally {
      setSubmitting(null);
    }
  }

  async function saveDailyLog(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || submitting) {
      return;
    }

    const form = new FormData(event.currentTarget);
    setSubmitting("daily");
    try {
      await requestAppAction("saveDailyLog", {
        waterMl: integerOrNull(form.get("water_ml")),
        cardioMinutes: integerOrNull(form.get("cardio_minutes")),
        calories: integerOrNull(form.get("calories")),
        checklistWater: form.get("checklist_water") === "on",
        checklistCardio: form.get("checklist_cardio") === "on",
        checklistCalories: form.get("checklist_calories") === "on",
      });

      setNotice({ type: "success", message: "Registro de hoje salvo." });
      await refresh();
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? translateSupabaseError(error.message) : "Erro ao salvar registro." });
    } finally {
      setSubmitting(null);
    }
  }

  async function saveBodyMetric(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !metricModal || submitting) {
      return;
    }

    const form = new FormData(event.currentTarget);
    const value = numberOrNull(form.get("value"));
    if (value === null) {
      setNotice({ type: "error", message: "Informe um valor valido." });
      return;
    }

    setSubmitting("metric");
    try {
      await requestAppAction("saveBodyMetric", { metric: metricModal, value });

      setMetricModal(null);
      setNotice({ type: "success", message: metricModal === "weight" ? "Peso atualizado." : "Gordura corporal atualizada." });
      await refresh();
    } catch (error) {
      setNotice({
        type: "error",
        message: error instanceof Error ? translateSupabaseError(error.message) : "Erro ao salvar medida.",
      });
    } finally {
      setSubmitting(null);
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || submitting) {
      return;
    }

    const form = new FormData(event.currentTarget);
    setSubmitting("profile");
    try {
      await requestAppAction("saveProfile", {
        name: textOrNull(form.get("name")),
        age: integerOrNull(form.get("age")),
        sex: textOrNull(form.get("sex")),
        heightCm: numberOrNull(form.get("height_cm")),
        currentWeightKg: numberOrNull(form.get("current_weight_kg")),
        bodyFatPercent: numberOrNull(form.get("body_fat_percent")),
      });

      setNotice({ type: "success", message: "Perfil salvo." });
      await refresh();
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? translateSupabaseError(error.message) : "Erro ao salvar perfil." });
    } finally {
      setSubmitting(null);
    }
  }

  if (!serverConfigured) {
    return <SupabaseSetupScreen />;
  }

  if (authLoading) {
    return (
      <ShellFrame darkMode={darkMode} onToggleTheme={() => setDarkMode((value) => !value)}>
        <CenteredState title="Carregando" description="Preparando o Fittracker." />
      </ShellFrame>
    );
  }

  if (!user) {
    return (
      <ShellFrame darkMode={darkMode} onToggleTheme={() => setDarkMode((value) => !value)}>
        <AuthScreen
          authMode={authMode}
          isSubmitting={submitting === "auth"}
          pendingConfirmationEmail={pendingConfirmationEmail}
          resendSubmitting={submitting === "resend-confirmation"}
          onModeChange={setAuthMode}
          onResendConfirmation={handleResendConfirmation}
          onSubmit={handleAuth}
        />
        {notice && <Notice notice={notice} onClose={() => setNotice(null)} />}
      </ShellFrame>
    );
  }

  return (
    <ShellFrame darkMode={darkMode} onToggleTheme={() => setDarkMode((value) => !value)}>
      <div className="mx-auto min-h-screen w-full max-w-7xl px-4 pb-24 pt-4 lg:px-6 lg:pb-8">
        <TopNav
          activeView={view}
          dataLoading={dataLoading}
          darkMode={darkMode}
          email={user.email ?? ""}
          onNavigate={setView}
          onSignOut={signOut}
          onToggleTheme={() => setDarkMode((value) => !value)}
        />

        <main className="mt-4">
          {notice && <Notice notice={notice} onClose={() => setNotice(null)} />}

          {onboardingOpen ? (
            <OnboardingPanel
              isSubmitting={submitting === "onboarding"}
              onCreateDefault={() => completeOnboarding(true)}
              onSkip={() => completeOnboarding(false)}
            />
          ) : (
            <>
              {view === "home" && (
                <HomeView
                  dailyLog={todayDailyLog}
                  isSubmitting={submitting === "daily"}
                  nextWorkout={nextWorkout}
                  plannedWorkout={plannedWorkout}
                  todayLog={todayLog}
                  weeklyCount={weeklyCount}
                  workoutsCount={data.workouts.length}
                  onNavigate={setView}
                  onOpenMark={() => {
                    setSelectedWorkoutId(plannedWorkout?.id ?? data.workouts[0]?.id ?? "");
                    setMarkModalOpen(true);
                  }}
                  onSaveDailyLog={saveDailyLog}
                />
              )}

              {view === "calendar" && (
                <CalendarView
                  calendarDate={calendarDate}
                  logs={data.workoutLogs}
                  onMonthChange={setCalendarDate}
                  onSelectDate={setCalendarEditDate}
                />
              )}

              {view === "workouts" && (
                <WorkoutsView
                  exercises={data.exercises}
                  loadLogs={data.loadLogs}
                  selectedWorkout={selectedWorkout}
                  selectedWorkoutExercises={selectedWorkoutExercises}
                  selectedWorkoutId={selectedWorkoutForDetail}
                  weeklyRoutine={data.weeklyRoutine}
                  workoutExercises={data.workoutExercises}
                  workouts={data.workouts}
                  onDeleteWorkout={deleteWorkout}
                  onOpenCreateExercise={() => setExerciseModal({ mode: "create" })}
                  onOpenCreateWorkout={() => setWorkoutModal({ mode: "create" })}
                  onOpenEditExercise={(item) => setExerciseModal({ mode: "edit", item })}
                  onOpenEditWorkout={(workout) => setWorkoutModal({ mode: "edit", workout })}
                  onOpenLoad={(item) => setLoadModal({ item })}
                  onRemoveWorkoutExercise={removeWorkoutExercise}
                  onSelectWorkout={setSelectedWorkoutForDetail}
                />
              )}

              {view === "goals" && (
                <GoalsView
                  dailyLog={todayDailyLog}
                  goals={data.goals}
                  loadLogs={data.loadLogs}
                  measurements={data.measurements}
                  workoutLogs={data.workoutLogs}
                  onDeleteGoal={deleteGoal}
                  onOpenGoalModal={() => setGoalModalOpen(true)}
                />
              )}

              {view === "profile" && (
                <ProfileView
                  data={data}
                  email={user.email ?? ""}
                  isSubmitting={submitting === "profile"}
                  onExportCsv={() => exportCsv(data)}
                  onExportJson={() => exportJson(data)}
                  onOpenMetric={setMetricModal}
                  onSaveProfile={saveProfile}
                />
              )}
            </>
          )}
        </main>

        <MobileNav activeView={view} onNavigate={setView} />
      </div>

      {markModalOpen && (
        <WorkoutPickerModal
          date={today}
          isSubmitting={submitting === "mark-workout"}
          selectedWorkoutId={selectedWorkoutId}
          title="Marcar treino de hoje"
          workouts={data.workouts}
          onChange={setSelectedWorkoutId}
          onClose={() => setMarkModalOpen(false)}
          onConfirm={() => markWorkout(today, selectedWorkoutId)}
        />
      )}

      {calendarEditDate && (
        <CalendarEditModal
          date={calendarEditDate}
          isSubmitting={submitting === "mark-workout" || submitting === "delete-log"}
          logs={data.workoutLogs}
          workouts={data.workouts}
          onClose={() => setCalendarEditDate(null)}
          onConfirm={(workoutId) => markWorkout(calendarEditDate, workoutId)}
          onDelete={() => deleteWorkoutLog(calendarEditDate)}
        />
      )}

      {workoutModal && (
        <WorkoutModal
          isSubmitting={submitting === "workout"}
          modal={workoutModal}
          weeklyRoutine={data.weeklyRoutine}
          onClose={() => setWorkoutModal(null)}
          onSubmit={saveWorkout}
        />
      )}

      {exerciseModal && (
        <ExerciseModal
          isSubmitting={submitting === "exercise"}
          modal={exerciseModal}
          onClose={() => setExerciseModal(null)}
          onSubmit={saveExercise}
        />
      )}

      {loadModal && (
        <LoadModal
          isSubmitting={submitting === "load"}
          modal={loadModal}
          onClose={() => setLoadModal(null)}
          onSubmit={saveLoadLog}
        />
      )}

      {goalModalOpen && (
        <GoalModal
          isSubmitting={submitting === "goal"}
          onClose={() => setGoalModalOpen(false)}
          onSubmit={saveGoal}
        />
      )}

      {metricModal && (
        <MetricModal
          isSubmitting={submitting === "metric"}
          metric={metricModal}
          profile={data.profile}
          onClose={() => setMetricModal(null)}
          onSubmit={saveBodyMetric}
        />
      )}
    </ShellFrame>
  );
}

function SupabaseSetupScreen() {
  return (
    <ShellFrame darkMode={false} onToggleTheme={() => undefined}>
      <main className="mx-auto flex min-h-screen w-full max-w-3xl items-center px-4 py-10">
        <section className="panel w-full p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="icon-surface">
              <Database size={22} />
            </div>
            <div>
              <p className="text-sm font-medium text-orange-600">Configuracao pendente</p>
              <h1 className="text-2xl font-semibold text-neutral-950 dark:text-neutral-50">Conecte o Supabase</h1>
            </div>
          </div>
          <p className="mb-4 text-sm leading-6 text-neutral-600 dark:text-neutral-300">
            O app precisa das variaveis de ambiente para conectar autenticacao e banco.
          </p>
          <div className="rounded-[8px] bg-neutral-950 p-4 font-mono text-xs text-neutral-50">
            <p>SUPABASE_URL=https://seu-projeto.supabase.co</p>
            <p>SUPABASE_ANON_KEY=sua-chave-anon-rotacionada</p>
          </div>
        </section>
      </main>
    </ShellFrame>
  );
}

function AuthScreen({
  authMode,
  isSubmitting,
  pendingConfirmationEmail,
  resendSubmitting,
  onModeChange,
  onResendConfirmation,
  onSubmit,
}: {
  authMode: "login" | "signup";
  isSubmitting: boolean;
  pendingConfirmationEmail: string | null;
  resendSubmitting: boolean;
  onModeChange: (mode: "login" | "signup") => void;
  onResendConfirmation: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl items-center justify-center px-4 py-10">
      <section className="grid w-full gap-6 lg:grid-cols-[1fr_400px]">
        <div className="flex flex-col justify-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-600 dark:text-orange-300">
            Fittracker
          </p>
          <h1 className="mt-3 max-w-2xl text-4xl font-semibold leading-tight text-neutral-950 dark:text-neutral-50 md:text-6xl">
            Treinos, metas e evolucao em um painel simples.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-neutral-600 dark:text-neutral-300">
            Feito para registrar a rotina da academia sem planilhas, com foco no que voce realmente usa no dia a dia.
          </p>
        </div>

        <div className="panel p-5">
          <div className="grid grid-cols-2 rounded-[8px] bg-amber-50 p-1 dark:bg-neutral-950">
            <button
              className={clsx("segmented-button", authMode === "login" && "segmented-button-active")}
              onClick={() => onModeChange("login")}
              type="button"
            >
              Entrar
            </button>
            <button
              className={clsx("segmented-button", authMode === "signup" && "segmented-button-active")}
              onClick={() => onModeChange("signup")}
              type="button"
            >
              Criar conta
            </button>
          </div>

          <form className="mt-5 space-y-4" onSubmit={onSubmit}>
            <Field label="E-mail" name="email" placeholder="voce@email.com" type="email" maxLength={254} autoComplete="email" required />
            <Field
              label="Senha"
              name="password"
              placeholder="minimo 6 caracteres"
              type="password"
              minLength={6}
              maxLength={128}
              autoComplete={authMode === "login" ? "current-password" : "new-password"}
              required
            />
            <button className="btn-primary min-h-11 w-full" disabled={isSubmitting} type="submit">
              {isSubmitting ? "Aguarde..." : authMode === "login" ? "Entrar" : "Criar conta"}
            </button>
          </form>

          <p className="mt-4 text-center text-xs leading-5 text-neutral-500">
            {authMode === "signup"
              ? "Se a confirmacao de e-mail estiver ativa no Supabase, o login so libera depois da confirmacao."
              : "Use o mesmo e-mail confirmado no Supabase para entrar."}
          </p>

          {pendingConfirmationEmail && (
            <div className="mt-4 rounded-[8px] border border-orange-200 bg-orange-50 p-3 text-sm text-orange-900 dark:border-orange-900 dark:bg-orange-950 dark:text-orange-100">
              <p className="font-medium">Confirme o cadastro para entrar</p>
              <p className="mt-1 text-xs leading-5">
                Enviamos a confirmacao para {pendingConfirmationEmail}. Depois de confirmar, volte aqui e faca login.
              </p>
              <button className="btn-secondary mt-3 w-full" disabled={resendSubmitting} onClick={onResendConfirmation} type="button">
                {resendSubmitting ? "Reenviando..." : "Reenviar confirmacao"}
              </button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function OnboardingPanel({
  isSubmitting,
  onCreateDefault,
  onSkip,
}: {
  isSubmitting: boolean;
  onCreateDefault: () => void;
  onSkip: () => void;
}) {
  return (
    <section className="panel p-6">
      <p className="text-sm font-medium text-orange-600 dark:text-orange-300">Primeiro acesso</p>
      <h2 className="mt-1 text-2xl font-semibold text-neutral-950 dark:text-neutral-50">Voce ja tem um treino pronto?</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600 dark:text-neutral-300">
        Se ainda nao tiver, o app cria um ABCD classico editavel. Ele e apenas um ponto de partida.
      </p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <button className="btn-primary" disabled={isSubmitting} onClick={onCreateDefault} type="button">
          Criar ABCD padrao
        </button>
        <button className="btn-secondary" disabled={isSubmitting} onClick={onSkip} type="button">
          Vou cadastrar manualmente
        </button>
      </div>
    </section>
  );
}

function HomeView({
  dailyLog,
  isSubmitting,
  nextWorkout,
  plannedWorkout,
  todayLog,
  weeklyCount,
  workoutsCount,
  onNavigate,
  onOpenMark,
  onSaveDailyLog,
}: {
  dailyLog: DailyLog | undefined;
  isSubmitting: boolean;
  nextWorkout: Workout | null;
  plannedWorkout: Workout | null;
  todayLog: WorkoutLog | undefined;
  weeklyCount: number;
  workoutsCount: number;
  onNavigate: (view: AppView) => void;
  onOpenMark: () => void;
  onSaveDailyLog: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="space-y-4">
      <section className="panel overflow-hidden">
        <div className="grid gap-5 p-5 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="text-sm font-medium text-orange-600 dark:text-orange-300">Treino do dia</p>
            <h2 className="mt-1 text-3xl font-semibold text-neutral-950 dark:text-neutral-50">
              {plannedWorkout?.name ?? "Nenhum treino planejado"}
            </h2>
            <p className="mt-2 text-sm text-neutral-500">
              {todayLog
                ? `Hoje ja foi registrado: ${todayLog.workouts?.name ?? "treino"}`
                : plannedWorkout
                  ? "Confirme o treino realizado ou escolha outro."
                  : "Crie um treino para comecar."}
            </p>
          </div>
          <button className="btn-primary min-h-12" disabled={workoutsCount === 0} onClick={onOpenMark} type="button">
            <Check size={18} />
            Marcar treino
          </button>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        <MetricCard label="Semana" value={`${weeklyCount} treinos`} helper="Frequencia atual" />
        <MetricCard label="Proximo treino" value={nextWorkout?.name ?? "A definir"} helper="Baseado na rotina" />
        <MetricCard label="Treinos" value={String(workoutsCount)} helper="Cadastrados" />
      </section>

      <DailyCheckIn dailyLog={dailyLog} isSubmitting={isSubmitting} onSubmit={onSaveDailyLog} />

      <section className="grid gap-3 md:grid-cols-3">
        <QuickAction icon={Dumbbell} label="Organizar treinos" onClick={() => onNavigate("workouts")} />
        <QuickAction icon={Target} label="Ver metas" onClick={() => onNavigate("goals")} />
        <QuickAction icon={CalendarDays} label="Abrir calendario" onClick={() => onNavigate("calendar")} />
      </section>
    </div>
  );
}

function DailyCheckIn({
  dailyLog,
  isSubmitting,
  onSubmit,
}: {
  dailyLog: DailyLog | undefined;
  isSubmitting: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form className="panel p-4" key={dailyLog?.id ?? "daily"} onSubmit={onSubmit}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-neutral-950 dark:text-neutral-50">Registro de hoje</h2>
          <p className="text-sm text-neutral-500">Agua, cardio e calorias alimentam suas metas.</p>
        </div>
        <button className="btn-primary" disabled={isSubmitting} type="submit">
          <Save size={16} />
          Salvar
        </button>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <DailyInput
          icon={Activity}
          label="Agua"
          name="water_ml"
          suffix="ml"
          defaultValue={dailyLog?.water_ml ?? ""}
          checkedName="checklist_water"
          defaultChecked={dailyLog?.checklist_water ?? false}
        />
        <DailyInput
          icon={Timer}
          label="Cardio"
          name="cardio_minutes"
          suffix="min"
          defaultValue={dailyLog?.cardio_minutes ?? ""}
          checkedName="checklist_cardio"
          defaultChecked={dailyLog?.checklist_cardio ?? false}
        />
        <DailyInput
          icon={Utensils}
          label="Calorias"
          name="calories"
          suffix="kcal"
          defaultValue={dailyLog?.calories ?? ""}
          checkedName="checklist_calories"
          defaultChecked={dailyLog?.checklist_calories ?? false}
        />
      </div>
    </form>
  );
}

function DailyInput({
  checkedName,
  defaultChecked,
  defaultValue,
  icon: Icon,
  label,
  name,
  suffix,
}: {
  checkedName: string;
  defaultChecked: boolean;
  defaultValue: number | "";
  icon: LucideIcon;
  label: string;
  name: string;
  suffix: string;
}) {
  return (
    <div className="rounded-[8px] border border-orange-100 bg-amber-50/60 p-3 dark:border-neutral-800 dark:bg-neutral-950">
      <div className="mb-3 flex items-center gap-2">
        <span className="icon-surface h-9 w-9">
          <Icon size={17} />
        </span>
        <span className="font-medium text-neutral-900 dark:text-neutral-100">{label}</span>
      </div>
      <div className="flex items-center gap-2">
        <input className="field" defaultValue={defaultValue} name={name} type="number" min={0} max={name === "cardio_minutes" ? 1440 : 20000} />
        <span className="w-10 text-sm text-neutral-500">{suffix}</span>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-300">
        <input defaultChecked={defaultChecked} name={checkedName} type="checkbox" />
        Meta cumprida
      </label>
    </div>
  );
}

function CalendarView({
  calendarDate,
  logs,
  onMonthChange,
  onSelectDate,
}: {
  calendarDate: Date;
  logs: WorkoutLog[];
  onMonthChange: (date: Date) => void;
  onSelectDate: (date: string) => void;
}) {
  const cells = buildCalendarCells(calendarDate);
  const logsByDate = new Map(logs.map((log) => [log.date, log]));

  function changeMonth(direction: number) {
    const next = new Date(calendarDate);
    next.setMonth(calendarDate.getMonth() + direction);
    onMonthChange(next);
  }

  return (
    <section className="panel p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <button className="icon-btn" onClick={() => changeMonth(-1)} type="button" aria-label="Mes anterior" title="Mes anterior">
          <ChevronLeft size={18} />
        </button>
        <h2 className="text-lg font-semibold capitalize text-neutral-950 dark:text-neutral-50">
          {formatMonthPtBr(calendarDate)}
        </h2>
        <button className="icon-btn" onClick={() => changeMonth(1)} type="button" aria-label="Proximo mes" title="Proximo mes">
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-neutral-500">
        {shortDayNames.map((day) => (
          <div key={day}>{day}</div>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-2">
        {cells.map((cell) => {
          const log = logsByDate.get(cell.key);
          return (
            <button
              className={clsx(
                "min-h-20 rounded-[8px] border p-2 text-left transition md:min-h-24",
                cell.isCurrentMonth
                  ? "border-orange-100 bg-amber-50/50 hover:border-orange-300 dark:border-neutral-800 dark:bg-neutral-950"
                  : "border-neutral-100 bg-neutral-50 text-neutral-400 dark:border-neutral-800 dark:bg-neutral-950/40",
                log && "border-orange-300 bg-orange-50 dark:border-orange-500/50 dark:bg-orange-950/20",
              )}
              key={cell.key}
              onClick={() => onSelectDate(cell.key)}
              type="button"
            >
              <span className="text-sm font-semibold">{cell.day}</span>
              {log && (
                <span className="mt-2 block rounded-[8px] bg-white px-2 py-1 text-[11px] font-medium text-orange-700 shadow-sm dark:bg-neutral-900 dark:text-orange-300">
                  {log.workouts?.name ?? "Treino"}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function WorkoutsView({
  exercises,
  loadLogs,
  selectedWorkout,
  selectedWorkoutExercises,
  selectedWorkoutId,
  weeklyRoutine,
  workoutExercises,
  workouts,
  onDeleteWorkout,
  onOpenCreateExercise,
  onOpenCreateWorkout,
  onOpenEditExercise,
  onOpenEditWorkout,
  onOpenLoad,
  onRemoveWorkoutExercise,
  onSelectWorkout,
}: {
  exercises: Exercise[];
  loadLogs: ExerciseLoadLog[];
  selectedWorkout: Workout | null;
  selectedWorkoutExercises: WorkoutExercise[];
  selectedWorkoutId: string;
  weeklyRoutine: WeeklyRoutine[];
  workoutExercises: WorkoutExercise[];
  workouts: Workout[];
  onDeleteWorkout: (id: string) => void;
  onOpenCreateExercise: () => void;
  onOpenCreateWorkout: () => void;
  onOpenEditExercise: (item: WorkoutExercise) => void;
  onOpenEditWorkout: (workout: Workout) => void;
  onOpenLoad: (item: WorkoutExercise) => void;
  onRemoveWorkoutExercise: (id: string) => void;
  onSelectWorkout: (id: string) => void;
}) {
  return (
    <div className="space-y-4">
      <section className="panel p-4">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-semibold text-neutral-950 dark:text-neutral-50">Treinos</h2>
            <p className="text-sm text-neutral-500">Crie, organize e acompanhe seus exercicios.</p>
          </div>
          <button className="btn-primary" onClick={onOpenCreateWorkout} type="button">
            <Plus size={16} />
            Novo treino
          </button>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {workouts.map((workout) => {
            const exerciseCount = workoutExercises.filter((item) => item.workout_id === workout.id).length;
            const scheduledDay = weeklyRoutine.find((routine) => routine.workout_id === workout.id)?.day_of_week;
            return (
              <WorkoutCard
                exerciseCount={exerciseCount}
                isSelected={selectedWorkoutId === workout.id}
                key={workout.id}
                scheduledDay={scheduledDay}
                workout={workout}
                onDelete={() => onDeleteWorkout(workout.id)}
                onEdit={() => onOpenEditWorkout(workout)}
                onSelect={() => onSelectWorkout(workout.id)}
              />
            );
          })}
          {workouts.length === 0 && (
            <button className="rounded-[8px] border border-dashed border-orange-200 p-6 text-left text-sm text-neutral-500" onClick={onOpenCreateWorkout} type="button">
              Nenhum treino cadastrado. Clique para criar o primeiro.
            </button>
          )}
        </div>
      </section>

      <section className="panel p-4">
        {selectedWorkout ? (
          <>
            <div className="mb-4 flex flex-col justify-between gap-3 border-b border-orange-100 pb-4 dark:border-neutral-800 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <WorkoutIcon workout={selectedWorkout} className="h-12 w-12" />
                <div>
                  <p className="text-sm font-medium text-orange-600 dark:text-orange-300">Treino selecionado</p>
                  <h2 className="text-2xl font-semibold text-neutral-950 dark:text-neutral-50">{selectedWorkout.name}</h2>
                </div>
              </div>
              <button className="btn-primary" onClick={onOpenCreateExercise} type="button">
                <Plus size={16} />
                Adicionar exercicio
              </button>
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              {selectedWorkoutExercises.map((item) => {
                const exercise = item.exercises;
                const substitutions = exercise
                  ? exercises.filter((candidate) => candidate.muscle === exercise.muscle && candidate.id !== exercise.id).slice(0, 4)
                  : [];
                const history = loadLogs.filter((log) => log.exercise_id === exercise?.id).slice(0, 3);

                return (
                  <ExerciseCard
                    history={history}
                    item={item}
                    key={item.id}
                    substitutions={substitutions}
                    onEdit={() => onOpenEditExercise(item)}
                    onLoad={() => onOpenLoad(item)}
                    onRemove={() => onRemoveWorkoutExercise(item.id)}
                  />
                );
              })}
              {selectedWorkoutExercises.length === 0 && (
                <CenteredState title="Sem exercicios" description="Adicione o primeiro exercicio deste treino." />
              )}
            </div>
          </>
        ) : (
          <CenteredState title="Nenhum treino selecionado" description="Crie ou selecione um treino para editar." />
        )}
      </section>
    </div>
  );
}

function WorkoutCard({
  exerciseCount,
  isSelected,
  scheduledDay,
  workout,
  onDelete,
  onEdit,
  onSelect,
}: {
  exerciseCount: number;
  isSelected: boolean;
  scheduledDay: number | undefined;
  workout: Workout;
  onDelete: () => void;
  onEdit: () => void;
  onSelect: () => void;
}) {
  return (
    <article
      className={clsx(
        "rounded-[8px] border p-3 transition",
        isSelected
          ? "border-orange-300 bg-orange-50 dark:border-orange-500/70 dark:bg-orange-950/20"
          : "border-orange-100 bg-white hover:border-orange-200 dark:border-neutral-800 dark:bg-neutral-900",
      )}
    >
      <button className="flex w-full items-start gap-3 text-left" onClick={onSelect} type="button">
        <WorkoutIcon workout={workout} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-neutral-950 dark:text-neutral-50">{workout.name}</span>
          <span className="mt-1 block text-xs text-neutral-500">
            {scheduledDay === undefined ? "Sem dia fixo" : dayNames[scheduledDay]} · {exerciseCount} exercicios
          </span>
        </span>
      </button>
      <div className="mt-3 flex justify-end gap-2">
        <button className="icon-btn h-9 w-9" onClick={onEdit} type="button" aria-label="Editar treino" title="Editar treino">
          <Pencil size={15} />
        </button>
        <button className="icon-btn h-9 w-9 text-red-600" onClick={onDelete} type="button" aria-label="Excluir treino" title="Excluir treino">
          <Trash2 size={15} />
        </button>
      </div>
    </article>
  );
}

function ExerciseCard({
  history,
  item,
  substitutions,
  onEdit,
  onLoad,
  onRemove,
}: {
  history: ExerciseLoadLog[];
  item: WorkoutExercise;
  substitutions: Exercise[];
  onEdit: () => void;
  onLoad: () => void;
  onRemove: () => void;
}) {
  const exercise = item.exercises;

  return (
    <article className="rounded-[8px] border border-orange-100 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-neutral-950 dark:text-neutral-50">{exercise?.name ?? "Exercicio"}</h3>
          <p className="mt-1 text-sm text-neutral-500">
            {exercise?.muscle ?? "Musculo"} · {item.sets ?? "-"} series · {item.reps ?? "-"} reps ·{" "}
            {item.reference_load ? `${item.reference_load} kg` : "sem carga"}
          </p>
        </div>
        <div className="flex gap-2">
          <button className="icon-btn h-9 w-9" onClick={onEdit} type="button" aria-label="Editar exercicio" title="Editar exercicio">
            <Pencil size={15} />
          </button>
          <button className="icon-btn h-9 w-9 text-red-600" onClick={onRemove} type="button" aria-label="Remover exercicio" title="Remover exercicio">
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn-secondary min-h-10" onClick={onLoad} type="button">
          <Gauge size={16} />
          Atualizar carga
        </button>
      </div>

      {substitutions.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Substituicoes</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {substitutions.map((substitution) => (
              <span className="rounded-[8px] bg-orange-50 px-2 py-1 text-xs font-medium text-orange-700 dark:bg-orange-950 dark:text-orange-300" key={substitution.id}>
                {substitution.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {history.length > 0 && (
        <p className="mt-4 text-sm text-neutral-600 dark:text-neutral-300">
          <span className="font-medium">Historico: </span>
          {history.map((log) => `${formatDatePtBr(log.date)}: ${log.load} kg`).join(" · ")}
        </p>
      )}
    </article>
  );
}

function GoalsView({
  dailyLog,
  goals,
  loadLogs,
  measurements,
  workoutLogs,
  onDeleteGoal,
  onOpenGoalModal,
}: {
  dailyLog: DailyLog | undefined;
  goals: Goal[];
  loadLogs: ExerciseLoadLog[];
  measurements: BodyMeasurement[];
  workoutLogs: WorkoutLog[];
  onDeleteGoal: (id: string) => void;
  onOpenGoalModal: () => void;
}) {
  return (
    <div className="space-y-4">
      <section className="panel p-4">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-semibold text-neutral-950 dark:text-neutral-50">Metas</h2>
            <p className="text-sm text-neutral-500">Acompanhe apenas o que fizer sentido para voce.</p>
          </div>
          <button className="btn-primary" onClick={onOpenGoalModal} type="button">
            <Plus size={16} />
            Nova meta
          </button>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {goals.map((goal) => (
            <GoalCard
              dailyLog={dailyLog}
              goal={goal}
              key={goal.id}
              measurements={measurements}
              workoutLogs={workoutLogs}
              onDelete={() => onDeleteGoal(goal.id)}
            />
          ))}
          {goals.length === 0 && <CenteredState title="Sem metas" description="Crie uma meta para acompanhar seu progresso." />}
        </div>
      </section>

      <ChartsPanel measurements={measurements} workoutLogs={workoutLogs} loadLogs={loadLogs} />
    </div>
  );
}

function GoalCard({
  dailyLog,
  goal,
  measurements,
  workoutLogs,
  onDelete,
}: {
  dailyLog: DailyLog | undefined;
  goal: Goal;
  measurements: BodyMeasurement[];
  workoutLogs: WorkoutLog[];
  onDelete: () => void;
}) {
  return (
    <article className="rounded-[8px] border border-orange-100 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 gap-3">
          <span className="icon-surface">
            <GoalTypeIcon type={goal.type} />
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-semibold text-neutral-950 dark:text-neutral-50">{goal.title}</h3>
            <p className="text-sm text-neutral-500">
              {goal.target_value} {goal.unit} · {periodLabel(goal.period)}
            </p>
          </div>
        </div>
        <button className="icon-btn h-9 w-9 text-red-600" onClick={onDelete} type="button" aria-label="Remover meta" title="Remover meta">
          <Trash2 size={15} />
        </button>
      </div>
      <ProgressBar value={goalProgress(goal, dailyLog, workoutLogs, measurements)} />
    </article>
  );
}

function ProfileView({
  data,
  email,
  isSubmitting,
  onExportCsv,
  onExportJson,
  onOpenMetric,
  onSaveProfile,
}: {
  data: AppData;
  email: string;
  isSubmitting: boolean;
  onExportCsv: () => void;
  onExportJson: () => void;
  onOpenMetric: (metric: MetricModalState) => void;
  onSaveProfile: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const profile = data.profile;
  const bmi = calculateBmi(profile?.current_weight_kg ?? null, profile?.height_cm ?? null);
  const bodyFatLevel = classifyBodyFat(profile?.body_fat_percent ?? null, profile?.sex ?? null);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <form className="panel p-4" onSubmit={onSaveProfile}>
        <h2 className="text-xl font-semibold text-neutral-950 dark:text-neutral-50">Perfil</h2>
        <p className="mt-1 text-sm text-neutral-500">{email}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Nome" name="name" defaultValue={profile?.name ?? ""} maxLength={80} />
          <Field label="Idade" name="age" type="number" min={1} max={120} defaultValue={profile?.age ?? ""} />
          <label className="block">
            <span className="field-label">Sexo</span>
            <select className="field mt-1" name="sex" defaultValue={profile?.sex ?? ""}>
              <option value="">Prefiro nao informar</option>
              <option value="masculino">Masculino</option>
              <option value="feminino">Feminino</option>
              <option value="outro">Outro</option>
            </select>
          </label>
          <Field label="Altura (cm)" name="height_cm" type="number" min={50} max={260} defaultValue={profile?.height_cm ?? ""} />
          <Field
            label="Peso atual (kg)"
            name="current_weight_kg"
            type="number"
            min={20}
            max={500}
            step="0.1"
            defaultValue={profile?.current_weight_kg ?? ""}
          />
          <Field
            label="Gordura (%)"
            name="body_fat_percent"
            type="number"
            min={0}
            max={80}
            step="0.1"
            defaultValue={profile?.body_fat_percent ?? ""}
          />
        </div>
        <button className="btn-primary mt-4" disabled={isSubmitting} type="submit">
          <Save size={16} />
          Salvar perfil
        </button>
      </form>

      <section className="space-y-4">
        <div className="panel p-4">
          <p className="text-sm font-medium text-neutral-500">IMC</p>
          <p className="mt-2 text-3xl font-semibold text-neutral-950 dark:text-neutral-50">{bmi ? String(bmi) : "A definir"}</p>
          <p className="mt-1 text-sm text-neutral-500">{bmi ? classifyBmi(bmi) : "Preencha peso e altura."}</p>
          <div className="mt-4 rounded-[8px] bg-amber-50 p-3 text-sm text-neutral-600 dark:bg-neutral-950 dark:text-neutral-300">
            <span className="font-medium">Gordura corporal: </span>
            {bodyFatLevel}
          </div>
        </div>

        <div className="panel p-4">
          <h2 className="text-lg font-semibold text-neutral-950 dark:text-neutral-50">Atualizar medidas</h2>
          <div className="mt-4 grid gap-2">
            <button className="btn-secondary" onClick={() => onOpenMetric("weight")} type="button">
              <Weight size={16} />
              Atualizar peso
            </button>
            <button className="btn-secondary" onClick={() => onOpenMetric("body_fat")} type="button">
              <Percent size={16} />
              Atualizar gordura
            </button>
          </div>
        </div>

        <div className="panel p-4">
          <h2 className="text-lg font-semibold text-neutral-950 dark:text-neutral-50">Exportar dados</h2>
          <p className="mt-1 text-sm text-neutral-500">Baixe uma copia em CSV ou JSON.</p>
          <div className="mt-4 grid gap-2">
            <button className="btn-secondary" onClick={onExportCsv} type="button">
              <Download size={16} />
              Exportar CSV
            </button>
            <button className="btn-secondary" onClick={onExportJson} type="button">
              <Download size={16} />
              Exportar JSON
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function ChartsPanel({
  measurements,
  workoutLogs,
  loadLogs,
}: {
  measurements: BodyMeasurement[];
  workoutLogs: WorkoutLog[];
  loadLogs: ExerciseLoadLog[];
}) {
  const frequencyData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const log of workoutLogs) {
      const month = log.date.slice(0, 7);
      counts.set(month, (counts.get(month) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, value]) => ({ date, value }));
  }, [workoutLogs]);

  const latestExerciseName = loadLogs[0]?.exercises?.name;
  const loadData = loadLogs
    .filter((log) => log.exercises?.name === latestExerciseName)
    .slice(0, 8)
    .reverse()
    .map((log) => ({ date: log.date.slice(5), value: log.load }));

  return (
    <section className="grid gap-4 xl:grid-cols-3">
      <ChartCard
        title="Peso"
        data={measurements.map((item) => ({ date: item.date.slice(5), value: item.weight_kg ?? 0 }))}
        emptyText="Atualize seu peso para ver evolucao."
      />
      <ChartCard title="Frequencia" data={frequencyData} emptyText="Marque treinos para ver frequencia." />
      <ChartCard
        title={latestExerciseName ? `Carga - ${latestExerciseName}` : "Carga"}
        data={loadData}
        emptyText="Atualize cargas para ver evolucao."
      />
    </section>
  );
}

function ChartCard({ title, data, emptyText }: { title: string; data: Array<{ date: string; value: number }>; emptyText: string }) {
  const usableData = data.filter((item) => Number.isFinite(item.value) && item.value > 0);

  return (
    <div className="panel p-4">
      <div className="mb-3 flex items-center gap-2">
        <LineChartIcon size={18} className="text-orange-600" />
        <h2 className="font-semibold text-neutral-950 dark:text-neutral-50">{title}</h2>
      </div>
      {usableData.length > 0 ? (
        <div className="h-56">
          <ResponsiveContainer height="100%" width="100%">
            <LineChart data={usableData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Line type="monotone" dataKey="value" stroke="#ea580c" strokeWidth={3} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="rounded-[8px] bg-neutral-50 p-4 text-sm text-neutral-500 dark:bg-neutral-950">{emptyText}</p>
      )}
    </div>
  );
}

function TopNav({
  activeView,
  dataLoading,
  darkMode,
  email,
  onNavigate,
  onSignOut,
  onToggleTheme,
}: {
  activeView: AppView;
  dataLoading: boolean;
  darkMode: boolean;
  email: string;
  onNavigate: (view: AppView) => void;
  onSignOut: () => void;
  onToggleTheme: () => void;
}) {
  return (
    <header className="panel sticky top-3 z-30 p-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xl font-semibold text-neutral-950 dark:text-neutral-50">Fittracker</p>
            <p className="max-w-[220px] truncate text-xs text-neutral-500">{dataLoading ? "Sincronizando..." : email}</p>
          </div>
          <div className="flex gap-2 lg:hidden">
            <IconButton label={darkMode ? "Usar tema claro" : "Usar modo escuro"} onClick={onToggleTheme}>
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </IconButton>
          </div>
        </div>

        <nav className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                className={clsx("top-nav-button", activeView === item.view && "top-nav-button-active")}
                key={item.view}
                onClick={() => onNavigate(item.view)}
                type="button"
              >
                <Icon size={17} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <IconButton label={darkMode ? "Usar tema claro" : "Usar modo escuro"} onClick={onToggleTheme}>
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </IconButton>
          <button className="btn-secondary" onClick={onSignOut} type="button">
            <LogOut size={16} />
            Sair
          </button>
        </div>
      </div>
    </header>
  );
}

function MobileNav({ activeView, onNavigate }: { activeView: AppView; onNavigate: (view: AppView) => void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-orange-100 bg-white/95 px-2 py-1.5 shadow-lg backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/95 lg:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              className={clsx(
                "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-[8px] text-[10px] font-medium leading-none",
                activeView === item.view
                  ? "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200"
                  : "text-neutral-500 dark:text-neutral-400",
              )}
              key={item.view}
              onClick={() => onNavigate(item.view)}
              type="button"
            >
              <Icon size={17} />
              {item.shortLabel}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function WorkoutModal({
  isSubmitting,
  modal,
  weeklyRoutine,
  onClose,
  onSubmit,
}: {
  isSubmitting: boolean;
  modal: Exclude<WorkoutModalState, null>;
  weeklyRoutine: WeeklyRoutine[];
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const workout = modal.mode === "edit" ? modal.workout : null;
  const scheduledDay = workout ? weeklyRoutine.find((routine) => routine.workout_id === workout.id)?.day_of_week : "";
  const iconKey = workout?.split_code && workoutIconOptions.some((item) => item.value === workout.split_code)
    ? workout.split_code
    : "dumbbell";

  return (
    <Modal onClose={onClose}>
      <h2 className="text-xl font-semibold text-neutral-950 dark:text-neutral-50">
        {modal.mode === "edit" ? "Editar treino" : "Novo treino"}
      </h2>
      <form className="mt-5 space-y-4" onSubmit={onSubmit}>
        <input name="workout_id" type="hidden" value={workout?.id ?? ""} readOnly />
        <Field label="Nome do treino" name="name" defaultValue={workout?.name ?? ""} placeholder="Costas e biceps" maxLength={80} required />
        <label className="block">
          <span className="field-label">Dia planejado</span>
          <select className="field mt-1" name="day_of_week" defaultValue={scheduledDay}>
            <option value="">Sem dia fixo</option>
            {dayNames.map((day, index) => (
              <option key={day} value={index}>
                {day}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="field-label">Icone</span>
          <select className="field mt-1" name="icon_key" defaultValue={iconKey}>
            {workoutIconOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        {modal.mode === "edit" && (
          <label className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-300">
            <input name="active" type="checkbox" defaultChecked={workout?.active ?? true} />
            Treino ativo
          </label>
        )}
        <button className="btn-primary w-full" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Salvando..." : "Salvar treino"}
        </button>
      </form>
    </Modal>
  );
}

function ExerciseModal({
  isSubmitting,
  modal,
  onClose,
  onSubmit,
}: {
  isSubmitting: boolean;
  modal: Exclude<ExerciseModalState, null>;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const item = modal.mode === "edit" ? modal.item : null;
  const exercise = item?.exercises;

  return (
    <Modal onClose={onClose}>
      <h2 className="text-xl font-semibold text-neutral-950 dark:text-neutral-50">
        {modal.mode === "edit" ? "Editar exercicio" : "Adicionar exercicio"}
      </h2>
      <form className="mt-5 space-y-4" onSubmit={onSubmit}>
        <Field label="Nome" name="exercise_name" defaultValue={exercise?.name ?? ""} placeholder="Supino reto" maxLength={120} required />
        <label className="block">
          <span className="field-label">Musculo</span>
          <select className="field mt-1" name="muscle" defaultValue={exercise?.muscle ?? ""} required>
            <option value="">Selecione</option>
            {muscleOptions.map((muscle) => (
              <option key={muscle} value={muscle}>
                {muscle}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Series" name="sets" type="number" min={1} max={30} defaultValue={item?.sets ?? ""} />
          <Field label="Reps" name="reps" defaultValue={item?.reps ?? ""} placeholder="8-12" maxLength={20} />
          <Field label="Carga" name="reference_load" type="number" min={0} max={1000} step="0.5" defaultValue={item?.reference_load ?? ""} />
        </div>
        <button className="btn-primary w-full" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Salvando..." : "Salvar exercicio"}
        </button>
      </form>
    </Modal>
  );
}

function LoadModal({
  isSubmitting,
  modal,
  onClose,
  onSubmit,
}: {
  isSubmitting: boolean;
  modal: Exclude<LoadModalState, null>;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const exercise = modal.item.exercises;

  return (
    <Modal onClose={onClose}>
      <h2 className="text-xl font-semibold text-neutral-950 dark:text-neutral-50">Atualizar carga</h2>
      <p className="mt-1 text-sm text-neutral-500">{exercise?.name ?? "Exercicio"} · hoje</p>
      <form className="mt-5 space-y-4" onSubmit={onSubmit}>
        <Field label="Carga usada (kg)" name="load" type="number" min={0} max={1000} step="0.5" defaultValue={modal.item.reference_load ?? ""} required />
        <button className="btn-primary w-full" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Salvando..." : "Salvar carga"}
        </button>
      </form>
    </Modal>
  );
}

function GoalModal({
  isSubmitting,
  onClose,
  onSubmit,
}: {
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <Modal onClose={onClose}>
      <h2 className="text-xl font-semibold text-neutral-950 dark:text-neutral-50">Nova meta</h2>
      <form className="mt-5 space-y-4" onSubmit={onSubmit}>
        <label className="block">
          <span className="field-label">Tipo</span>
          <select className="field mt-1" name="type" defaultValue="frequency">
            {goalTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <Field label="Titulo" name="title" placeholder="Treinar 4x na semana" maxLength={100} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Alvo" name="target_value" type="number" min={0.1} max={100000} step="0.1" required />
          <Field label="Unidade" name="unit" placeholder="vezes" maxLength={20} />
        </div>
        <label className="block">
          <span className="field-label">Periodo</span>
          <select className="field mt-1" name="period" defaultValue="weekly">
            <option value="daily">Diario</option>
            <option value="weekly">Semanal</option>
            <option value="monthly">Mensal</option>
            <option value="free">Livre</option>
          </select>
        </label>
        <button className="btn-primary w-full" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Salvando..." : "Criar meta"}
        </button>
      </form>
    </Modal>
  );
}

function MetricModal({
  isSubmitting,
  metric,
  profile,
  onClose,
  onSubmit,
}: {
  isSubmitting: boolean;
  metric: Exclude<MetricModalState, null>;
  profile: Profile | null;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const isWeight = metric === "weight";

  return (
    <Modal onClose={onClose}>
      <h2 className="text-xl font-semibold text-neutral-950 dark:text-neutral-50">
        {isWeight ? "Atualizar peso" : "Atualizar gordura corporal"}
      </h2>
      <p className="mt-1 text-sm text-neutral-500">O registro sera salvo com a data de hoje.</p>
      <form className="mt-5 space-y-4" onSubmit={onSubmit}>
        <Field
          label={isWeight ? "Peso (kg)" : "Gordura (%)"}
          name="value"
          type="number"
          min={isWeight ? 20 : 0}
          max={isWeight ? 500 : 80}
          step="0.1"
          defaultValue={isWeight ? profile?.current_weight_kg ?? "" : profile?.body_fat_percent ?? ""}
          required
        />
        <button className="btn-primary w-full" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Salvando..." : "Salvar medida"}
        </button>
      </form>
    </Modal>
  );
}

function WorkoutPickerModal({
  date,
  isSubmitting,
  selectedWorkoutId,
  title,
  workouts,
  onChange,
  onClose,
  onConfirm,
}: {
  date: string;
  isSubmitting: boolean;
  selectedWorkoutId: string;
  title: string;
  workouts: Workout[];
  onChange: (id: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal onClose={onClose}>
      <h2 className="text-xl font-semibold text-neutral-950 dark:text-neutral-50">{title}</h2>
      <p className="mt-1 text-sm text-neutral-500">{formatDatePtBr(date)}</p>
      <label className="mt-5 block">
        <span className="field-label">Qual treino voce realizou?</span>
        <select className="field mt-1" value={selectedWorkoutId} onChange={(event) => onChange(event.target.value)}>
          {workouts.map((workout) => (
            <option key={workout.id} value={workout.id}>
              {workout.name}
            </option>
          ))}
        </select>
      </label>
      <div className="mt-5 flex gap-2">
        <button className="btn-primary flex-1" disabled={isSubmitting} onClick={onConfirm} type="button">
          Confirmar
        </button>
        <button className="btn-secondary" onClick={onClose} type="button">
          Cancelar
        </button>
      </div>
    </Modal>
  );
}

function CalendarEditModal({
  date,
  isSubmitting,
  logs,
  workouts,
  onClose,
  onConfirm,
  onDelete,
}: {
  date: string;
  isSubmitting: boolean;
  logs: WorkoutLog[];
  workouts: Workout[];
  onClose: () => void;
  onConfirm: (workoutId: string) => void;
  onDelete: () => void;
}) {
  const existingLog = logs.find((log) => log.date === date);
  const [value, setValue] = useState(existingLog?.workout_id ?? workouts[0]?.id ?? "");

  return (
    <Modal onClose={onClose}>
      <h2 className="text-xl font-semibold text-neutral-950 dark:text-neutral-50">Editar calendario</h2>
      <p className="mt-1 text-sm text-neutral-500">{formatDatePtBr(date)}</p>
      <label className="mt-5 block">
        <span className="field-label">Treino realizado</span>
        <select className="field mt-1" value={value} onChange={(event) => setValue(event.target.value)}>
          {workouts.map((workout) => (
            <option key={workout.id} value={workout.id}>
              {workout.name}
            </option>
          ))}
        </select>
      </label>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <button className="btn-primary flex-1" disabled={isSubmitting} onClick={() => onConfirm(value)} type="button">
          Salvar
        </button>
        {existingLog && (
          <button className="btn-danger" disabled={isSubmitting} onClick={onDelete} type="button">
            Remover
          </button>
        )}
        <button className="btn-secondary" onClick={onClose} type="button">
          Cancelar
        </button>
      </div>
    </Modal>
  );
}

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8">
      <div className="w-full max-w-md rounded-[8px] border border-orange-100 bg-white p-5 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mb-2 flex justify-end">
          <button className="icon-btn" onClick={onClose} type="button" aria-label="Fechar" title="Fechar">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ShellFrame({
  children,
  darkMode,
  onToggleTheme,
}: {
  children: React.ReactNode;
  darkMode: boolean;
  onToggleTheme: () => void;
}) {
  return (
    <div className="min-h-screen bg-amber-50 text-neutral-950 dark:bg-neutral-950 dark:text-neutral-50">
      <button
        className="fixed right-4 top-4 z-50 flex h-10 w-10 items-center justify-center rounded-[8px] border border-orange-100 bg-white text-neutral-700 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 lg:hidden"
        onClick={onToggleTheme}
        type="button"
        aria-label={darkMode ? "Usar tema claro" : "Usar modo escuro"}
      >
        {darkMode ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      {children}
    </div>
  );
}

function Notice({ notice, onClose }: { notice: NonNullable<NoticeState>; onClose: () => void }) {
  return (
    <div
      className={clsx(
        "mb-4 flex items-start justify-between gap-3 rounded-[8px] border px-4 py-3 text-sm shadow-sm",
        notice.type === "error" && "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200",
        notice.type === "success" &&
          "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
        notice.type === "info" && "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-900 dark:bg-orange-950 dark:text-orange-200",
      )}
    >
      <span>{notice.message}</span>
      <button onClick={onClose} type="button" aria-label="Fechar aviso">
        <X size={16} />
      </button>
    </div>
  );
}

function MetricCard({ label, value, helper }: { label: string; value: string; helper: string }) {
  return (
    <div className="panel p-4">
      <p className="text-sm font-medium text-neutral-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-neutral-950 dark:text-neutral-50">{value}</p>
      <p className="mt-1 text-xs text-neutral-500">{helper}</p>
    </div>
  );
}

function QuickAction({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button
      className="panel flex min-h-20 items-center gap-3 p-4 text-left font-medium text-neutral-800 transition hover:border-orange-300 dark:text-neutral-100"
      onClick={onClick}
      type="button"
    >
      <span className="icon-surface">
        <Icon size={20} />
      </span>
      {label}
    </button>
  );
}

function Field({
  label,
  name,
  wrapperClassName,
  ...props
}: {
  label: string;
  name: string;
  wrapperClassName?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={clsx("block", wrapperClassName)}>
      <span className="field-label">{label}</span>
      <input className="field mt-1" name={name} {...props} />
    </label>
  );
}

function IconButton({
  label,
  children,
  onClick,
}: {
  label: string;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button className="icon-btn" onClick={onClick} type="button" aria-label={label} title={label}>
      {children}
    </button>
  );
}

function CenteredState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-[8px] border border-dashed border-orange-200 bg-amber-50/60 p-8 text-center dark:border-neutral-800 dark:bg-neutral-950">
      <h2 className="text-lg font-semibold text-neutral-950 dark:text-neutral-50">{title}</h2>
      <p className="mt-2 text-sm text-neutral-500">{description}</p>
    </div>
  );
}

function ProgressBar({ value }: { value: number }) {
  const safeValue = Math.max(0, Math.min(100, value));
  return (
    <div className="mt-4">
      <div className="h-2 rounded-full bg-neutral-100 dark:bg-neutral-800">
        <div className="h-2 rounded-full bg-orange-500" style={{ width: `${safeValue}%` }} />
      </div>
      <p className="mt-1 text-xs text-neutral-500">{Math.round(safeValue)}% concluido</p>
    </div>
  );
}

function WorkoutIcon({ workout, className }: { workout: Workout; className?: string }) {
  return (
    <span className={clsx("icon-surface shrink-0", className)}>
      <WorkoutTypeIcon workout={workout} />
    </span>
  );
}

function WorkoutTypeIcon({ workout }: { workout: Workout }) {
  const text = `${workout.name} ${workout.split_code ?? ""}`.toLowerCase();
  if (text.includes("cardio")) return <HeartPulse size={20} />;
  if (text.includes("perna") || text.includes("quadr") || text.includes("posterior") || text.includes("panturrilha")) {
    return <Flame size={20} />;
  }
  if (text.includes("peso") || text.includes("fisico")) return <Scale size={20} />;
  return <Dumbbell size={20} />;
}

function GoalTypeIcon({ type }: { type: GoalType }) {
  if (type === "frequency") return <CalendarDays size={18} />;
  if (type === "water") return <Activity size={18} />;
  if (type === "cardio") return <Timer size={18} />;
  if (type === "weight") return <Weight size={18} />;
  if (type === "body_fat") return <Percent size={18} />;
  return <Utensils size={18} />;
}

function buildCalendarCells(date: Date) {
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
  const start = new Date(firstDay);
  start.setDate(firstDay.getDate() - firstDay.getDay());

  return Array.from({ length: 42 }, (_, index) => {
    const cellDate = new Date(start);
    cellDate.setDate(start.getDate() + index);
    return {
      key: localDateKey(cellDate),
      day: cellDate.getDate(),
      isCurrentMonth: cellDate.getMonth() === date.getMonth(),
    };
  });
}

function getNextWorkout(workouts: Workout[], routine: WeeklyRoutine[]) {
  if (workouts.length === 0) {
    return null;
  }

  const todayIndex = new Date().getDay();
  for (let offset = 1; offset <= 7; offset += 1) {
    const day = (todayIndex + offset) % 7;
    const routineItem = routine.find((item) => item.day_of_week === day && item.active);
    const workout = workouts.find((item) => item.id === routineItem?.workout_id);
    if (workout) {
      return workout;
    }
  }

  return workouts[0];
}

function periodLabel(period: Goal["period"]) {
  const labels = {
    daily: "diario",
    weekly: "semanal",
    monthly: "mensal",
    free: "livre",
  };
  return labels[period];
}

function goalProgress(
  goal: Goal,
  dailyLog: DailyLog | undefined,
  workoutLogs: WorkoutLog[],
  measurements: BodyMeasurement[],
) {
  if (goal.type === "water") return (((dailyLog?.water_ml ?? 0) / goal.target_value) * 100) || 0;
  if (goal.type === "cardio") return (((dailyLog?.cardio_minutes ?? 0) / goal.target_value) * 100) || 0;
  if (goal.type === "calories") return (((dailyLog?.calories ?? 0) / goal.target_value) * 100) || 0;

  if (goal.type === "frequency") {
    const range = getWeekRange();
    const count = workoutLogs.filter((log) => log.date >= range.start && log.date <= range.end).length;
    return (count / goal.target_value) * 100;
  }

  const latestMeasurement = measurements.at(-1);
  if (goal.type === "weight") return latestMeasurement?.weight_kg ? (latestMeasurement.weight_kg / goal.target_value) * 100 : 0;
  if (goal.type === "body_fat") {
    return latestMeasurement?.body_fat_percent ? (latestMeasurement.body_fat_percent / goal.target_value) * 100 : 0;
  }

  return 0;
}

function classifyBmi(bmi: number) {
  if (bmi < 18.5) return "Abaixo do peso";
  if (bmi < 25) return "Peso normal";
  if (bmi < 30) return "Sobrepeso";
  if (bmi < 35) return "Obesidade grau I";
  if (bmi < 40) return "Obesidade grau II";
  return "Obesidade grau III";
}

function classifyBodyFat(value: number | null, sex: string | null) {
  if (value === null) {
    return "Atualize o percentual para ver a classificacao.";
  }

  if (sex === "masculino") {
    if (value < 6) return "Muito baixo para masculino";
    if (value < 14) return "Atletico para masculino";
    if (value < 18) return "Bom para masculino";
    if (value < 25) return "Medio para masculino";
    return "Alto para masculino";
  }

  if (sex === "feminino") {
    if (value < 14) return "Muito baixo para feminino";
    if (value < 21) return "Atletico para feminino";
    if (value < 25) return "Bom para feminino";
    if (value < 32) return "Medio para feminino";
    return "Alto para feminino";
  }

  return "Informe o sexo no perfil para classificar por sexo.";
}

function translateSupabaseError(message: string) {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) return "E-mail ou senha incorretos.";
  if (lower.includes("email not confirmed")) {
    return "E-mail ainda nao confirmado. Confirme o link recebido ou desative Confirm email no Supabase para login imediato.";
  }
  if (lower.includes("email rate limit exceeded")) return "Muitos e-mails enviados. Aguarde alguns minutos antes de tentar de novo.";
  if (lower.includes("signup is disabled") || lower.includes("email signups are disabled")) {
    return "Cadastro por e-mail desativado no Supabase. Ative novos usuarios em Authentication > Providers > Email.";
  }
  if (lower.includes("user already registered")) return "Este e-mail ja tem conta. Tente entrar.";
  if (lower.includes("password")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (lower.includes("row-level security")) return "O Supabase bloqueou a acao por seguranca. Confira se o SQL foi executado.";
  if (lower.includes("relation") && lower.includes("does not exist")) return "As tabelas ainda nao existem. Execute o schema.sql no Supabase.";
  return message;
}
