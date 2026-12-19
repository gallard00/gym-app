import type { ProgressPoint } from "@/lib/workouts";

/**
 * Patrón Strategy: cada métrica de progreso es un objeto intercambiable con su nombre
 * y su forma de medir un día. Sumar una métrica nueva = agregar una entrada acá.
 */
export type ProgressMetric = {
  id: "max_weight_kg" | "volume_kg" | "max_reps";
  label: string;
  measure: (p: ProgressPoint) => number;
};

export const PROGRESS_METRICS = [
  { id: "max_weight_kg", label: "Peso máximo (kg)", measure: (p) => p.max_weight_kg ?? 0 },
  { id: "volume_kg", label: "Volumen (reps × kg)", measure: (p) => p.volume_kg },
  { id: "max_reps", label: "Máx. repeticiones", measure: (p) => p.max_reps },
] as const satisfies readonly ProgressMetric[];

export type MetricId = ProgressMetric["id"];

export function getMetric(id: MetricId): ProgressMetric {
  return PROGRESS_METRICS.find((m) => m.id === id) ?? PROGRESS_METRICS[0];
}

export type ChartPoint = { x: string; y: number };

export type ProgressSummary = {
  last: number | null;
  best: number;
  /** Diferencia entre el último y el primer registro, redondeada a 2 decimales. */
  delta: number | null;
};

export function toChartPoints(series: readonly ProgressPoint[], metric: ProgressMetric): ChartPoint[] {
  return series.map((r) => ({ x: r.day, y: metric.measure(r) }));
}

export function summarize(points: readonly ChartPoint[]): ProgressSummary {
  const first = points[0]?.y;
  const last = points[points.length - 1]?.y;
  return {
    last: last ?? null,
    best: Math.max(0, ...points.map((p) => p.y)),
    delta: first != null && last != null ? +(last - first).toFixed(2) : null,
  };
}

/** Ejercicios con registros, sin repetir, ordenados por nombre: [id, nombre]. */
export function listExercises(rows: readonly ProgressPoint[]): [string, string][] {
  const m = new Map<string, string>();
  for (const r of rows) m.set(r.exercise_id, r.exercise_name);
  return [...m].sort((a, b) => a[1].localeCompare(b[1], "es"));
}
