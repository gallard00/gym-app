import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { Level, Routine } from "@/lib/types";
import { toRoutineExercise } from "./mappers";
import type { RoutineRepository } from "./repository";

const ROUTINE_SELECT =
  "id, name, level, description, position, routine_exercises (position, sets, reps, weight_kg, rest_seconds, exercises (id, name, muscle_group, rep_unit, steps, video_url))";

/** Rutinas guardadas en Supabase (tablas routines, routine_exercises y exercises). */
export class SupabaseRoutineRepository implements RoutineRepository {
  // Inversión de dependencias: el cliente se recibe, no se crea acá.
  constructor(private readonly sb: SupabaseClient<Database>) {}

  async getByLevel(level: Level): Promise<Routine[]> {
    const { data, error } = await this.sb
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
      exercises: r.routine_exercises.flatMap((re) => (re.exercises ? [toRoutineExercise(re, re.exercises)] : [])),
    }));
  }
}
