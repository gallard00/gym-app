import { toRepUnit, type Exercise, type RoutineExercise } from "@/lib/types";

/**
 * Patrón Adapter: las dos fuentes (filas de Postgres y el JSON local) usan nombres en
 * snake_case y tipos sueltos; estas funciones las adaptan al modelo de la app (types.ts).
 */

export type ExerciseRecord = {
  id: string;
  name: string;
  muscle_group: string;
  rep_unit: string;
  steps: string[];
  video_url?: string | null;
};

export type PrescriptionRecord = {
  position: number;
  sets: number;
  reps: number;
  /** numeric de Postgres puede llegar como string. */
  weight_kg: number | string | null;
  rest_seconds: number;
};

export function toExercise(e: ExerciseRecord): Exercise {
  return {
    id: e.id,
    name: e.name,
    muscleGroup: e.muscle_group,
    repUnit: toRepUnit(e.rep_unit),
    steps: e.steps,
    videoUrl: e.video_url ?? null,
  };
}

export function toRoutineExercise(p: PrescriptionRecord, e: ExerciseRecord): RoutineExercise {
  return {
    position: p.position,
    sets: p.sets,
    reps: p.reps,
    weightKg: p.weight_kg === null ? null : Number(p.weight_kg),
    restSeconds: p.rest_seconds,
    exercise: toExercise(e),
  };
}
