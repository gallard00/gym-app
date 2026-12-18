import "server-only";
import localData from "@/data/routines.json";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import type { Level, Routine } from "@/lib/types";

/**
 * Devuelve las rutinas de un nivel con sus ejercicios en orden.
 * Si Supabase no está configurado (.env.local vacío) usa los datos de ejemplo locales,
 * que son los mismos que carga supabase/seed.sql.
 */
export async function getRoutinesByLevel(level: Level): Promise<Routine[]> {
  if (!isSupabaseConfigured()) return localRoutines(level);

  // Las rutinas son públicas: alcanza un cliente sin sesión, y así la página puede ser estática.
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { data, error } = await supabase
    .from("routines")
    .select(
      "id, name, level, description, position, routine_exercises (position, sets, reps, weight_kg, rest_seconds, exercises (id, name, muscle_group, rep_unit, steps, video_url))",
    )
    .eq("level", level)
    .order("position")
    .order("position", { referencedTable: "routine_exercises" });

  if (error) throw new Error(`No se pudieron cargar las rutinas: ${error.message}`);

  type Row = {
    id: string; name: string; level: Level; description: string; position: number;
    routine_exercises: {
      position: number; sets: number; reps: number; weight_kg: number | string | null; rest_seconds: number;
      exercises: { id: string; name: string; muscle_group: string; rep_unit: "reps" | "segundos"; steps: string[]; video_url: string | null } | null;
    }[];
  };

  return (data as unknown as Row[]).map((r) => ({
    id: r.id,
    name: r.name,
    level: r.level,
    description: r.description,
    position: r.position,
    exercises: r.routine_exercises
      .filter((re) => re.exercises)
      .map((re) => ({
        position: re.position,
        sets: re.sets,
        reps: re.reps,
        // numeric llega como string desde PostgREST
        weightKg: re.weight_kg === null ? null : Number(re.weight_kg),
        restSeconds: re.rest_seconds,
        exercise: {
          id: re.exercises!.id,
          name: re.exercises!.name,
          muscleGroup: re.exercises!.muscle_group,
          repUnit: re.exercises!.rep_unit,
          steps: re.exercises!.steps,
          videoUrl: re.exercises!.video_url,
        },
      })),
  }));
}

function localRoutines(level: Level): Routine[] {
  const bySlug = new Map(localData.exercises.map((e) => [e.slug, e]));
  return localData.routines
    .filter((r) => r.level === level)
    .sort((a, b) => a.position - b.position)
    .map((r) => ({
      id: r.slug,
      name: r.name,
      level: r.level as Level,
      description: r.description,
      position: r.position,
      exercises: r.exercises.map((x, i) => {
        const e = bySlug.get(x.exercise)!;
        return {
          position: i + 1,
          sets: x.sets,
          reps: x.reps,
          weightKg: x.weight_kg,
          restSeconds: x.rest_seconds,
          exercise: { id: e.slug, name: e.name, muscleGroup: e.muscle_group, repUnit: e.rep_unit as "reps" | "segundos", steps: e.steps, videoUrl: null },
        };
      }),
    }));
}
