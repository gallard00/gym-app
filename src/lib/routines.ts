import "server-only";
import localData from "@/data/routines.json";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/server";
import { toRepUnit, type Level, type Routine } from "@/lib/types";

const ROUTINE_SELECT =
  "id, name, level, description, position, routine_exercises (position, sets, reps, weight_kg, rest_seconds, exercises (id, name, muscle_group, rep_unit, steps, video_url))";

/**
 * Devuelve las rutinas de un nivel con sus ejercicios en orden.
 * Si Supabase no está configurado (.env.local vacío) usa los datos de ejemplo locales,
 * que son los mismos que carga supabase/seed.sql.
 */
export async function getRoutinesByLevel(level: Level): Promise<Routine[]> {
  if (!isSupabaseConfigured()) return localRoutines(level);

  const { data, error } = await createPublicClient()
    .from("routines")
    .select(ROUTINE_SELECT)
    .eq("level", level)
    .order("position")
    .order("position", { referencedTable: "routine_exercises" });

  if (error) throw new Error(`No se pudieron cargar las rutinas: ${error.message}`);

  return data.map((r) => ({
    id: r.id,
    name: r.name,
    level: r.level,
    description: r.description,
    position: r.position,
    exercises: r.routine_exercises.flatMap((re) => {
      const e = re.exercises;
      if (!e) return [];
      return [
        {
          position: re.position,
          sets: re.sets,
          reps: re.reps,
          weightKg: re.weight_kg === null ? null : Number(re.weight_kg),
          restSeconds: re.rest_seconds,
          exercise: {
            id: e.id,
            name: e.name,
            muscleGroup: e.muscle_group,
            repUnit: toRepUnit(e.rep_unit),
            steps: e.steps,
            videoUrl: e.video_url,
          },
        },
      ];
    }),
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
      level,
      description: r.description,
      position: r.position,
      exercises: r.exercises.flatMap((x, i) => {
        const e = bySlug.get(x.exercise);
        if (!e) return [];
        return [
          {
            position: i + 1,
            sets: x.sets,
            reps: x.reps,
            weightKg: x.weight_kg,
            restSeconds: x.rest_seconds,
            exercise: {
              id: e.slug,
              name: e.name,
              muscleGroup: e.muscle_group,
              repUnit: toRepUnit(e.rep_unit),
              steps: e.steps,
              videoUrl: e.video_url ?? null,
            },
          },
        ];
      }),
    }));
}
