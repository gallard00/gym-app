import type { Enums } from "@/lib/supabase/database.types";

export const LEVELS = ["principiante", "intermedio", "pro"] as const satisfies readonly Enums<"training_level">[];
export type Level = (typeof LEVELS)[number];

export const LEVEL_INFO: Record<Level, { label: string; summary: string; days: number }> = {
  principiante: { label: "Principiante", summary: "Aprendé la técnica con tu peso corporal y mancuernas livianas.", days: 3 },
  intermedio: { label: "Intermedio", summary: "Rutina dividida en tren superior e inferior, con más carga.", days: 4 },
  pro: { label: "Pro", summary: "Alto volumen y cargas altas, con trabajo metabólico.", days: 5 },
};

export function isLevel(value: string): value is Level {
  return (LEVELS as readonly string[]).includes(value);
}

export type RepUnit = "reps" | "segundos";

export function toRepUnit(value: string): RepUnit {
  return value === "segundos" ? "segundos" : "reps";
}

export type Exercise = {
  id: string;
  name: string;
  muscleGroup: string;
  repUnit: RepUnit;
  steps: string[];
  /** YouTube, Vimeo, .mp4/.webm o .gif. null = sin video (se muestran solo los pasos). */
  videoUrl: string | null;
};

export type RoutineExercise = {
  position: number;
  sets: number;
  reps: number;
  /** null = peso corporal */
  weightKg: number | null;
  restSeconds: number;
  exercise: Exercise;
};

export type Routine = {
  id: string;
  name: string;
  level: Level;
  description: string;
  position: number;
  exercises: RoutineExercise[];
};
