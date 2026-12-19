import type { PlannedExercise, SetLog } from "@/lib/workouts";

/** Lógica del registro de series, separada de la pantalla (responsabilidad única)
 *  para poder probarla sin React ni Supabase. */

export type Draft = { reps: string; weight: string };
export type SetState = "idle" | "saving" | "saved";

export const setKey = (exerciseId: string, set: number) => `${exerciseId}:${set}`;

export type ParsedDraft = { ok: true; reps: number; weight: number | null } | { ok: false };

/** Valida lo que la persona escribió. El peso vacío es peso corporal; acepta coma decimal. */
export function parseDraft(d: Draft): ParsedDraft {
  const reps = Number.parseInt(d.reps, 10);
  const weight = d.weight.trim() === "" ? null : Number(d.weight.replace(",", "."));
  if (!Number.isFinite(reps) || reps < 0) return { ok: false };
  if (weight !== null && (!Number.isFinite(weight) || weight < 0)) return { ok: false };
  return { ok: true, reps, weight };
}

/** Borradores iniciales: lo ya guardado si existe, si no lo planificado en la rutina. */
export function initialDrafts(
  plan: readonly PlannedExercise[],
  logs: readonly SetLog[],
): { drafts: Record<string, Draft>; states: Record<string, SetState> } {
  const logged = new Map(logs.map((l) => [setKey(l.exercise_id, l.set_number), l]));
  const drafts: Record<string, Draft> = {};
  const states: Record<string, SetState> = {};
  for (const p of plan) {
    for (let n = 1; n <= p.sets; n++) {
      const k = setKey(p.exercise.id, n);
      const l = logged.get(k);
      drafts[k] = { reps: String(l?.reps ?? p.reps), weight: (l ? l.weight_kg : p.weight_kg)?.toString() ?? "" };
      states[k] = l ? "saved" : "idle";
    }
  }
  return { drafts, states };
}
