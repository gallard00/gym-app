export const LEVELS = ["principiante", "intermedio", "pro"] as const;
export type Level = (typeof LEVELS)[number];

export const LEVEL_INFO: Record<Level, { label: string; summary: string }> = {
  principiante: { label: "Principiante", summary: "Aprendé la técnica con tu peso corporal y mancuernas livianas. 3 días por semana." },
  intermedio: { label: "Intermedio", summary: "Rutina dividida en tren superior e inferior, con más carga. 4 días por semana." },
  pro: { label: "Pro", summary: "Alto volumen y cargas altas, con trabajo metabólico. 5 días por semana." },
};

export function isLevel(value: string): value is Level {
  return (LEVELS as readonly string[]).includes(value);
}

export type Exercise = {
  id: string;
  name: string;
  muscleGroup: string;
  repUnit: "reps" | "segundos";
  steps: string[];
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
