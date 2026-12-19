import localData from "@/data/routines.json";
import type { Level, Routine } from "@/lib/types";
import { toRoutineExercise, type ExerciseRecord } from "./mappers";
import type { RoutineRepository } from "./repository";

type LocalData = typeof localData;

/** Datos de ejemplo de src/data/routines.json (los mismos que carga supabase/seed.sql).
 *  Se usa cuando Supabase no está configurado. */
export class LocalRoutineRepository implements RoutineRepository {
  private readonly exercises: Map<string, ExerciseRecord>;

  constructor(private readonly data: LocalData = localData) {
    // En el JSON el identificador del ejercicio es su slug.
    this.exercises = new Map(data.exercises.map((e) => [e.slug, { ...e, id: e.slug }]));
  }

  async getByLevel(level: Level): Promise<Routine[]> {
    return this.data.routines
      .filter((r) => r.level === level)
      .sort((a, b) => a.position - b.position)
      .map((r) => ({
        id: r.slug,
        name: r.name,
        level,
        description: r.description,
        position: r.position,
        exercises: r.exercises.flatMap((x, i) => {
          const e = this.exercises.get(x.exercise);
          return e ? [toRoutineExercise({ ...x, position: i + 1 }, e)] : [];
        }),
      }));
  }
}
