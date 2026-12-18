import type { TypedSupabaseClient as Client } from "@/lib/supabase/client";
import type { Enums } from "@/lib/supabase/database.types";
import { toRepUnit, type RepUnit } from "@/lib/types";

export type WorkoutStatus = Enums<"workout_status">;

export const STATUS_LABEL: Record<WorkoutStatus, string> = {
  pendiente: "Por hacer",
  hecho: "Hecho",
  salteado: "Salteado",
};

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
  exercise: {
    id: string;
    name: string;
    rep_unit: RepUnit;
    steps: string[];
    video_url: string | null;
  };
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

/** numeric de Postgres puede llegar como string: lo normalizamos a number. */
const toNum = (v: number | string | null): number | null => (v === null ? null : Number(v));

export async function listSessions(sb: Client, from: string, to: string): Promise<WorkoutSession[]> {
  const { data, error } = await sb
    .from("workout_sessions")
    .select(SESSION_FIELDS)
    .gte("scheduled_date", from)
    .lte("scheduled_date", to)
    .order("scheduled_date");
  if (error) throw error;
  return data;
}

export async function listDoneDates(sb: Client): Promise<string[]> {
  const { data, error } = await sb.from("workout_sessions").select("scheduled_date").eq("status", "hecho");
  if (error) throw error;
  return data.map((r) => r.scheduled_date);
}

export async function listRoutines(sb: Client): Promise<RoutineOption[]> {
  const { data, error } = await sb.from("routines").select("id, name, level").order("level").order("position");
  if (error) throw error;
  return data;
}

export async function scheduleSession(sb: Client, routineId: string, date: string): Promise<void> {
  const { error } = await sb.from("workout_sessions").insert({ routine_id: routineId, scheduled_date: date });
  if (error) throw error;
}

export async function setSessionStatus(sb: Client, id: string, status: WorkoutStatus): Promise<void> {
  const { error } = await sb.from("workout_sessions").update({ status }).eq("id", id);
  if (error) throw error;
}

export async function deleteSession(sb: Client, id: string): Promise<void> {
  const { error } = await sb.from("workout_sessions").delete().eq("id", id);
  if (error) throw error;
}

export async function getSession(sb: Client, id: string): Promise<WorkoutSession> {
  const { data, error } = await sb.from("workout_sessions").select(SESSION_FIELDS).eq("id", id).single();
  if (error) throw error;
  return data;
}

export async function getPlannedExercises(sb: Client, routineId: string): Promise<PlannedExercise[]> {
  const { data, error } = await sb
    .from("routine_exercises")
    .select("position, sets, reps, weight_kg, exercise:exercises(id, name, rep_unit, steps, video_url)")
    .eq("routine_id", routineId)
    .order("position");
  if (error) throw error;
  return data.flatMap(({ exercise, weight_kg, ...rest }) =>
    exercise
      ? [{ ...rest, weight_kg: toNum(weight_kg), exercise: { ...exercise, rep_unit: toRepUnit(exercise.rep_unit) } }]
      : [],
  );
}

export async function getSetLogs(sb: Client, sessionId: string): Promise<SetLog[]> {
  const { data, error } = await sb
    .from("set_logs")
    .select("id, exercise_id, set_number, reps, weight_kg")
    .eq("session_id", sessionId);
  if (error) throw error;
  return data.map((l) => ({ ...l, weight_kg: toNum(l.weight_kg) }));
}

/** Guarda (o corrige) una serie. Si ya existía esa serie, la reemplaza. */
export async function saveSet(
  sb: Client,
  sessionId: string,
  exerciseId: string,
  setNumber: number,
  reps: number,
  weightKg: number | null,
): Promise<void> {
  const { error } = await sb.from("set_logs").upsert(
    { session_id: sessionId, exercise_id: exerciseId, set_number: setNumber, reps, weight_kg: weightKg },
    { onConflict: "session_id,exercise_id,set_number" },
  );
  if (error) throw error;
}

export async function getProgress(sb: Client): Promise<ProgressPoint[]> {
  const { data, error } = await sb.from("exercise_progress").select("*").order("day");
  if (error) throw error;
  // La vista expone todo como nullable; descartamos filas incompletas.
  return data.flatMap((r) =>
    r.exercise_id && r.exercise_name && r.day
      ? [
          {
            exercise_id: r.exercise_id,
            exercise_name: r.exercise_name,
            day: r.day,
            max_weight_kg: toNum(r.max_weight_kg),
            max_reps: r.max_reps ?? 0,
            volume_kg: toNum(r.volume_kg) ?? 0,
            sets: r.sets ?? 0,
          },
        ]
      : [],
  );
}
