import type { SupabaseClient } from "@supabase/supabase-js";

export type WorkoutStatus = "pendiente" | "hecho" | "salteado";

export type WorkoutSession = {
  id: string;
  routine_id: string;
  scheduled_date: string;
  status: WorkoutStatus;
  completed_at: string | null;
  routine: { name: string; level: string } | null;
};

export type RoutineOption = { id: string; name: string; level: string };

export type PlannedExercise = {
  position: number;
  sets: number;
  reps: number;
  weight_kg: number | null;
  exercise: { id: string; name: string; rep_unit: "reps" | "segundos" } | null;
};

export type SetLog = {
  id: string;
  exercise_id: string;
  set_number: number;
  reps: number;
  weight_kg: number | null;
};

export type ProgressPoint = {
  exercise_id: string;
  exercise_name: string;
  day: string;
  max_weight_kg: number | null;
  max_reps: number;
  volume_kg: number;
  sets: number;
};

const SESSION_FIELDS = "id, routine_id, scheduled_date, status, completed_at, routine:routines(name, level)";

export async function listSessions(sb: SupabaseClient, from: string, to: string) {
  const { data, error } = await sb
    .from("workout_sessions")
    .select(SESSION_FIELDS)
    .gte("scheduled_date", from)
    .lte("scheduled_date", to)
    .order("scheduled_date");
  if (error) throw error;
  return data as unknown as WorkoutSession[];
}

export async function listDoneDates(sb: SupabaseClient) {
  const { data, error } = await sb
    .from("workout_sessions")
    .select("scheduled_date")
    .eq("status", "hecho");
  if (error) throw error;
  return data.map((r) => r.scheduled_date as string);
}

export async function listRoutines(sb: SupabaseClient) {
  const { data, error } = await sb.from("routines").select("id, name, level").order("level").order("position");
  if (error) throw error;
  return data as RoutineOption[];
}

export async function scheduleSession(sb: SupabaseClient, routineId: string, date: string) {
  const { error } = await sb
    .from("workout_sessions")
    .insert({ routine_id: routineId, scheduled_date: date });
  if (error) throw error;
}

export async function setSessionStatus(sb: SupabaseClient, id: string, status: WorkoutStatus) {
  const { error } = await sb.from("workout_sessions").update({ status }).eq("id", id);
  if (error) throw error;
}

export async function deleteSession(sb: SupabaseClient, id: string) {
  const { error } = await sb.from("workout_sessions").delete().eq("id", id);
  if (error) throw error;
}

export async function getSession(sb: SupabaseClient, id: string) {
  const { data, error } = await sb.from("workout_sessions").select(SESSION_FIELDS).eq("id", id).single();
  if (error) throw error;
  return data as unknown as WorkoutSession;
}

export async function getPlannedExercises(sb: SupabaseClient, routineId: string) {
  const { data, error } = await sb
    .from("routine_exercises")
    .select("position, sets, reps, weight_kg, exercise:exercises(id, name, rep_unit)")
    .eq("routine_id", routineId)
    .order("position");
  if (error) throw error;
  return data as unknown as PlannedExercise[];
}

export async function getSetLogs(sb: SupabaseClient, sessionId: string) {
  const { data, error } = await sb
    .from("set_logs")
    .select("id, exercise_id, set_number, reps, weight_kg")
    .eq("session_id", sessionId);
  if (error) throw error;
  return data as SetLog[];
}

/** Guarda (o corrige) una serie. Si ya existía esa serie, la reemplaza. */
export async function saveSet(
  sb: SupabaseClient,
  sessionId: string,
  exerciseId: string,
  setNumber: number,
  reps: number,
  weightKg: number | null,
) {
  const { error } = await sb.from("set_logs").upsert(
    { session_id: sessionId, exercise_id: exerciseId, set_number: setNumber, reps, weight_kg: weightKg },
    { onConflict: "session_id,exercise_id,set_number" },
  );
  if (error) throw error;
}

export async function getProgress(sb: SupabaseClient) {
  const { data, error } = await sb.from("exercise_progress").select("*").order("day");
  if (error) throw error;
  return data as ProgressPoint[];
}
